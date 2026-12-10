import React from 'react';
import { 
  BarChart3, 
  Calendar, 
  Award, 
  Flame, 
  Clock, 
  ChevronRight, 
  Sparkles, 
  Trash2,
  TrendingUp 
} from 'lucide-react';

export default function ProgressCharts({ history, stats, onClearHistory }) {
  // Weekly days data for bar chart
  const weeklyDays = [
    { day: 'Mon', minutes: 15, kcal: 45 },
    { day: 'Tue', minutes: 25, kcal: 78 },
    { day: 'Wed', minutes: 20, kcal: 62 },
    { day: 'Thu', minutes: 30, kcal: 95 },
    { day: 'Fri', minutes: 10, kcal: 32 },
    { day: 'Sat', minutes: 35, kcal: 110 },
    { day: 'Sun', minutes: 25, kcal: 80 },
  ];

  const maxMinutes = Math.max(...weeklyDays.map(d => d.minutes), 40);

  // Pose accuracy benchmarks
  const poseBenchmarks = [
    { name: 'Mountain Pose', score: 94, category: 'Standing' },
    { name: 'Warrior II', score: 88, category: 'Strength' },
    { name: 'Chair Pose', score: 85, category: 'Core' },
    { name: 'Tree Pose', score: 82, category: 'Balance' },
    { name: 'Goddess Pose', score: 89, category: 'Hips' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Cumulative Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-3xl glass-panel border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Total Practice Time</span>
          </div>
          <div className="text-2xl font-black font-mono text-white">
            {stats.totalMinutes} <span className="text-xs font-sans text-slate-400 font-normal">mins</span>
          </div>
          <p className="text-[10px] text-cyan-400">Across {stats.totalSessions} mindful sessions</p>
        </div>

        <div className="p-4 rounded-3xl glass-panel border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>Calories Burned</span>
          </div>
          <div className="text-2xl font-black font-mono text-amber-300">
            {stats.caloriesBurnedTotal} <span className="text-xs font-sans text-slate-400 font-normal">kcal</span>
          </div>
          <p className="text-[10px] text-amber-400/90">Metabolic burn rate tracked</p>
        </div>

        <div className="p-4 rounded-3xl glass-panel border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <Award className="w-4 h-4 text-emerald-400" />
            <span>Asanas Mastered</span>
          </div>
          <div className="text-2xl font-black font-mono text-emerald-300">
            {stats.posesMastered} <span className="text-xs font-sans text-slate-400 font-normal">/ 5</span>
          </div>
          <p className="text-[10px] text-emerald-400/90">Full hold completions</p>
        </div>

        <div className="p-4 rounded-3xl glass-panel border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <TrendingUp className="w-4 h-4 text-purple-400" />
            <span>Avg Posture Form</span>
          </div>
          <div className="text-2xl font-black font-mono text-purple-300">
            {stats.averageAccuracy}%
          </div>
          <p className="text-[10px] text-purple-400/90">Heuristic similarity index</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Weekly Minutes Activity Bar Chart */}
        <div className="p-6 rounded-3xl glass-panel border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                Weekly Practice Activity
              </h4>
              <p className="text-xs text-slate-400">Minutes practiced per day this week</p>
            </div>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/20">
              160 mins total
            </span>
          </div>

          {/* SVG Custom Responsive Bar Chart */}
          <div className="h-48 flex items-end justify-between gap-3 pt-6 pb-2 px-2 border-b border-slate-800">
            {weeklyDays.map((item) => {
              const heightPct = Math.round((item.minutes / maxMinutes) * 100);
              return (
                <div key={item.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] font-mono text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.minutes}m
                  </span>
                  <div className="w-full bg-slate-800/80 rounded-xl overflow-hidden flex items-end h-32 relative">
                    <div
                      className="w-full bg-gradient-to-t from-emerald-600 via-teal-500 to-cyan-400 rounded-xl transition-all duration-500 group-hover:brightness-125"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-400 group-hover:text-emerald-400 transition-colors">
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pose Accuracy Breakdown */}
        <div className="p-6 rounded-3xl glass-panel border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                Postural Alignment Scores
              </h4>
              <p className="text-xs text-slate-400">Average alignment accuracy across key poses</p>
            </div>
          </div>

          <div className="space-y-3.5 pt-2">
            {poseBenchmarks.map((pose) => (
              <div key={pose.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-200">{pose.name}</span>
                    <span className="text-[10px] text-slate-500 uppercase">{pose.category}</span>
                  </div>
                  <span className="font-mono font-bold text-cyan-400">{pose.score}%</span>
                </div>
                <div className="w-full h-2 bg-slate-800/80 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 rounded-full transition-all duration-500"
                    style={{ width: `${pose.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Workout Session History Table */}
      <div className="p-6 rounded-3xl glass-panel border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-400" />
              Practice Session History
            </h4>
            <p className="text-xs text-slate-400">Recently logged yoga sessions</p>
          </div>

          {history.length > 0 && (
            <button
              onClick={onClearHistory}
              className="text-xs text-slate-500 hover:text-rose-400 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Log
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {history.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-400 bg-slate-900/40 rounded-2xl border border-dashed border-slate-800">
              No sessions recorded yet. Complete a pose practice to automatically log your session!
            </p>
          ) : (
            history.map((sess) => {
              const formattedDate = new Date(sess.date).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });

              return (
                <div
                  key={sess.id}
                  className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-semibold text-slate-200 block">{formattedDate}</span>
                      <span className="text-[11px] text-slate-400">
                        {sess.posesCompleted?.length || 1} poses practiced ({sess.posesCompleted?.join(', ') || 'Yoga Flow'})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-slate-300 font-mono">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block uppercase font-sans">Duration</span>
                      <span>{Math.round((sess.durationSeconds || 60) / 60)}m</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block uppercase font-sans">Accuracy</span>
                      <span className="text-emerald-400 font-bold">{sess.averageScore || 88}%</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 block uppercase font-sans">Burn</span>
                      <span className="text-amber-400">{sess.caloriesBurned || 20} kcal</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
