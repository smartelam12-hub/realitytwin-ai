import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CloudRain, Layers, Lock, Mail, Route, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { RainCanvasOverlay } from '../components/digital-twin/RainCanvasOverlay';

export const LoginPage: React.FC = () => {
  const { signIn, signUp, enterDemoMode, supabaseReady } = useAuth();
  const navigate = useNavigate();
  const logoSrc = `${import.meta.env.BASE_URL}logo.jpg`;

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
    <div className="relative grid min-h-screen overflow-hidden lg:grid-cols-12">
      {/* Ambient liquid light orbs */}
      <div className="liquid-ambient" aria-hidden="true">
        <div className="liquid-orb liquid-orb-1" />
        <div className="liquid-orb liquid-orb-2" />
        <div className="liquid-orb liquid-orb-3" />
      </div>

      {/* Left showcase panel */}
      <div className="relative z-10 flex flex-col justify-between overflow-hidden border-b border-sky-200/12 p-8 sm:p-12 lg:col-span-7 lg:border-b-0 lg:border-r">
        <RainCanvasOverlay rainfallMm={76} enabled={true} showWaterSheet={true} />

        {/* Subtle spatial grid overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(125,211,252,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(125,211,252,0.22) 1px, transparent 1px)',
            backgroundSize: '52px 52px',
          }}
        />

        {/* Brand mark row */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="liquid-logo-ring">
            <img
              src={logoSrc}
              alt="RealityTwin"
              className="h-12 w-12 rounded-full bg-[#030812] object-cover"
            />
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-tight text-white">
              Reality<span className="text-sky-300">Twin</span>
            </p>
            <p className="text-[11px] font-medium tracking-wider text-sky-200/70">
              Simulate Reality. Predict Tomorrow.
            </p>
          </div>
        </div>

        {/* Center hero emblem + headline */}
        <div className="relative z-10 my-10 max-w-xl lg:my-0">
          <div className="mb-6 hidden sm:inline-block">
            <div className="liquid-logo-ring p-[3px]">
              <img
                src={logoSrc}
                alt="RealityTwin Emblem"
                className="h-28 w-28 rounded-full bg-[#030812] object-cover shadow-2xl"
              />
            </div>
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-300">
            Spatial Flood Intelligence
          </p>
          <h1 className="font-display mt-2.5 text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl">
            Simulate rainfall and surface flooding before it reaches the street.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-sky-100/75 sm:text-base">
            Model rising water elevation across 3D city terrain, inspect stormwater drainage capacity, evaluate corridor closures, and plan safer evacuation routes inside one liquid-glass command workspace.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="glass-panel rounded-2xl p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-sky-200/75">
                <CloudRain className="h-3.5 w-3.5 text-sky-300" />
                Rainfall Engine
              </div>
              <p className="font-display mt-1 text-lg font-semibold text-white">0–200 mm</p>
              <p className="text-[11px] text-sky-200/50">Floating surface water</p>
            </div>
            <div className="glass-panel rounded-2xl p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-sky-200/75">
                <Layers className="h-3.5 w-3.5 text-sky-300" />
                3D Twin &amp; GIS
              </div>
              <p className="font-display mt-1 text-lg font-semibold text-white">5 Flood Zones</p>
              <p className="text-[11px] text-sky-200/50">Elevation &amp; drainage</p>
            </div>
            <div className="glass-panel rounded-2xl p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-sky-200/75">
                <Route className="h-3.5 w-3.5 text-sky-300" />
                Road Status
              </div>
              <p className="font-display mt-1 text-lg font-semibold text-white">Live Routing</p>
              <p className="text-[11px] text-sky-200/50">Flooded corridor alerts</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[11px] text-sky-200/45">
          RealityTwin Platform · Urban Flood &amp; Infrastructure Simulation
        </p>
      </div>

      {/* Right Liquid Glass Auth Panel */}
      <div className="relative z-10 flex flex-col justify-center p-6 sm:p-12 lg:col-span-5">
        <div className="glass-panel mx-auto w-full max-w-md rounded-3xl p-7 sm:p-9">
          <div className="mb-7">
            <h2 className="font-display text-2xl font-bold text-white">
              {mode === 'login' ? 'Sign in to workspace' : 'Create analyst account'}
            </h2>
            <p className="mt-1.5 text-xs text-sky-200/65">
              {supabaseReady
                ? 'Authenticate with your credentials or enter the live simulation workspace.'
                : 'Enter the live simulation workspace directly below.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-sky-100/85">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-sky-300/55" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full rounded-xl border border-sky-200/18 bg-[#050e1f]/65 py-2.5 pl-9 pr-3 text-sm text-white placeholder-sky-200/35 backdrop-blur transition focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-sky-100/85">Work Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-sky-300/55" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="analyst@realitytwin.io"
                  className="w-full rounded-xl border border-sky-200/18 bg-[#050e1f]/65 py-2.5 pl-9 pr-3 text-sm text-white placeholder-sky-200/35 backdrop-blur transition focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-sky-100/85">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-sky-300/55" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-sky-200/18 bg-[#050e1f]/65 py-2.5 pl-9 pr-3 text-sm text-white placeholder-sky-200/35 backdrop-blur transition focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-400/35 bg-red-500/12 px-3 py-2 text-xs text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="liquid-btn w-full rounded-xl py-2.5 text-sm disabled:opacity-60"
            >
              {busy ? 'Signing in...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-sky-200/40">
            <span className="h-px flex-1 bg-sky-200/15" />
            or
            <span className="h-px flex-1 bg-sky-200/15" />
          </div>

          <button
            type="button"
            onClick={handleDemo}
            className="liquid-btn-secondary w-full rounded-xl py-2.5 text-sm"
          >
            Enter Simulation Workspace
            <ArrowRight className="h-4 w-4 text-sky-300" />
          </button>

          <p className="mt-6 text-center text-xs text-sky-200/55">
            {mode === 'login' ? 'Need an account?' : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
              className="font-semibold text-sky-300 transition hover:text-white"
            >
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
