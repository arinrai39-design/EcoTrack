import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, MapPin, AlertCircle } from 'lucide-react';
import DashboardLayout from '../components/common/DashboardLayout';
import AiScannerPreview from '../components/common/AiScannerPreview';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { classifyWasteImage } from '../services/wasteAiService';
import { createWasteReport } from '../services/reportsService';
import { fetchCampusZones } from '../services/zonesService';
import { SEVERITY_OPTIONS, WASTE_CATEGORIES } from '../utils/formatters';

export default function ReportWastePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [zones, setZones] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  const [title, setTitle] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [wasteCategory, setWasteCategory] = useState('mixed');
  const [severity, setSeverity] = useState('medium');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCampusZones({ activeOnly: true })
      .then((data) => {
        setZones(data);
        if (data.length > 0) setZoneId(data[0].id);
      })
      .catch((err) => showToast(err.message || 'Could not load campus zones.', 'error'));
  }, [showToast]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const runAiAnalysis = async (file, hintText = '') => {
    setAnalyzing(true);
    try {
      const result = await classifyWasteImage(file, hintText);
      setAiResult(result);
      setWasteCategory(result.waste_category);
      setSeverity(result.severity);
      if (!title.trim() && result.suggested_title) {
        setTitle(result.suggested_title);
      }
      if (!description.trim() && result.summary) {
        setDescription(result.summary);
      }
      showToast(`AI detected ${result.waste_category} (${result.confidence}% confidence)`, 'success');
    } catch (err) {
      showToast(err.message || 'AI analysis could not complete; select manually.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileSelected = (file) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
    runAiAnalysis(file, `${title} ${locationDetail}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!imageFile) {
      setError('Please upload or capture a photograph of the waste incident.');
      return;
    }
    if (!zoneId) {
      setError('Please select a campus zone.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createWasteReport({
        reporterId: user.id,
        zoneId,
        title,
        description,
        locationDetail,
        imageFile,
        wasteCategory,
        severity,
        aiConfidence: aiResult?.confidence ?? 0,
        aiSummary: aiResult?.summary ?? '',
        aiDisposalTip: aiResult?.disposal_tip ?? '',
        aiSource: aiResult?.ai_source ?? 'Manual Submission',
      });
      showToast('Waste report submitted to campus dispatch!', 'success');
      navigate(`/reports/${created.id}`);
    } catch (err) {
      setError(err.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Report Campus Waste"
      subtitle="Snap a photo—EcoTrack AI classifies waste type, severity, and bin routing automatically."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="eco-card p-6 lg:col-span-6">
          <h2 className="mb-4 font-display text-lg font-bold text-slate-900">
            1. Photograph &amp; AI Inspection
          </h2>
          <AiScannerPreview
            previewUrl={previewUrl}
            analyzing={analyzing}
            aiResult={aiResult}
            onFileSelected={handleFileSelected}
            onReanalyze={() => imageFile && runAiAnalysis(imageFile, `${title} ${locationDetail}`)}
          />
        </section>

        <section className="eco-card p-6 lg:col-span-6">
          <h2 className="mb-4 font-display text-lg font-bold text-slate-900">
            2. Location &amp; Incident Details
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="report-title" className="block text-sm font-semibold text-slate-800">
                Incident Title <span className="text-rose-600">*</span>
              </label>
              <input
                id="report-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Overflowing plastic bottles near canteen entrance"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="report-zone" className="block text-sm font-semibold text-slate-800">
                  Campus Zone <span className="text-rose-600">*</span>
                </label>
                <div className="relative mt-1.5">
                  <select
                    id="report-zone"
                    required
                    value={zoneId}
                    onChange={(e) => setZoneId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  >
                    {zones.length === 0 && <option value="">Loading campus zones...</option>}
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} ({z.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="report-spot"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Exact Spot / Floor
                </label>
                <div className="relative mt-1.5">
                  <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="report-spot"
                    type="text"
                    value={locationDetail}
                    onChange={(e) => setLocationDetail(e.target.value)}
                    placeholder="2nd floor staircase"
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="report-category"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Waste Category
                </label>
                <select
                  id="report-category"
                  value={wasteCategory}
                  onChange={(e) => setWasteCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  {WASTE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="report-severity"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Severity Level
                </label>
                <select
                  id="report-severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                >
                  {SEVERITY_OPTIONS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label} (+{s.points} pts)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="report-desc" className="block text-sm font-semibold text-slate-800">
                Additional Notes
              </label>
              <textarea
                id="report-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe bin condition, spill hazard, or access notes for staff..."
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || analyzing}
              className="eco-btn-primary flex w-full items-center justify-center gap-2 py-3 text-sm font-bold"
            >
              <Send className="h-4 w-4" />
              <span>
                {submitting
                  ? 'Uploading Photo & Dispatching...'
                  : analyzing
                    ? 'Waiting for AI Scan...'
                    : 'Submit Waste Report'}
              </span>
            </button>
          </form>
        </section>
      </div>
    </DashboardLayout>
  );
}
