export default function StatCard({ label, value, helper, icon: Icon, tone = 'emerald', loading = false }) {
  const toneStyles = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    sky: 'bg-sky-50 text-sky-700 border-sky-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    rose: 'bg-rose-50 text-rose-700 border-rose-100',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  };

  return (
    <article className="eco-card eco-card-interactive p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          {loading ? (
            <div className="eco-skeleton mt-2 h-8 w-20 rounded-lg" />
          ) : (
            <p className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-slate-900">
              {value}
            </p>
          )}
          {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
        </div>
        {Icon && (
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
              toneStyles[tone] || toneStyles.emerald
            }`}
          >
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>
    </article>
  );
}
