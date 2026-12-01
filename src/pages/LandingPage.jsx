import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  Sparkles,
  ShieldCheck,
  Wrench,
  GraduationCap,
  ArrowRight,
  CheckCircle2,
  MapPin,
  BarChart3,
  Leaf,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import SetupNotice from '../components/common/SetupNotice';
import { useAuth } from '../context/AuthContext';
import { fetchPublicCampusStats } from '../services/reportsService';
import { getDashboardPathForRole } from '../utils/formatters';

export default function LandingPage() {
  const { user, profile, isConfigured } = useAuth();
  const [liveStats, setLiveStats] = useState(null);

  useEffect(() => {
    if (!isConfigured) return;
    fetchPublicCampusStats().then((data) => {
      if (data) setLiveStats(data);
    });
  }, [isConfigured]);

  const dashboardPath = getDashboardPathForRole(profile?.role);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main>
        {/* Hero Section */}
        <section className="eco-hero-mesh relative overflow-hidden text-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-950/50 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 backdrop-blur">
                  <span className="eco-live-dot h-2 w-2 rounded-full bg-emerald-400" />
                  <span>Innovation Carnival 2027 · Smart Campus Sustainability</span>
                </div>

                <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                  Turn Campus Waste Photos into{' '}
                  <span className="text-emerald-300">Instant Cleanup Action</span>
                </h1>

                <p className="max-w-2xl text-base leading-relaxed text-emerald-50/90 sm:text-lg">
                  EcoTrack connects Students, Cleaning Staff, and Campus Administrators on one
                  real-time platform. Snap a waste photo, let AI classify material &amp; severity,
                  dispatch staff, and verify cleanups with proof photography.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  {user && profile ? (
                    <Link
                      to={dashboardPath}
                      className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-emerald-900 shadow-lg transition hover:bg-emerald-50"
                    >
                      <span>Open {profile.role.toUpperCase()} Dashboard</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/register"
                        className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-emerald-900 shadow-lg transition hover:bg-emerald-50"
                      >
                        <span>Launch EcoTrack</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        to="/login"
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/40 bg-emerald-900/40 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-emerald-900/70"
                      >
                        <span>Sign In</span>
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Live Campus Pulse Card (strictly real DB aggregate or setup state) */}
              <div className="lg:col-span-5">
                <article className="rounded-2xl border border-emerald-400/25 bg-slate-950/55 p-6 backdrop-blur-md shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-emerald-400" />
                      <h2 className="font-display text-base font-bold text-white">
                        Live Campus Database Pulse
                      </h2>
                    </div>
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                      {isConfigured ? 'SUPABASE CONNECTED' : 'AWAITING KEYS'}
                    </span>
                  </div>

                  {liveStats ? (
                    <div className="mt-5 grid grid-cols-2 gap-3.5">
                      <div className="rounded-xl bg-white/5 p-4 border border-white/10">
                        <p className="text-xs text-emerald-200/80">Total Reports</p>
                        <p className="mt-1 font-display text-3xl font-extrabold text-white">
                          {liveStats.total_reports}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/5 p-4 border border-white/10">
                        <p className="text-xs text-emerald-200/80">Verified Cleanups</p>
                        <p className="mt-1 font-display text-3xl font-extrabold text-emerald-300">
                          {liveStats.resolved_reports}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/5 p-4 border border-white/10">
                        <p className="text-xs text-emerald-200/80">Monitored Zones</p>
                        <p className="mt-1 font-display text-3xl font-extrabold text-white">
                          {liveStats.active_zones}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/5 p-4 border border-white/10">
                        <p className="text-xs text-emerald-200/80">Eco Points Earned</p>
                        <p className="mt-1 font-display text-3xl font-extrabold text-amber-300">
                          {liveStats.total_eco_points}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-emerald-100">
                      {isConfigured
                        ? 'Fetching live metrics from Supabase PostgreSQL...'
                        : 'Configure VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY to stream real-time campus waste statistics here.'}
                    </div>
                  )}
                </article>
              </div>
            </div>
          </div>
        </section>

        {!isConfigured && (
          <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
            <SetupNotice />
          </section>
        )}

        {/* 3-Role Workflow Section */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-display text-3xl font-extrabold text-slate-900">
              One Connected Campus Loop
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Built with role-based access control (Supabase RLS), photo storage, and live updates
              from report to verified resolution.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <article className="eco-card eco-card-interactive p-6">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <GraduationCap className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-slate-900">1. Students</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Capture litter or overflowing bins from any campus building. AI inspects the photo
                to suggest category, bin type, and severity—and students earn Eco Points when
                resolved.
              </p>
              <ul className="mt-4 space-y-2 text-xs font-medium text-slate-700">
                <li className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-emerald-600" />
                  <span>Direct photo upload to Supabase Storage</span>
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  <span>Instant AI waste classification</span>
                </li>
              </ul>
            </article>

            <article className="eco-card eco-card-interactive p-6">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <Wrench className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
                2. Cleaning Staff
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Receive prioritized cleanup assignments sorted by severity, view exact zone hints
                and AI PPE/handling tips, and upload an after-cleanup photo as verified proof.
              </p>
              <ul className="mt-4 space-y-2 text-xs font-medium text-slate-700">
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-sky-600" />
                  <span>Zone-tagged priority task queue</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-sky-600" />
                  <span>Before &amp; after photo verification</span>
                </li>
              </ul>
            </article>

            <article className="eco-card eco-card-interactive p-6">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
                3. Administrators
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Monitor live campus hotspot charts, assign staff to incidents, manage campus zones
                and user roles, and export real-time sustainability reports to CSV.
              </p>
              <ul className="mt-4 space-y-2 text-xs font-medium text-slate-700">
                <li className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-indigo-600" />
                  <span>Interactive Recharts analytics</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-indigo-600" />
                  <span>PostgreSQL RLS &amp; audit trail logs</span>
                </li>
              </ul>
            </article>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <Leaf className="h-4 w-4 text-emerald-600" />
            <span>EcoTrack · Smart Campus Waste Management System</span>
          </div>
          <p>React + Vite + Tailwind + Recharts + Supabase</p>
        </div>
      </footer>
    </div>
  );
}
