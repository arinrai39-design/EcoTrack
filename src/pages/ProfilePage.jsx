import { useEffect, useState } from 'react';
import { Save, Award } from 'lucide-react';
import DashboardLayout from '../components/common/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { updateOwnProfile } from '../services/usersService';

export default function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setDepartment(profile.department || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateOwnProfile(user.id, { fullName, department, phone });
      await refreshProfile();
      showToast('Profile saved to Supabase!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="My Campus Profile"
      subtitle="Update your campus contact details stored in Supabase PostgreSQL."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="eco-card p-6 lg:col-span-7">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label htmlFor="prof-email" className="block text-sm font-semibold text-slate-800">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={profile?.email || user?.email || ''}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-600"
              />
            </div>

            <div>
              <label htmlFor="prof-name" className="block text-sm font-semibold text-slate-800">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-dept" className="block text-sm font-semibold text-slate-800">
                  Department / Unit
                </label>
                <input
                  id="prof-dept"
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-sm font-semibold text-slate-800">
                  Phone (Optional)
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="eco-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </form>
        </section>

        <aside className="eco-card p-6 lg:col-span-5 space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <Award className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Account Role
              </p>
              <p className="font-display text-lg font-extrabold uppercase text-slate-900">
                {profile?.role || 'student'}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-emerald-50 p-4 border border-emerald-100">
            <p className="text-xs font-semibold text-emerald-800">Total Eco Points</p>
            <p className="mt-1 font-display text-3xl font-extrabold text-emerald-700">
              {profile?.eco_points ?? 0}
            </p>
            <p className="mt-1 text-xs text-emerald-800/80">
              Points are awarded automatically by PostgreSQL triggers whenever your reported
              incidents are verified resolved.
            </p>
          </div>
        </aside>
      </div>
    </DashboardLayout>
  );
}
