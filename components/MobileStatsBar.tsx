import React, { useRef, useEffect, useState } from 'react';
import { useGame } from '../context/GameContext';

export const MobileStatsBar: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { state } = useGame();
  const { role, stats } = state;
  const isCiv = role === 'CIVILIAN';

  // Delta tracking
  const prevStatsRef = useRef(stats);
  const [deltas, setDeltas] = useState<Record<string, number>>({});

  useEffect(() => {
    const prev = prevStatsRef.current;
    const newDeltas: Record<string, number> = {};
    const keys = ['stamina', 'paranoia', 'trippiness', 'suspicion'] as const;
    for (const key of keys) {
      const diff = (stats[key] ?? 0) - (prev[key] ?? 0);
      if (diff !== 0) newDeltas[key] = diff;
    }
    prevStatsRef.current = stats;
    if (Object.keys(newDeltas).length > 0) {
      setDeltas(newDeltas);
      const timer = setTimeout(() => setDeltas({}), 2500);
      return () => clearTimeout(timer);
    }
  }, [stats.stamina, stats.paranoia, stats.trippiness, stats.suspicion]);

  const isBadStat = (key: string) => /paranoia|trippiness|suspicion/.test(key);
  const deltaColor = (key: string, delta?: number) => {
    if (!delta) return '';
    return isBadStat(key)
      ? (delta > 0 ? 'text-red-400' : 'text-green-400')
      : (delta > 0 ? 'text-green-400' : 'text-red-400');
  };

  const MiniBar = ({ label, value, color, statKey }: { label: string; value: number; color: string; statKey: string }) => {
    const d = deltas[statKey];
    return (
      <div className="flex items-center gap-1.5 min-w-0">
        <span className={`text-[10px] font-bold uppercase opacity-70 ${isCiv ? 'font-midcentury' : 'font-terminal'}`}>{label}</span>
        <div className={`w-10 h-1.5 rounded-sm ${isCiv ? 'bg-stone-300' : 'bg-emerald-900/40'}`}>
          <div className={`h-full rounded-sm transition-all duration-500 ${color}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
        </div>
        <span className="text-[10px] tabular-nums w-5 text-right">{value}</span>
        {d !== undefined && d !== 0 && (
          <span className={`text-[9px] font-bold ${deltaColor(statKey, d)} animate-pulse`}>
            {d > 0 ? `+${d}` : d}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className={`
      px-3 py-1.5 flex items-center gap-3 border-b overflow-x-auto shrink-0
      ${isCiv ? 'bg-paper-bg border-stone-300 text-stone-800' : 'bg-black border-emerald-900 text-emerald-500'}
      ${className}
    `}>
      {isCiv ? (
        <>
          <MiniBar label="STA" value={stats.stamina} color="bg-stone-600" statKey="stamina" />
          <MiniBar label="PAR" value={stats.paranoia} color="bg-red-700" statKey="paranoia" />
          <MiniBar label="TRP" value={stats.trippiness} color="bg-purple-600" statKey="trippiness" />
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold uppercase opacity-70 font-midcentury">WIL</span>
            <span className="text-[10px] tabular-nums">{stats.willpower}</span>
          </div>
        </>
      ) : (
        <>
          <MiniBar label="SUS" value={stats.suspicion} color="bg-amber-600" statKey="suspicion" />
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold uppercase opacity-70 font-terminal">$</span>
            <span className="text-[10px] tabular-nums">{stats.budget.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-bold uppercase opacity-70 font-terminal">INT</span>
            <span className="text-[10px] tabular-nums">{stats.intelGathered}/40</span>
          </div>
          <MiniBar label="STA" value={stats.stamina} color="bg-emerald-600" statKey="stamina" />
        </>
      )}
    </div>
  );
};
