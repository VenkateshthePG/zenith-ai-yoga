import React from 'react';
import { Clock, Flame, Award, Zap, TrendingUp, Save } from 'lucide-react';

export default function SessionStats({
  sessionSeconds,
  caloriesBurned,
  completedPoses,
  bestScore,
  onSaveSession
}) {
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins}m ${remaining}s`;
  };

  return (
    <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <TrendingUp className="w-4 h-4" />
          </div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">
            Current Practice Session
          </h4>
        </div>

        <button
          onClick={onSaveSession}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          Log Session
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Duration */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>Time Active</span>
          </div>
          <div className="text-lg font-bold font-mono text-white">
            {formatTime(sessionSeconds)}
          </div>
        </div>

        {/* Calories */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>Energy Burn</span>
          </div>
          <div className="text-lg font-bold font-mono text-amber-300">
            {caloriesBurned.toFixed(1)} <span className="text-xs text-slate-400">kcal</span>
          </div>
        </div>

        {/* Completed Poses */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
            <Award className="w-3.5 h-3.5 text-emerald-400" />
            <span>Completed</span>
          </div>
          <div className="text-lg font-bold font-mono text-emerald-300">
            {completedPoses.length} <span className="text-xs text-slate-400">poses</span>
          </div>
        </div>

        {/* Peak Form */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-1">
          <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
            <Zap className="w-3.5 h-3.5 text-purple-400" />
            <span>Peak Form</span>
          </div>
          <div className="text-lg font-bold font-mono text-purple-300">
            {bestScore > 0 ? `${bestScore}%` : '--'}
          </div>
        </div>
      </div>
    </div>
  );
}
