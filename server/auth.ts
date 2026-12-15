import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { db, mapUserRow, recordAuditLog } from './db.ts';
import type { CmsUser, UserRole } from '../src/types/cms.ts';

export interface AuthenticatedRequest extends Request {
  user?: CmsUser;
  sessionTokenHash?: string;
}

const SESSION_TTL_HOURS = 8;

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, useSalt, 64).toString('hex');
  return { hash: derived, salt: useSalt };
}

export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function syncEnvBootstrapAdmin(): void {
  const envEmail = process.env.CMS_ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.CMS_ADMIN_PASSWORD?.trim();
  if (!envEmail || !envPassword || envPassword.length < 10) return;

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(envEmail) as { id: string } | undefined;
  const { hash, salt } = hashPassword(envPassword);

  if (existing) {
    db.prepare('UPDATE users SET password_hash = ?, password_salt = ?, role = ? WHERE id = ?').run(
      hash,
      salt,
      'administrator',
      existing.id
    );
  } else {
    db.prepare(`
      INSERT INTO users (id, email, name, role, password_hash, password_salt)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(`usr-${crypto.randomUUID()}`, envEmail, 'Configured Administrator', 'administrator', hash, salt);
  }
}

export function hasAnyUsers(): boolean {
  const row = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
  return row.c > 0;
}

export function createSession(userId: string): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();

  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    tokenHash,
    userId,
    expiresAt
  );

  return { token, expiresAt };
}

export function revokeSession(tokenHash: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token || token.length < 32) {
    res.status(401).json({ error: 'Invalid session token.' });
    return;
  }

  const tokenHash = hashSessionToken(token);
  const row = db
    .prepare(`
      SELECT u.id, u.email, u.name, u.role, u.created_at, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as (Record<string, unknown> & { expires_at: string }) | undefined;

  if (!row) {
    res.status(401).json({ error: 'Session expired or not recognized.' });
    return;
  }

  if (new Date(row.expires_at).getTime() <= Date.now()) {
    revokeSession(tokenHash);
    res.status(401).json({ error: 'Session has expired. Please sign in again.' });
    return;
  }

  req.user = mapUserRow(row);
  req.sessionTokenHash = tokenHash;
  next();
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      recordAuditLog({
        actorId: req.user.id,
        actorName: req.user.name,
        actorRole: req.user.role,
        action: 'auth.forbidden',
        entityType: 'endpoint',
        entityId: req.path,
        details: `Role "${req.user.role}" attempted restricted action requiring [${allowedRoles.join(', ')}].`,
      });
      res.status(403).json({
        error: `Insufficient permissions. This action requires one of the following roles: ${allowedRoles.join(', ')}.`,
      });
      return;
    }
    next();
  };
}

export const ROLE_CAPABILITIES: Record<
  UserRole,
  {
    label: string;
    summary: string;
    canCreate: boolean;
    canEditAny: boolean;
    canSubmitReview: boolean;
    canApprove: boolean;
    canPublish: boolean;
    canArchive: boolean;
    canRestoreVersion: boolean;
    canUploadMedia: boolean;
    canDeleteMedia: boolean;
    canManageUsers: boolean;
  }
> = {
  administrator: {
    label: 'Administrator',
    summary: 'Full editorial, publishing, scheduling, version restoration, media governance, audit inspection, and user/role administration.',
    canCreate: true,
    canEditAny: true,
    canSubmitReview: true,
    canApprove: true,
    canPublish: true,
    canArchive: true,
    canRestoreVersion: true,
    canUploadMedia: true,
    canDeleteMedia: true,
    canManageUsers: true,
  },
  editor: {
    label: 'Editor',
    summary: 'Create, edit, duplicate, and organize content across all authors; submit for review; manage media metadata; restore content revisions.',
    canCreate: true,
    canEditAny: true,
    canSubmitReview: true,
    canApprove: false,
    canPublish: false,
    canArchive: true,
    canRestoreVersion: true,
    canUploadMedia: true,
    canDeleteMedia: true,
    canManageUsers: false,
  },
  reviewer: {
    label: 'Reviewer / Approver',
    summary: 'Inspect drafts in live preview, approve submissions for publication, or return items to draft with editorial revision notes.',
    canCreate: false,
    canEditAny: false,
    canSubmitReview: false,
    canApprove: true,
    canPublish: false,
    canArchive: false,
    canRestoreVersion: false,
    canUploadMedia: false,
    canDeleteMedia: false,
    canManageUsers: false,
  },
  author: {
    label: 'Author',
    summary: 'Create new draft pages and articles, edit own drafts, upload media, preview drafts, and submit drafts for editorial review.',
    canCreate: true,
    canEditAny: false,
    canSubmitReview: true,
    canApprove: false,
    canPublish: false,
    canArchive: false,
    canRestoreVersion: false,
    canUploadMedia: true,
    canDeleteMedia: false,
    canManageUsers: false,
  },
};
