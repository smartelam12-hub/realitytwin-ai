import React from 'react';
import type { RiskCategory } from '../../types';

const STYLES: Record<RiskCategory, { wrap: string; dot: string }> = {
  Critical: {
    wrap: 'bg-red-500/10 text-red-300 border-red-500/30',
    dot: 'bg-red-400',
  },
  High: {
    wrap: 'bg-orange-500/10 text-orange-300 border-orange-500/30',
    dot: 'bg-orange-400',
  },
  Moderate: {
    wrap: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
  },
  Low: {
    wrap: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
  },
};

export const RiskBadge: React.FC<{ category: RiskCategory; score?: number }> = ({
  category,
  score,
}) => {
  const s = STYLES[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${s.wrap}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      <span>{category}</span>
      {score !== undefined && (
        <span className="tabular-nums font-mono opacity-85">{score.toFixed(0)}</span>
      )}
    </span>
  );
};
