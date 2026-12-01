import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Camera,
  ClipboardList,
  MapPin,
  Users,
  UserCircle,
  Sparkles,
} from 'lucide-react';
import Navbar from './Navbar';
import { useAuth } from '../../context/AuthContext';

export default function DashboardLayout({ title, subtitle, actions, children }) {
  const { profile } = useAuth();
  const role = profile?.role || 'student';

  const navItems =
    role === 'admin'
      ? [
          { to: '/admin', label: 'Command Center', icon: LayoutDashboard, end: true },
          { to: '/admin/zones', label: 'Campus Zones', icon: MapPin },
          { to: '/admin/users', label: 'Users & Staff', icon: Users },
          { to: '/profile', label: 'My Profile', icon: UserCircle },
        ]
      : role === 'staff'
        ? [
            { to: '/staff', label: 'Cleanup Queue', icon: ClipboardList, end: true },
            { to: '/profile', label: 'My Profile', icon: UserCircle },
          ]
        : [
            { to: '/student', label: 'My Eco Hub', icon: LayoutDashboard, end: true },
            { to: '/student/report', label: 'Report Waste', icon: Camera },
            { to: '/profile', label: 'My Profile', icon: UserCircle },
          ];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:px-8">
        {/* Sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="eco-card p-4">
            <div className="mb-4 rounded-xl bg-emerald-50 p-3.5 border border-emerald-100">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{role} Workspace</span>
              </div>
              <p className="mt-1 truncate font-display text-sm font-bold text-slate-900">
                {profile?.full_name || 'Campus Member'}
              </p>
              <p className="truncate text-xs text-slate-600">{profile?.department || 'General'}</p>
              {role === 'student' && (
                <p className="mt-2 inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-emerald-700 shadow-sm">
                  {profile?.eco_points ?? 0} Eco Points
                </p>
              )}
            </div>

            <nav aria-label="Workspace navigation" className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 space-y-6">
          <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
          </header>

          {children}
        </main>
      </div>
    </div>
  );
}
