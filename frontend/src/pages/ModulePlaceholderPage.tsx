import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';

interface Props {
  title: string;
  phase: string;
  description: string;
  plannedFeatures: string[];
}

export const ModulePlaceholderPage: React.FC<Props> = ({
  title,
  phase,
  description,
  plannedFeatures,
}) => (
  <div className="space-y-6">
    <div>
      <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
        {phase}
      </span>
      <h1 className="font-display mt-2 text-2xl font-bold text-white">{title}</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-400">{description}</p>
    </div>

    <div className="glass-panel rounded-xl p-6">
      <h2 className="font-display text-base font-semibold text-white">Planned Deliverables</h2>
      <ul className="mt-4 space-y-3">
        {plannedFeatures.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3.5 py-2.5 text-xs text-emerald-200/90">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>Database schema, API routing, and UI navigation shell are already prepared in Phase 1.</span>
      </div>
    </div>
  </div>
);
