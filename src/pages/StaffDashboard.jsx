import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Play,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import DashboardLayout from '../components/common/DashboardLayout';
import StatCard from '../components/common/StatCard';
import { CategoryBadge, SeverityBadge, StatusBadge } from '../components/common/StatusBadge';
import ResolveReportModal from '../components/common/ResolveReportModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  claimAndStartReport,
  fetchReports,
  resolveReportWithProof,
  subscribeToReports,
} from '../services/reportsService';
import { formatRelativeTime } from '../utils/formatters';

const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };

export default function StaffDashboard() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [reports, setReports] = useState([]);
  const [activeTab, setActiveTab] = useState('mine');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolving, setResolving] = useState(false);

  const loadReports = useCallback(async () => {
    try {
      const data = await fetchReports();
      setReports(data);
    } catch (err) {
      showToast(err.message || 'Failed to load staff task queue.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadReports();
    return subscribeToReports(() => loadReports());
  }, [loadReports]);

  const { myAssigned, unassignedQueue, completedTasks } = useMemo(() => {
    const sortPriority = (a, b) =>
      (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9);

    const mine = reports
      .filter(
        (r) =>
          r.assigned_staff_id === user?.id && ['assigned', 'in_progress'].includes(r.status),
      )
      .sort(sortPriority);

    const open = reports
      .filter((r) => r.status === 'pending' && !r.assigned_staff_id)
      .sort(sortPriority);

    const done = reports.filter(
      (r) => r.status === 'resolved' && r.assigned_staff_id === user?.id,
    );

    return { myAssigned: mine, unassignedQueue: open, completedTasks: done };
  }, [reports, user?.id]);

  const handleClaimAndStart = async (reportId) => {
    setBusyId(reportId);
    try {
      await claimAndStartReport({ reportId, staffId: user.id });
      showToast('Task claimed & marked In Progress!', 'success');
      await loadReports();
    } catch (err) {
      showToast(err.message || 'Could not start task.', 'error');
    } finally {
      setBusyId('');
    }
  };

  const handleConfirmResolve = async ({ report, proofFile, resolutionNotes }) => {
    setResolving(true);
    try {
      await resolveReportWithProof({
        reportId: report.id,
        staffId: user.id,
        proofFile,
        resolutionNotes,
      });
      showToast('Cleanup verified & reporter awarded Eco Points!', 'success');
      setResolveTarget(null);
      await loadReports();
    } catch (err) {
      showToast(err.message || 'Failed to mark resolved.', 'error');
    } finally {
      setResolving(false);
    }
  };

  const displayedList =
    activeTab === 'mine'
      ? myAssigned
      : activeTab === 'queue'
        ? unassignedQueue
        : completedTasks;

  const urgentCount = [...myAssigned, ...unassignedQueue].filter((r) =>
    ['critical', 'high'].includes(r.severity),
  ).length;

  return (
    <DashboardLayout
      title={`Cleanup Operations · ${profile?.full_name?.split(' ')[0] || 'Staff'}`}
      subtitle="Claim campus waste incidents, follow AI handling guidance, and verify cleanups with proof photos."
    >
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="My Active Tasks"
          value={myAssigned.length}
          helper="Assigned or in progress"
          icon={ClipboardList}
          tone="sky"
          loading={loading}
        />
        <StatCard
          label="Unassigned Queue"
          value={unassignedQueue.length}
          helper="Ready to claim"
          icon={MapPin}
          tone="amber"
          loading={loading}
        />
        <StatCard
          label="High / Critical"
          value={urgentCount}
          helper="Priority incidents open"
          icon={AlertTriangle}
          tone="rose"
          loading={loading}
        />
        <StatCard
          label="My Verified Cleanups"
          value={completedTasks.length}
          helper="Resolved with photo proof"
          icon={CheckCircle2}
          tone="emerald"
          loading={loading}
        />
      </section>

      <section className="eco-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'mine', label: `My Active Tasks (${myAssigned.length})` },
              { id: 'queue', label: `Unassigned Queue (${unassignedQueue.length})` },
              { id: 'done', label: `Completed (${completedTasks.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="eco-skeleton h-28 rounded-xl" />
            ))}
          </div>
        ) : displayedList.length === 0 ? (
          <div className="py-12 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-300" />
            <p className="mt-3 font-display text-base font-bold text-slate-800">
              No tasks in this view
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Switch tabs to check unassigned campus reports or completed cleanups.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {displayedList.map((report) => (
              <article
                key={report.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 lg:flex-row lg:items-center"
              >
                <img
                  src={report.image_url}
                  alt={report.title}
                  className="h-32 w-full shrink-0 rounded-xl object-cover lg:w-44"
                />

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={report.status} />
                    <SeverityBadge severity={report.severity} />
                    <CategoryBadge category={report.waste_category} />
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900">{report.title}</h3>

                  <p className="text-xs text-slate-600">
                    <strong>{report.zone?.name}</strong>
                    {report.location_detail ? ` · ${report.location_detail}` : ''} · Reported{' '}
                    {formatRelativeTime(report.created_at)} by{' '}
                    {report.reporter?.full_name || 'Student'}
                  </p>

                  {report.ai_disposal_tip && (
                    <p className="inline-flex items-start gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900 border border-emerald-100">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>
                        <strong>AI Handling Tip:</strong> {report.ai_disposal_tip}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
                  {report.status !== 'resolved' && report.status !== 'rejected' && (
                    <>
                      {(report.status === 'pending' || report.status === 'assigned') && (
                        <button
                          type="button"
                          disabled={busyId === report.id}
                          onClick={() => handleClaimAndStart(report.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>
                            {busyId === report.id
                              ? 'Starting...'
                              : report.status === 'pending'
                                ? 'Claim & Start'
                                : 'Start Cleanup'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setResolveTarget(report)}
                        className="eco-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Upload Proof &amp; Resolve</span>
                      </button>
                    </>
                  )}

                  <Link
                    to={`/reports/${report.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <span>Inspect</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ResolveReportModal
        report={resolveTarget}
        onClose={() => setResolveTarget(null)}
        onConfirm={handleConfirmResolve}
        submitting={resolving}
      />
    </DashboardLayout>
  );
}
