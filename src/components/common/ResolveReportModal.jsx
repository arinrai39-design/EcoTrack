import { useState } from 'react';
import { Camera, CheckCircle2, X } from 'lucide-react';

export default function ResolveReportModal({ report, onClose, onConfirm, submitting }) {
  const [proofFile, setProofFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  if (!report) return null;

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setProofFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!proofFile) {
      setError('Please upload an after-cleanup verification photograph.');
      return;
    }
    onConfirm({ report, proofFile, resolutionNotes: notes });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resolve-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
    >
      <div className="eco-animate-in w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="resolve-modal-title" className="font-display text-xl font-bold text-slate-900">
              Verify & Complete Cleanup
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {report.title} · {report.zone?.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800">
              After-Cleanup Proof Photo <span className="text-rose-600">*</span>
            </label>
            <div className="mt-2">
              {previewUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-slate-200">
                  <img
                    src={previewUrl}
                    alt="After cleanup proof"
                    className="h-48 w-full object-cover"
                  />
                  <label className="absolute bottom-2 right-2 cursor-pointer rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow">
                    Change Photo
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFile}
                      className="hidden"
                    />
                  </label>
                </div>
              ) : (
                <label className="flex h-40 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-emerald-400">
                  <Camera className="h-7 w-7 text-emerald-600" />
                  <span className="mt-2 text-sm font-medium text-slate-700">
                    Upload Clean Site Photo
                  </span>
                  <span className="text-xs text-slate-500">
                    Stored in Supabase Storage for audit transparency
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFile}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="resolution-notes" className="block text-sm font-semibold text-slate-800">
              Resolution Notes
            </label>
            <textarea
              id="resolution-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Waste sorted into blue & green bins, area swept and sanitized."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          {error && <p className="text-sm font-medium text-rose-600">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="eco-btn-primary inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{submitting ? 'Uploading Proof...' : 'Mark Resolved'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
