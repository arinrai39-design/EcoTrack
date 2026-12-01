import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Play,
  Sparkles,
  User,
} from 'lucide-react';
import DashboardLayout from '../components/common/DashboardLayout';
import { CategoryBadge, SeverityBadge, StatusBadge } from '../components/common/StatusBadge';
import ResolveReportModal from '../components/common/ResolveReportModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  claimAndStartReport,
  fetchReportById,
  resolveReportWithProof,
} from '../services/reportsService';
import { formatDateTime, getDashboardPathForRole } from '../utils/formatters';

export default function ReportDetailsPage() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showResolve, setShowResolve] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadReport = useCallback(async () => {
    try {
      const data = await fetchReportById(id);
      setReport(data);
    } catch (err) {
      showToast(err.message || 'Could not load report details.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleStart = async () => {
    setSubmitting(true);
    try {
      await claimAndStartReport({ reportId: report.id, staffId: user.id });
      showToast('Cleanup started!', 'success');
      await loadReport();
    } catch (err) {
      showToast(err.message || 'Failed to start cleanup.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async ({ proofFile, resolutionNotes }) => {
    setSubmitting(true);
    try {
      await resolveReportWithProof({
        reportId: report.id,
        staffId: user.id,
        proofFile,
        resolutionNotes,
      });
      showToast('Cleanup verified & marked resolved!', 'success');
      setShowResolve(false);
      await loadReport();
    } catch (err) {
      showToast(err.message || 'Failed to resolve report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const backPath = getDashboardPathForRole(profile?.role);
  const canActAsStaff =
    (profile?.role === 'staff' || profile?.role === 'admin') &&
    report &&
    report.status !== 'resolved' &&
    report.status !== 'rejected';

  return (
    <DashboardLayout
      title={report ? report.title : 'Incident Details'}
      subtitle={report ? `${report.zone?.name || 'Campus Zone'} · Full audit trail & AI analysis` : ''}
      actions={
        <Link
          to={backPath}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
      }
    >
      {loading ? (
        <div className="eco-skeleton h-80 rounded-2xl" />
      ) : !report ? (
        <div className="eco-card p-8 text-center text-sm text-slate-600">
          Report not found or unavailable.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Before & After Photos */}
          <section className="space-y-6 lg:col-span-7">
            <article className="eco-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={report.status} />
                  <CategoryBadge category={report.waste_category} />
                  <SeverityBadge severity={report.severity} />
                </div>
                {report.points_awarded > 0 && (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs font-bold text-emerald-800">
                    +{report.points_awarded} Eco Points Awarded
                  </span>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <figure className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img
                    src={report.image_url}
                    alt="Before cleanup"
                    className="h-64 w-full object-cover"
                  />
                  <figcaption className="px-3 py-2 text-xs font-semibold text-slate-600">
                    Reported Photo (Before)
                  </figcaption>
                </figure>

                <figure className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  {report.resolved_image_url ? (
                    <img
                      src={report.resolved_image_url}
                      alt="After cleanup verification"
                      className="h-64 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-64 flex-col items-center justify-center p-4 text-center text-xs text-slate-400">
                      <CheckCircle2 className="h-8 w-8 text-slate-300" />
                      <p className="mt-2">After-cleanup verification photo pending resolution.</p>
                    </div>
                  )}
                  <figcaption className="px-3 py-2 text-xs font-semibold text-slate-600">
                    Verified Proof Photo (After)
                  </figcaption>
                </figure>
              </div>

              {report.description && (
                <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Reporter Description
                  </p>
                  <p className="mt-1">{report.description}</p>
                </div>
              )}

              {report.resolution_notes && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Staff Resolution Notes
                  </p>
                  <p className="mt-1">{report.resolution_notes}</p>
                </div>
              )}

              {canActAsStaff && (
                <div className="flex flex-wrap gap-2.5 pt-2">
                  {report.status !== 'in_progress' && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleStart}
                      className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-700"
                    >
                      <Play className="h-4 w-4" />
                      <span>Start Cleanup</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowResolve(true)}
                    className="eco-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Upload Proof &amp; Mark Resolved</span>
                  </button>
                </div>
              )}
            </article>
          </section>

          {/* Metadata, AI Insights & Audit Logs */}
          <aside className="space-y-6 lg:col-span-5">
            <article className="eco-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  <span>AI Inspection Metadata</span>
                </h2>
                <span className="font-mono text-xs font-semibold text-emerald-700">
                  {report.ai_confidence || 0}% conf.
                </span>
              </div>
              <p className="text-xs text-slate-600">
                <strong>Source:</strong> {report.ai_source || 'EcoTrack AI'}
              </p>
              {report.ai_summary && (
                <p className="text-sm text-slate-700">{report.ai_summary}</p>
              )}
              {report.ai_disposal_tip && (
                <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 border border-emerald-100">
                  <strong>Handling Guidance:</strong> {report.ai_disposal_tip}
                </div>
              )}
            </article>

            <article className="eco-card p-5 space-y-3 text-xs">
              <h2 className="font-display text-base font-bold text-slate-900">Incident Metadata</h2>
              <div className="space-y-2 text-slate-600">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span>
                    {report.zone?.name} ({report.zone?.code})
                    {report.location_detail ? ` · ${report.location_detail}` : ''}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-400" />
                  <span>
                    Reported by <strong>{report.reporter?.full_name}</strong> (
                    {report.reporter?.department})
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <User className="h-4 w-4 text-slate-400" />
                  <span>
                    Assigned Staff:{' '}
                    <strong>{report.assigned_staff?.full_name || 'Unassigned'}</strong>
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>Created: {formatDateTime(report.created_at)}</span>
                </p>
                {report.resolved_at && (
                  <p className="flex items-center gap-2 text-emerald-700 font-semibold">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Resolved: {formatDateTime(report.resolved_at)}</span>
                  </p>
                )}
              </div>
            </article>

            <article className="eco-card p-5">
              <h2 className="font-display text-base font-bold text-slate-900">Activity Timeline</h2>
              <ol className="mt-4 space-y-3 border-l-2 border-emerald-200 pl-4">
                {(report.logs || []).map((log) => (
                  <li key={log.id} className="relative text-xs">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-emerald-600" />
                    <p className="font-bold text-slate-800">{log.action.replaceAll('_', ' ')}</p>
                    <p className="text-slate-600">{log.note}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {log.actor?.full_name || 'System'} · {formatDateTime(log.created_at)}
                    </p>
                  </li>
                ))}
              </ol>
            </article>
          </aside>
        </div>
      )}

      <ResolveReportModal
        report={showResolve ? report : null}
        onClose={() => setShowResolve(false)}
        onConfirm={handleResolve}
        submitting={submitting}
      />
    </DashboardLayout>
  );
}
