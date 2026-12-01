import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Clock,
  Award,
  FileText,
  Trophy,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import DashboardLayout from '../components/common/DashboardLayout';
import StatCard from '../components/common/StatCard';
import { CategoryBadge, SeverityBadge, StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchReports, subscribeToReports } from '../services/reportsService';
import { fetchEcoLeaderboard } from '../services/usersService';
import { formatRelativeTime, getCategoryMeta } from '../utils/formatters';

export default function StudentDashboard() {
  const { user, profile, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [reports, setReports] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [myReports, leaders] = await Promise.all([
        fetchReports({ reporterId: user.id }),
        fetchEcoLeaderboard(6),
      ]);
      setReports(myReports);
      setLeaderboard(leaders);
    } catch (err) {
      showToast(err.message || 'Failed to load student dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.id, showToast]);

  useEffect(() => {
    loadData();
    const unsub = subscribeToReports(() => {
      loadData();
      refreshProfile();
    });
    return unsub;
  }, [loadData, refreshProfile]);

  const stats = useMemo(() => {
    const total = reports.length;
    const resolved = reports.filter((r) => r.status === 'resolved').length;
    const active = reports.filter((r) =>
      ['pending', 'assigned', 'in_progress'].includes(r.status),
    ).length;
    return { total, resolved, active };
  }, [reports]);

  const categoryChartData = useMemo(() => {
    const counts = {};
    reports.forEach((r) => {
      counts[r.waste_category] = (counts[r.waste_category] || 0) + 1;
    });
    return Object.entries(counts).map(([cat, count]) => ({
      name: getCategoryMeta(cat).label.split(' ')[0],
      count,
    }));
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (statusFilter === 'all') return reports;
    return reports.filter((r) => r.status === statusFilter);
  }, [reports, statusFilter]);

  return (
    <DashboardLayout
      title={`Hello, ${profile?.full_name?.split(' ')[0] || 'Student'}`}
      subtitle="Report campus waste with AI photo inspection and track cleanup resolutions in real time."
      actions={
        <Link
          to="/student/report"
          className="eco-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold"
        >
          <Camera className="h-4 w-4" />
          <span>Report Campus Waste</span>
        </Link>
      }
    >
      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="My Reports"
          value={stats.total}
          helper="Submitted to campus feed"
          icon={FileText}
          tone="sky"
          loading={loading}
        />
        <StatCard
          label="Active Cleanup"
          value={stats.active}
          helper="Pending or in progress"
          icon={Clock}
          tone="amber"
          loading={loading}
        />
        <StatCard
          label="Verified Cleanups"
          value={stats.resolved}
          helper="Resolved with proof photo"
          icon={CheckCircle2}
          tone="emerald"
          loading={loading}
        />
        <StatCard
          label="Eco Points"
          value={profile?.eco_points ?? 0}
          helper="Earned automatically on resolution"
          icon={Award}
          tone="indigo"
          loading={loading}
        />
      </section>

      {/* Main Split: Reports List + Chart & Leaderboard */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="eco-card p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="font-display text-lg font-bold text-slate-900">My Submitted Reports</h2>
            <select
              aria-label="Filter my reports by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Triage</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {loading ? (
            <div className="mt-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="eco-skeleton h-24 rounded-xl" />
              ))}
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="py-12 text-center">
              <Camera className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-display text-base font-bold text-slate-800">
                No waste reports found
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Spot overflowing bins or litter on campus? Upload a photo to dispatch staff.
              </p>
              <Link
                to="/student/report"
                className="eco-btn-primary mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-bold"
              >
                <Camera className="h-4 w-4" />
                <span>Submit First Report</span>
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              {filteredReports.map((report) => (
                <article
                  key={report.id}
                  className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-emerald-200 hover:bg-slate-50/70 sm:flex-row sm:items-center"
                >
                  <img
                    src={report.image_url}
                    alt={report.title}
                    className="h-24 w-full shrink-0 rounded-lg object-cover sm:w-28"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={report.status} />
                      <CategoryBadge category={report.waste_category} />
                      <SeverityBadge severity={report.severity} />
                    </div>
                    <h3 className="truncate font-display text-base font-bold text-slate-900">
                      {report.title}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {report.zone?.name || 'Campus Zone'} · {formatRelativeTime(report.created_at)}
                      {report.points_awarded > 0 && (
                        <span className="ml-2 font-semibold text-emerald-700">
                          +{report.points_awarded} pts
                        </span>
                      )}
                    </p>
                  </div>
                  <Link
                    to={`/reports/${report.id}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <span>Details</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="space-y-6 lg:col-span-4">
          {/* Student Category Chart */}
          <section className="eco-card p-5">
            <h2 className="font-display text-base font-bold text-slate-900">
              My Waste Breakdown
            </h2>
            <p className="text-xs text-slate-500">Live count by AI-detected waste stream</p>
            {categoryChartData.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                Submit a report to see your category chart.
              </p>
            ) : (
              <div className="mt-4 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Real Eco Leaderboard */}
          <section className="eco-card p-5">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Campus Eco Champions
              </h2>
            </div>
            <div className="mt-4 space-y-2.5">
              {leaderboard.length === 0 ? (
                <p className="text-xs text-slate-500">No leaderboard entries yet.</p>
              ) : (
                leaderboard.map((leader, idx) => (
                  <div
                    key={leader.id}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                      leader.id === user?.id
                        ? 'border border-emerald-200 bg-emerald-50 font-semibold'
                        : 'bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white font-mono text-[11px] font-bold text-slate-700 shadow-sm">
                        {idx + 1}
                      </span>
                      <div className="truncate">
                        <p className="truncate font-semibold text-slate-900">{leader.full_name}</p>
                        <p className="truncate text-[11px] text-slate-500">{leader.department}</p>
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono font-bold text-emerald-800">
                      {leader.eco_points} pts
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
