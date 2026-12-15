import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { createAdminUser, fetchAdminUsers, seedSandboxUsers } from '../../lib/api';
import type { CmsUser, UserRole } from '../../types/cms';
import { formatIsoDate } from '../../config/site';
import { CmsLayout } from '../../components/cms/CmsLayout';
import { SeoHead } from '../../components/public/SeoHead';

const ROLES: UserRole[] = ['administrator', 'editor', 'reviewer', 'author'];

export function CmsUsersRoles() {
  const { token, user, roleCapabilities } = useAuth();
  const [users, setUsers] = useState<CmsUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create user form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('author');
  const [password, setPassword] = useState('');
  const [sandboxPass, setSandboxPass] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.role === 'administrator';

  const loadUsers = useCallback(async () => {
    if (!token || !isAdmin) return;
    setLoading(true);
    try {
      const list = await fetchAdminUsers(token);
      setUsers(list);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [token, isAdmin]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const created = await createAdminUser(token, { name, email, role, password });
      setUsers((prev) => [...prev, created]);
      setName('');
      setEmail('');
      setPassword('');
      setNotice(`Created ${created.role} account for ${created.email}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSeedSandbox = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await seedSandboxUsers(token, sandboxPass);
      setUsers(res.users);
      setSandboxPass('');
      setNotice(
        `Provisioned ${res.createdCount} sandbox editorial accounts (author@, editor@, reviewer@demo.tourismsask.local).`
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 dark:border-[#2B3C4B] dark:bg-[#0B1117] dark:text-stone-100';

  return (
    <CmsLayout title="Users & Roles (RBAC)">
      <SeoHead
        title="CMS Users & Roles"
        description="Role-based access control matrix and user management."
        pathname="/admin/users"
        noIndex
      />

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {notice}
        </div>
      )}

      {/* Server-Enforced RBAC Matrix */}
      <section className="rounded-xl border border-stone-200 bg-white overflow-hidden dark:border-[#22303C] dark:bg-[#111A22]">
        <div className="border-b border-stone-200 px-5 py-4 dark:border-[#22303C]">
          <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-50">
            Role Permission Matrix (Enforced at Server API Boundary)
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Hiding UI controls is never relied on for security—every Express API route validates the
            authenticated role and logs unauthorized attempts.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-500 dark:border-[#22303C] dark:bg-[#0E161E] dark:text-stone-400">
              <tr>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-3 py-3 font-semibold">Create</th>
                <th className="px-3 py-3 font-semibold">Edit Any</th>
                <th className="px-3 py-3 font-semibold">Submit</th>
                <th className="px-3 py-3 font-semibold">Approve</th>
                <th className="px-3 py-3 font-semibold">Publish</th>
                <th className="px-3 py-3 font-semibold">Restore</th>
                <th className="px-3 py-3 font-semibold">Users</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-[#1E2C38]">
              {ROLES.map((r) => {
                const cap = roleCapabilities?.[r];
                if (!cap) return null;
                const cell = (v: boolean) => (
                  <span className={v ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-stone-400'}>
                    {v ? 'Yes' : 'No'}
                  </span>
                );
                return (
                  <tr key={r}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-stone-900 dark:text-stone-100">{cap.label}</p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400 max-w-md mt-0.5">
                        {cap.summary}
                      </p>
                    </td>
                    <td className="px-3 py-3.5">{cell(cap.canCreate)}</td>
                    <td className="px-3 py-3.5">{cell(cap.canEditAny)}</td>
                    <td className="px-3 py-3.5">{cell(cap.canSubmitReview)}</td>
                    <td className="px-3 py-3.5">{cell(cap.canApprove)}</td>
                    <td className="px-3 py-3.5">{cell(cap.canPublish)}</td>
                    <td className="px-3 py-3.5">{cell(cap.canRestoreVersion)}</td>
                    <td className="px-3 py-3.5">{cell(cap.canManageUsers)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {!isAdmin ? (
        <div className="mt-6 rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600 dark:border-[#22303C] dark:bg-[#111A22] dark:text-stone-300">
          You are currently signed in as <strong className="capitalize">{user?.role}</strong>. User
          account creation and directory listing are restricted to Administrators.
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active Accounts List */}
          <section className="lg:col-span-7 rounded-xl border border-stone-200 bg-white overflow-hidden dark:border-[#22303C] dark:bg-[#111A22]">
            <div className="border-b border-stone-200 px-5 py-4 dark:border-[#22303C]">
              <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-50">
                CMS Accounts ({users.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-stone-200 bg-stone-50 text-xs text-stone-500 dark:border-[#22303C] dark:bg-[#0E161E] dark:text-stone-400">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Name &amp; Email</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-[#1E2C38]">
                  {loading ? (
                    <tr>
                      <td colSpan={3} className="px-5 py-6 text-center text-xs text-stone-500">
                        Loading accounts...
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-stone-900 dark:text-stone-100">{u.name}</p>
                          <p className="font-mono text-xs text-stone-500 dark:text-stone-400">
                            {u.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold capitalize text-stone-700 dark:text-stone-200">
                          {u.role}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                          {formatIsoDate(u.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Create User + Sandbox Role Team Provisioning */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleCreateUser}
              className="rounded-xl border border-stone-200 bg-white p-5 space-y-3.5 dark:border-[#22303C] dark:bg-[#111A22]"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#14532D] dark:text-emerald-400" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-stone-900 dark:text-stone-50">
                  Add Editorial User
                </h2>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className={inputClass}
                  >
                    <option value="author">Author</option>
                    <option value="editor">Editor</option>
                    <option value="reviewer">Reviewer</option>
                    <option value="administrator">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300">
                    Password (10+ chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3F23] disabled:opacity-50 dark:bg-emerald-500 dark:text-[#052E16]"
              >
                Create Account
              </button>
            </form>

            <form
              onSubmit={handleSeedSandbox}
              className="rounded-xl border border-stone-200 bg-stone-50 p-5 space-y-3 dark:border-[#22303C] dark:bg-[#0E161E]"
            >
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-stone-600 dark:text-stone-300" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-stone-900 dark:text-stone-50">
                  Create Demo Role Accounts
                </h3>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                For board demonstrations, provision synthetic Author, Editor, and Reviewer test
                accounts using a temporary password you choose now (never hardcoded in source code).
              </p>
              <input
                type="password"
                required
                minLength={10}
                value={sandboxPass}
                onChange={(e) => setSandboxPass(e.target.value)}
                placeholder="Choose temporary demo password (10+ chars)"
                className={inputClass}
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-50 dark:border-[#2B3C4B] dark:bg-[#111A22] dark:text-stone-100"
              >
                Provision Author, Editor &amp; Reviewer Accounts
              </button>
            </form>
          </div>
        </div>
      )}
    </CmsLayout>
  );
}
