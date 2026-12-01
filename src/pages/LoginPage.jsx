import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Leaf, AlertCircle } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import SetupNotice from '../components/common/SetupNotice';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getDashboardPathForRole } from '../utils/formatters';

export default function LoginPage() {
  const { signIn, isConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { profile } = await signIn({ email: email.trim(), password });
      showToast('Welcome back to EcoTrack!', 'success');
      navigate(getDashboardPathForRole(profile?.role));
    } catch (err) {
      setError(err.message || 'Unable to sign in. Check your email and password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-12 sm:px-6">
        {!isConfigured && (
          <div className="mb-6">
            <SetupNotice />
          </div>
        )}

        <section className="eco-card p-7">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">Sign In</h1>
              <p className="text-xs text-slate-500">Access your Student, Staff, or Admin workspace</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-slate-800">
                Campus Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-slate-800">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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
              disabled={submitting || !isConfigured}
              className="eco-btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-sm font-bold"
            >
              <LogIn className="h-4 w-4" />
              <span>{submitting ? 'Signing In...' : 'Sign In to EcoTrack'}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to campus EcoTrack?{' '}
            <Link to="/register" className="font-semibold text-emerald-700 hover:underline">
              Create an account
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
