import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Box, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage: React.FC = () => {
  const { signIn, signUp, enterDemoMode, supabaseReady } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res =
      mode === 'login'
        ? await signIn(email, password)
        : await signUp(email, password, fullName);
    setBusy(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    navigate('/dashboard');
  };

  const handleDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 sm:p-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0b1220]/90 shadow-2xl backdrop-blur-xl lg:grid-cols-2">
        {/* Left brand panel */}
        <div className="relative flex flex-col justify-between bg-gradient-to-br from-slate-900 via-[#0b172a] to-[#081221] p-8 sm:p-10">
          <div>
            <div className="inline-flex items-center gap-2.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Box className="h-3.5 w-3.5" />
              M.Sc. Computer Science Major Project
            </div>
            <h1 className="font-display mt-6 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              RealityTwin AI
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Intelligent Real-World Digital Twin &amp; Predictive Urban Flood Simulation Platform.
              Explore 3D city zones, run rainfall stress tests, inspect AI risk scores, and plan safer routes.
            </p>
          </div>

          <div className="mt-10 space-y-3 border-t border-slate-800/80 pt-6 text-xs text-slate-400">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
              <span>Supabase Auth &amp; PostGIS-ready database schema</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Box className="h-4 w-4 text-blue-400" />
              <span>Interactive Three.js 3D city engine &amp; risk overlay</span>
            </div>
            <p className="pt-2 text-[11px] text-slate-500">
              Research prototype: initial simulations run on clearly labeled synthetic demo data.
            </p>
          </div>
        </div>

        {/* Right form panel */}
        <div className="flex flex-col justify-center p-8 sm:p-10">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-white">
                {mode === 'login' ? 'Sign in' : 'Create account'}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {supabaseReady
                  ? 'Connected to Supabase Auth'
                  : 'Supabase keys not set — Demo Mode available'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              {mode === 'login' ? 'Register' : 'Sign in instead'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Suresh K."
                    className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="researcher@realitytwin.ai"
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-950/70 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
            >
              {busy ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-slate-500">
            <span className="h-px flex-1 bg-slate-800" />
            or
            <span className="h-px flex-1 bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={handleDemo}
            className="w-full rounded-lg border border-cyan-500/40 bg-cyan-500/10 py-2.5 text-sm font-medium text-cyan-200 transition hover:bg-cyan-500/20"
          >
            Enter Live Demo Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};
