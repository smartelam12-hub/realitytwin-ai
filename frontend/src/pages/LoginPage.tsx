import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CloudRain, Layers, Lock, Mail, Route, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { RainCanvasOverlay } from '../components/digital-twin/RainCanvasOverlay';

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
    <div className="grid min-h-screen bg-[#090d14] lg:grid-cols-12">
      {/* Left showcase panel */}
      <div className="relative flex flex-col justify-between overflow-hidden border-b border-slate-800/80 bg-[#0b1220] p-8 sm:p-12 lg:col-span-7 lg:border-b-0 lg:border-r">
        {/* Subtle live rain canvas for realistic atmospheric depth */}
        <RainCanvasOverlay rainfallMm={72} enabled={true} />

        {/* Subtle topographic grid backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.18) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d14] via-[#0b1220]/70 to-transparent"
        />

        {/* Brand mark */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500 text-slate-950">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L3 7l9 5 9-5-9-5z" />
              <path d="M3 12l9 5 9-5" />
              <path d="M3 17l9 5 9-5" />
            </svg>
          </div>
          <div>
            <p className="font-display text-base font-bold text-white">RealityTwin</p>
            <p className="text-[10px] font-medium uppercase tracking-widest text-slate-400">
              Urban Hydrology &amp; Flood Twin
            </p>
          </div>
        </div>

        {/* Hero statement */}
        <div className="relative z-10 my-12 max-w-xl lg:my-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Spatial Flood Intelligence
          </p>
          <h1 className="font-display mt-3 text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl">
            Simulate rainfall and surface flooding before it reaches the street.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
            Model rising water elevation across 3D city terrain, inspect stormwater drainage capacity, evaluate corridor closures, and generate evacuation routes in one unified command workspace.
          </p>

          <div className="mt-8 grid gap-4 border-t border-slate-800/90 pt-7 sm:grid-cols-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <CloudRain className="h-3.5 w-3.5 text-sky-400" />
                Rainfall Engine
              </div>
              <p className="font-display mt-1 text-lg font-semibold text-white">0–200 mm</p>
              <p className="text-[11px] text-slate-500">Dynamic surface water</p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Layers className="h-3.5 w-3.5 text-sky-400" />
                3D Twin &amp; GIS
              </div>
              <p className="font-display mt-1 text-lg font-semibold text-white">5 Flood Zones</p>
              <p className="text-[11px] text-slate-500">Elevation &amp; drainage mesh</p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Route className="h-3.5 w-3.5 text-sky-400" />
                Road Status
              </div>
              <p className="font-display mt-1 text-lg font-semibold text-white">Live Routing</p>
              <p className="text-[11px] text-slate-500">Flooded corridor alerts</p>
            </div>
          </div>
        </div>

        {/* Bottom footnote */}
        <p className="relative z-10 text-[11px] text-slate-500">
          RealityTwin Platform · Urban Flood &amp; Infrastructure Simulation
        </p>
      </div>

      {/* Right auth panel */}
      <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-5">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-7">
            <h2 className="font-display text-2xl font-bold text-white">
              {mode === 'login' ? 'Sign in to workspace' : 'Create analyst account'}
            </h2>
            <p className="mt-1.5 text-xs text-slate-400">
              {supabaseReady
                ? 'Authenticate with your organization credentials or launch the sandbox workspace.'
                : 'Launch the live simulation workspace directly below.'}
            </p>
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
                    placeholder="Alex Morgan"
                    className="w-full rounded-lg border border-slate-700/80 bg-[#0d131f] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 transition focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Work Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="analyst@realitytwin.io"
                  className="w-full rounded-lg border border-slate-700/80 bg-[#0d131f] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 transition focus:border-sky-500 focus:outline-none"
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
                  className="w-full rounded-lg border border-slate-700/80 bg-[#0d131f] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 transition focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
            >
              {busy ? 'Signing in...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-slate-600">
            <span className="h-px flex-1 bg-slate-800" />
            or
            <span className="h-px flex-1 bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={handleDemo}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0d131f] py-2.5 text-sm font-medium text-slate-100 transition hover:border-sky-500/50 hover:bg-[#111827]"
          >
            Enter Simulation Workspace
            <ArrowRight className="h-4 w-4 text-sky-400" />
          </button>

          <p className="mt-6 text-center text-xs text-slate-500">
            {mode === 'login' ? 'Need an account?' : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
              className="font-medium text-sky-400 hover:text-sky-300"
            >
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
