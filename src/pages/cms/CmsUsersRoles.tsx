import { useEffect, useState, type FormEvent } from 'react';
import { Shield, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { formatDisplayDate } from '../../config/site';
import { SeoHead } from '../../components/public/SeoHead';
import type { CmsUser, RoleCapabilities, UserRole } from '../../types/cms';

export function CmsUsersRoles() {
  const { token, user, allRoleCapabilities } = useAuth();
  const [users, setUsers] = useState<CmsUser[]>([]);
  const [roleCaps, setRoleCaps] = useState<Record<string, RoleCapabilities> | null>(allRoleCapabilities);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('editor');
  const [password, setPassword] = useState('');
  const [sandboxPassword, setSandboxPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadUsers = () => {
    if (!token || user?.role !== 'administrator') return;
    apiFetch<{ users: CmsUser[]; roleCapabilities: Record<string, RoleCapabilities> }>('/api/admin/users', { token })
      .then((res) => {
        setUsers(res.users || []);
        setRoleCaps(res.roleCapabilities);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadUsers();
  }, [token, user]);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErr(null);
    setMsg(null);
    try {
      await apiFetch('/api/admin/users', {
        method: 'POST',
        token,
        body: JSON.stringify({ name, email, role, password }),
      });
      setName('');
      setEmail('');
      setPassword('');
      setMsg('Created new CMS user account.');
      loadUsers();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to create user.');
    }
  };

  const handleSandbox = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErr(null);
    setMsg(null);
    try {
      await apiFetch('/api/admin/users/seed-sandbox', {
        method: 'POST',
        token,
        body: JSON.stringify({ password: sandboxPassword }),
      });
      setSandboxPassword('');
      setMsg('Demo Author, Editor, and Reviewer accounts provisioned.');
      loadUsers();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to provision sandbox users.');
    }
  };

  return (
    <div className="space-y-8">
      <SeoHead title="Users & Role Permissions" noindex />

      <div>
        <h1 className="text-2xl font-extrabold text-[#003457] dark:text-white">Users & Role-Based Permissions</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Review editorial capability boundaries and manage Tourism Saskatchewan CMS staff accounts.
        </p>
      </div>

      {err && <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800">{err}</div>}
      {msg && <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">{msg}</div>}

      {/* Role Matrix */}
      {roleCaps && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-[#273E54] dark:bg-[#132232]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F8F9FA] uppercase text-slate-600 dark:border-[#273E54] dark:bg-[#0D1824] dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Role</th>
                <th className="px-3 py-3">Create Drafts</th>
                <th className="px-3 py-3">Edit Any</th>
                <th className="px-3 py-3">Approve / Reject</th>
                <th className="px-3 py-3">Publish / Schedule</th>
                <th className="px-3 py-3">Restore Revisions</th>
                <th className="px-3 py-3">Manage Users</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#273E54]">
              {Object.entries(roleCaps).map(([rName, caps]) => (
                <tr key={rName}>
                  <td className="px-4 py-2.5 font-extrabold uppercase text-[#003457] dark:text-[#41B6E6]">{rName}</td>
                  <td className="px-3 py-2.5">{caps.canCreate ? 'Yes' : 'No'}</td>
                  <td className="px-3 py-2.5">{caps.canEditAny ? 'Yes' : 'Own Drafts'}</td>
                  <td className="px-3 py-2.5">{caps.canApproveOrReject ? 'Yes' : 'No'}</td>
                  <td className="px-3 py-2.5">{caps.canPublishOrSchedule ? 'Yes' : 'No'}</td>
                  <td className="px-3 py-2.5">{caps.canRestoreRevision ? 'Yes' : 'No'}</td>
                  <td className="px-3 py-2.5">{caps.canManageUsers ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {user?.role === 'administrator' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form onSubmit={handleCreateUser} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#273E54] dark:bg-[#132232]">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#003457] dark:text-white">
              <UserPlus className="h-4 w-4 text-[#046A38]" />
              Create Staff User
            </h2>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name *" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address *" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white">
              <option value="administrator">Administrator</option>
              <option value="editor">Editor</option>
              <option value="reviewer">Reviewer</option>
              <option value="author">Author</option>
            </select>
            <input type="password" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 10 chars) *" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            <button type="submit" className="rounded-lg bg-[#046A38] px-5 py-2 text-xs font-bold text-white hover:bg-[#03552d]">
              Create Account
            </button>
          </form>

          <form onSubmit={handleSandbox} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-[#273E54] dark:bg-[#132232]">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#003457] dark:text-white">
              <Shield className="h-4 w-4 text-[#00558C]" />
              Provision Sandbox Demo Accounts
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Creates or updates <code>author@demo.tourismsask.local</code>, <code>editor@demo.tourismsask.local</code>, and <code>reviewer@demo.tourismsask.local</code> with the specified password.
            </p>
            <input type="password" required minLength={10} value={sandboxPassword} onChange={(e) => setSandboxPassword(e.target.value)} placeholder="Shared sandbox password (min 10 chars) *" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white" />
            <button type="submit" className="rounded-lg bg-[#00558C] px-5 py-2 text-xs font-bold text-white hover:bg-[#003457]">
              Provision Sandbox Role Accounts
            </button>

            <div className="border-t border-slate-200 pt-4 dark:border-[#273E54]">
              <h3 className="mb-2 text-xs font-bold uppercase text-slate-500">Registered Users ({users.length})</h3>
              <ul className="space-y-1.5 text-xs">
                {users.map((u) => (
                  <li key={u.id} className="flex items-center justify-between">
                    <span><strong>{u.name}</strong> ({u.email})</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase dark:bg-[#0D1824]">{u.role} • {formatDisplayDate(u.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
