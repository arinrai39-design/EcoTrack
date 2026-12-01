import { Camera, Sparkles, UploadCloud, RefreshCw } from 'lucide-react';
import { getCategoryMeta, getSeverityMeta } from '../../utils/formatters';

export default function AiScannerPreview({
  previewUrl,
  analyzing,
  aiResult,
  onFileSelected,
  onReanalyze,
}) {
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onFileSelected(file);
    }
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="relative overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-100/70 transition-colors hover:border-emerald-400"
      >
        {previewUrl ? (
          <figure className="relative">
            <img
              src={previewUrl}
              alt="Waste incident preview"
              className="h-72 w-full object-cover"
            />
            {analyzing && (
              <>
                <div className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]" />
                <div className="eco-scanner-beam" />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                  <Sparkles className="h-8 w-8 animate-pulse text-emerald-300" />
                  <p className="mt-2 font-display text-sm font-bold tracking-wide">
                    EcoTrack AI Inspecting Waste Image...
                  </p>
                </div>
              </>
            )}
            <div className="absolute bottom-3 right-3 flex items-center gap-2">
              {onReanalyze && !analyzing && (
                <button
                  type="button"
                  onClick={onReanalyze}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-slate-900"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Re-run AI</span>
                </button>
              )}
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow hover:bg-white">
                <Camera className="h-3.5 w-3.5" />
                <span>Replace Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </figure>
        ) : (
          <label className="flex h-64 cursor-pointer flex-col items-center justify-center p-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <UploadCloud className="h-7 w-7" />
            </span>
            <p className="mt-3 font-display text-base font-bold text-slate-900">
              Upload or Capture Garbage Photo
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Drag & drop a photo here, or tap to open your camera/gallery. EcoTrack AI will
              classify waste type and severity automatically.
            </p>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}
      </div>

      {aiResult && !analyzing && (
        <aside className="eco-animate-in rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              <span>AI Analysis Complete</span>
            </div>
            <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 border border-emerald-200">
              {aiResult.confidence}% confidence · {aiResult.ai_source}
            </span>
          </div>

          <p className="mt-2 text-sm font-medium text-slate-800">{aiResult.summary}</p>

          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-lg bg-white/85 px-3 py-2 border border-emerald-100">
              <span className="text-slate-500">Suggested Bin / Category:</span>
              <p className="mt-0.5 font-semibold text-slate-900">
                {getCategoryMeta(aiResult.waste_category).label} (
                {getCategoryMeta(aiResult.waste_category).binColor})
              </p>
            </div>
            <div className="rounded-lg bg-white/85 px-3 py-2 border border-emerald-100">
              <span className="text-slate-500">Recommended Severity:</span>
              <p className="mt-0.5 font-semibold text-slate-900">
                {getSeverityMeta(aiResult.severity).label} (+
                {getSeverityMeta(aiResult.severity).points} Eco Points on resolution)
              </p>
            </div>
          </div>

          {aiResult.disposal_tip && (
            <p className="mt-2.5 text-xs text-emerald-900">
              <strong>Handling Guidance:</strong> {aiResult.disposal_tip}
            </p>
          )}
        </aside>
      )}
    </div>
  );
}
