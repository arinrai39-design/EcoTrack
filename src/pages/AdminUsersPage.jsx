import { useCallback, useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import DashboardLayout from '../components/common/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchAllProfiles, updateUserRole } from '../services/usersService';

export default function AdminUsersPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [profiles, setProfiles] = useState([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadProfiles = useCallback(async () => {
    try {
      const data = await fetchAllProfiles();
      setProfiles(data);
    } catch (err) {
      showToast(err.message || 'Failed to fetch campus users.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const handleRoleChange = async (targetUserId, newRole) => {
    try {
      await updateUserRole(targetUserId, newRole);
      showToast('User role updated!', 'success');
      await loadProfiles();
    } catch (err) {
      showToast(err.message || 'Could not update role.', 'error');
    }
  };

  const filtered =
    roleFilter === 'all' ? profiles : profiles.filter((p) => p.role === roleFilter);

  return (
    <DashboardLayout
      title="Campus Users & Cleaning Staff"
      subtitle="Manage Student, Cleaning Staff, and Administrator permissions across Supabase RLS."
    >
      <section className="eco-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Directory ({filtered.length})
            </h2>
          </div>

          <select
            aria-label="Filter users by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="staff">Cleaning Staff</option>
            <option value="admin">Administrators</option>
          </select>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Name</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Department</th>
                <th className="py-3 pr-4">Eco Points</th>
                <th className="py-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Loading directory...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      {p.full_name}
                      {p.id === user?.id && (
                        <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-800">
                          You
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{p.email}</td>
                    <td className="py-3 pr-4 text-slate-600">{p.department}</td>
                    <td className="py-3 pr-4 font-mono font-bold text-emerald-700">
                      {p.eco_points}
                    </td>
                    <td className="py-3">
                      <select
                        aria-label={`Role for ${p.full_name}`}
                        value={p.role}
                        disabled={p.id === user?.id}
                        onChange={(e) => handleRoleChange(p.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:bg-slate-100"
                      >
                        <option value="student">Student</option>
                        <option value="staff">Cleaning Staff</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardLayout>
  );
}
