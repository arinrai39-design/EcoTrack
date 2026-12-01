import { Database, KeyRound, Terminal } from 'lucide-react';

export default function SetupNotice() {
  return (
    <section className="eco-card border-amber-200 bg-amber-50/70 p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <Database className="h-5 w-5" />
        </div>
        <div className="space-y-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Connect Your Supabase Backend to Go Live
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              EcoTrack uses real Supabase PostgreSQL, Auth, Storage, and Row Level Security—zero
              hardcoded fake statistics. Add your project keys to activate live reporting and
              dashboards.
            </p>
          </div>

          <ol className="space-y-2 text-sm text-slate-700">
            <li className="flex items-start gap-2">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Create a free project on <strong>Supabase</strong> and copy your{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                  Project URL
                </code>{' '}
                and{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">anon key</code>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Run{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                  supabase/schema.sql
                </code>{' '}
                inside the Supabase SQL Editor to create tables, triggers, RLS policies, and the{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                  waste-images
                </code>{' '}
                storage bucket.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Copy{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                  .env.example
                </code>{' '}
                to{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">.env</code> with{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                  VITE_SUPABASE_URL
                </code>{' '}
                and{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
                  VITE_SUPABASE_ANON_KEY
                </code>
                , then restart Vite.
              </span>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
