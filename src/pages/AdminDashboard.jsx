import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileWarning,
  Search,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import DashboardLayout from '../components/common/DashboardLayout';
import StatCard from '../components/common/StatCard';
import { CategoryBadge, SeverityBadge, StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  assignStaffToReport,
  fetchReports,
  subscribeToReports,
  updateReportStatus,
} from '../services/reportsService';
import { fetchCampusZones } from '../services/zonesService';
import { fetchCleaningStaff } from '../services/usersService';
import {
  WASTE_CATEGORIES,
  exportReportsCsv,
  formatRelativeTime,
  getCategoryMeta,
} from '../utils/formatters';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [reports, setReports] = useState([]);
  const [zones, setZones] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const loadAll = useCallback(async () => {
    try {
      const [reportsData, zonesData, staffData] = await Promise.all([
        fetchReports({ limit: 500 }),
        fetchCampusZones(),
        fetchCleaningStaff(),
      ]);
      setReports(reportsData);
      setZones(zonesData);
      setStaffList(staffData);
    } catch (err) {
      showToast(err.message || 'Failed to load admin analytics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
    return subscribeToReports(() => loadAll());
  }, [loadAll]);

  const metrics = useMemo(() => {
    const total = reports.length;
    const open = reports.filter((r) =>
      ['pending', 'assigned', 'in_progress'].includes(r.status),
    ).length;
    const resolvedList = reports.filter((r) => r.status === 'resolved');
    const resolutionRate = total > 0 ? Math.round((resolvedList.length / total) * 100) : 0;

    const avgHours =
      resolvedList.length > 0
        ? (
            resolvedList.reduce((acc, r) => {
              if (!r.resolved_at || !r.created_at) return acc;
              return acc + (new Date(r.resolved_at) - new Date(r.created_at)) / 3600000;
            }, 0) / resolvedList.length
          ).toFixed(1)
        : '—';

    return { total, open, resolutionRate, avgHours };
  }, [reports]);

  // 7-day trend computed dynamically from real reports
  const dailyTrendData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      days.push({ key, label, reported: 0, resolved: 0 });
    }
    const byKey = Object.fromEntries(days.map((d) => [d.key, d]));

    reports.forEach((r) => {
      const cKey = r.created_at?.slice(0, 10);
      if (byKey[cKey]) byKey[cKey].reported += 1;
      const resKey = r.resolved_at?.slice(0, 10);
      if (r.status === 'resolved' && byKey[resKey]) byKey[resKey].resolved += 1;
    });

    return days;
  }, [reports]);

  // Zone hotspots computed dynamically
  const zoneChartData = useMemo(() => {
    return zones.map((z) => {
      const zoneReports = reports.filter((r) => r.zone_id === z.id);
      return {
        code: z.code,
        name: z.name,
        open: zoneReports.filter((r) => r.status !== 'resolved' && r.status !== 'rejected').length,
        resolved: zoneReports.filter((r) => r.status === 'resolved').length,
      };
    });
  }, [zones, reports]);

  // Category distribution computed dynamically
  const categoryChartData = useMemo(() => {
    const counts = {};
    reports.forEach((r) => {
      counts[r.waste_category] = (counts[r.waste_category] || 0) + 1;
    });
    return WASTE_CATEGORIES.map((cat) => ({
      name: cat.label.split(' ')[0],
      value: counts[cat.value] || 0,
      color: cat.chartColor,
    })).filter((d) => d.value > 0);
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (zoneFilter !== 'all' && r.zone_id !== zoneFilter) return false;
      if (categoryFilter !== 'all' && r.waste_category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          r.title.toLowerCase().includes(q) ||
          (r.zone?.name || '').toLowerCase().includes(q) ||
          (r.reporter?.full_name || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [reports, statusFilter, zoneFilter, categoryFilter, search]);

  const handleAssignStaff = async (reportId, staffId) => {
    const staffMember = staffList.find((s) => s.id === staffId);
    try {
      await assignStaffToReport({
        reportId,
        staffId: staffId || null,
        actorId: user.id,
        staffName: staffMember?.full_name,
      });
      showToast(
        staffId ? `Assigned to ${staffMember?.full_name}` : 'Report returned to unassigned queue',
        'success',
      );
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Assignment failed.', 'error');
    }
  };

  const handleStatusChange = async (reportId, nextStatus) => {
    try {
      await updateReportStatus({
        reportId,
        actorId: user.id,
        status: nextStatus,
        note: `Administrator set status to ${nextStatus}.`,
      });
      showToast(`Report marked as ${nextStatus}`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message || 'Status update failed.', 'error');
    }
  };

  return (
    <DashboardLayout
      title="Admin Command Center"
      subtitle="Live campus waste analytics, staff dispatch, and real-time zone monitoring."
      actions={
        <button
          type="button"
          onClick={() => exportReportsCsv(filteredReports)}
          disabled={filteredReports.length === 0}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <Download className="h-4 w-4 text-emerald-600" />
          <span>Export CSV ({filteredReports.length})</span>
        </button>
      }
    >
      {/* KPI Row */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Incidents"
          value={metrics.total}
          helper="All-time PostgreSQL records"
          icon={BarChart3}
          tone="indigo"
          loading={loading}
        />
        <StatCard
          label="Open Backlog"
          value={metrics.open}
          helper="Pending, assigned, or active"
          icon={FileWarning}
          tone="amber"
          loading={loading}
        />
        <StatCard
          label="Resolution Rate"
          value={`${metrics.resolutionRate}%`}
          helper="Verified with cleanup proof"
          icon={CheckCircle2}
          tone="emerald"
          loading={loading}
        />
        <StatCard
          label="Avg Resolution Time"
          value={metrics.avgHours === '—' ? '—' : `${metrics.avgHours}h`}
          helper="Report to verified cleanup"
          icon={Clock}
          tone="sky"
          loading={loading}
        />
      </section>

      {/* Recharts Analytics Grid */}
      <section className="grid gap-6 lg:grid-cols-12">
        <article className="eco-card p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-slate-900">
            7-Day Report vs. Resolution Velocity
          </h2>
          <p className="text-xs text-slate-500">Live time-series from Supabase timestamps</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrendData}>
                <defs>
                  <linearGradient id="ecoGradReported" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="ecoGradResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="reported"
                  name="Reported"
                  stroke="#0284c7"
                  fill="url(#ecoGradReported)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#059669"
                  fill="url(#ecoGradResolved)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="eco-card p-5 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-slate-900">
            Waste Stream Breakdown
          </h2>
          <p className="text-xs text-slate-500">AI-classified material distribution</p>
          {categoryChartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-slate-400">
              No incident data recorded yet.
            </div>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {categoryChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="eco-card p-5 lg:col-span-12">
          <h2 className="font-display text-base font-bold text-slate-900">
            Campus Zone Hotspots
          </h2>
          <p className="text-xs text-slate-500">Open vs. resolved incidents per campus block</p>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="open" name="Open Issues" fill="#f59e0b" radius={[5, 5, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#059669" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>

      {/* Live Incident Management Table */}
      <section className="eco-card p-5">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Incident Dispatch &amp; Triage
            </h2>
            <p className="text-xs text-slate-500">
              Assign cleaning staff directly or inspect before/after evidence
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, zone, reporter..."
                className="rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="rejected">Dismissed</option>
            </select>

            <select
              aria-label="Filter by zone"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="all">All Zones</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="all">All Categories</option>
              {WASTE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {getCategoryMeta(c.value).label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Incident</th>
                <th className="py-3 pr-4">Zone &amp; Reporter</th>
                <th className="py-3 pr-4">AI Classification</th>
                <th className="py-3 pr-4">Assign Staff</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                    No matching waste reports found.
                  </td>
                </tr>
              ) : (
                filteredReports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={report.image_url}
                          alt={report.title}
                          className="h-12 w-12 shrink-0 rounded-lg object-cover border border-slate-200"
                        />
                        <div className="max-w-[200px]">
                          <p className="truncate font-semibold text-slate-900">{report.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {formatRelativeTime(report.created_at)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-800">{report.zone?.name}</p>
                      <p className="text-[11px] text-slate-500">
                        by {report.reporter?.full_name || 'Student'}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1.5">
                        <CategoryBadge category={report.waste_category} />
                        <SeverityBadge severity={report.severity} />
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        aria-label={`Assign staff to ${report.title}`}
                        value={report.assigned_staff_id || ''}
                        disabled={report.status === 'resolved'}
                        onChange={(e) => handleAssignStaff(report.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 disabled:bg-slate-100"
                      >
                        <option value="">Unassigned</option>
                        {staffList.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.full_name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-col gap-1">
                        <StatusBadge status={report.status} />
                        {report.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleStatusChange(
                                report.id,
                                report.status === 'rejected' ? 'pending' : 'rejected',
                              )
                            }
                            className="text-left text-[11px] font-medium text-slate-500 hover:text-slate-800 underline"
                          >
                            {report.status === 'rejected' ? 'Re-open' : 'Dismiss'}
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        to={`/reports/${report.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <span>View</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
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
