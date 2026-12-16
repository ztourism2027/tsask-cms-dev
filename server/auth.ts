import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { CmsUser, RoleCapabilities, UserRole } from '../src/types/cms';
import { getDb, recordAuditLog } from './db';

export const SESSION_TTL_HOURS = 8;

export const ROLE_CAPABILITIES: Record<UserRole, RoleCapabilities> = {
  administrator: {
    canCreate: true,
    canEditAny: true,
    canEditOwnDraft: true,
    canSubmitReview: true,
    canApproveOrReject: true,
    canPublishOrSchedule: true,
    canUnpublishOrArchive: true,
    canRestoreRevision: true,
    canManageMedia: true,
    canManageUsers: true,
    canManageSiteConfig: true,
    canReviewSubmissions: true,
  },
  editor: {
    canCreate: true,
    canEditAny: true,
    canEditOwnDraft: true,
    canSubmitReview: true,
    canApproveOrReject: false,
    canPublishOrSchedule: false,
    canUnpublishOrArchive: true,
    canRestoreRevision: true,
    canManageMedia: true,
    canManageUsers: false,
    canManageSiteConfig: true,
    canReviewSubmissions: true,
  },
  reviewer: {
    canCreate: false,
    canEditAny: false,
    canEditOwnDraft: false,
    canSubmitReview: false,
    canApproveOrReject: true,
    canPublishOrSchedule: false,
    canUnpublishOrArchive: false,
    canRestoreRevision: false,
    canManageMedia: false,
    canManageUsers: false,
    canManageSiteConfig: false,
    canReviewSubmissions: true,
  },
  author: {
    canCreate: true,
    canEditAny: false,
    canEditOwnDraft: true,
    canSubmitReview: true,
    canApproveOrReject: false,
    canPublishOrSchedule: false,
    canUnpublishOrArchive: false,
    canRestoreRevision: false,
    canManageMedia: false,
    canManageUsers: false,
    canManageSiteConfig: false,
    canReviewSubmissions: false,
  },
};

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  try {
    const derived = crypto.scryptSync(password, storedSalt, 64);
    const expected = Buffer.from(storedHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(userId: string): { token: string; expiresAt: string } {
  const db = getDb();
  const nowIso = new Date().toISOString();
  db.prepare(`DELETE FROM sessions WHERE expires_at <= ?`).run(nowIso);

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();
  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`
  ).run(tokenHash, userId, expiresAt, nowIso);
  return { token, expiresAt };
}

export function revokeSession(token: string): void {
  const db = getDb();
  db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(token));
}

export function syncEnvBootstrapAdmin(): void {
  const email = process.env.CMS_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.CMS_ADMIN_PASSWORD;
  if (!email || !password || password.length < 10) return;

  const db = getDb();
  const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email) as { id: string } | undefined;
  const { hash, salt } = hashPassword(password);
  const now = new Date().toISOString();

  if (existing) {
    db.prepare(`UPDATE users SET password_hash = ?, password_salt = ?, role = 'administrator' WHERE id = ?`).run(
      hash,
      salt,
      existing.id
    );
  } else {
    db.prepare(
      `INSERT INTO users (id, email, name, role, password_hash, password_salt, created_at) VALUES (?, ?, ?, 'administrator', ?, ?, ?)`
    ).run(`usr-${crypto.randomUUID()}`, email, 'CMS Administrator', hash, salt, now);
  }
}

export interface AuthenticatedRequest extends Request {
  cmsUser?: CmsUser;
  authToken?: string;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in to the CMS.' });
    return;
  }
  const token = header.slice(7).trim();
  if (!token || token.length < 32) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  const db = getDb();
  const tokenHash = hashToken(token);
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | { id: string; email: string; name: string; role: UserRole; created_at: string; expires_at: string }
    | undefined;

  if (!row) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }

  req.cmsUser = {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    createdAt: row.created_at,
  };
  req.authToken = token;
  next();
}

export function requireRoles(...allowed: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.cmsUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowed.includes(req.cmsUser.role)) {
      recordAuditLog({
        actorId: req.cmsUser.id,
        actorName: req.cmsUser.name,
        actorRole: req.cmsUser.role,
        action: 'auth.forbidden',
        entityType: 'route',
        entityId: req.originalUrl,
        details: `Role ${req.cmsUser.role} attempted ${req.method} ${req.originalUrl}`,
      });
      res.status(403).json({
        error: `Access denied. Required role: ${allowed.join(' or ')}. Your role is ${req.cmsUser.role}.`,
      });
      return;
    }
    next();
  };
}
