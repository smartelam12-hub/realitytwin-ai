import React from 'react';
import type { RiskCategory } from '../../types';

const STYLES: Record<RiskCategory, string> = {
  Critical: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  High: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
  Moderate: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  Low: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
};

export const RiskBadge: React.FC<{ category: RiskCategory; score?: number }> = ({
  category,
  score,
}) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[category]}`}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-current" />
    {category}
    {score !== undefined && <span className="font-mono opacity-80">{score.toFixed(0)}</span>}
  </span>
);
