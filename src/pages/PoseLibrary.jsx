import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { YOGA_POSES } from '../data/poses';
import { BookOpen, Search, Flame, Target, ArrowRight, ShieldAlert, Sparkles, Filter } from 'lucide-react';

export default function PoseLibrary({ onSelectPoseForPractice }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');

  const handleSelect = (poseId) => {
    if (onSelectPoseForPractice) {
      onSelectPoseForPractice(poseId);
    } else {
      navigate('/trainer');
    }
  };

  const filteredPoses = YOGA_POSES.filter((pose) => {
    const matchesSearch = pose.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pose.sanskritName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pose.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDifficulty = difficultyFilter === 'ALL' || pose.difficulty === difficultyFilter;
    return matchesSearch && matchesDifficulty;
  });

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl glass-panel border border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                Classical Asana Encyclopedia & Biomechanical Targets
              </h2>
              <p className="text-xs text-slate-400">
                Detailed physiological alignment guides and joint angle tolerances for the 7 core yoga asanas.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-3xl glass-panel border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by pose name, Sanskrit term, or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-400 cursor-pointer"
          >
            <option value="ALL">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
      </div>

      {/* Poses Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredPoses.map((pose) => (
          <div
            key={pose.id}
            className="p-6 rounded-3xl glass-panel border border-slate-800 space-y-4 hover:border-emerald-500/40 transition-all shadow-xl flex flex-col justify-between group"
          >
            <div className="space-y-3.5">
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                      {pose.name}
                    </h3>
                    <span className="text-xs font-serif italic text-emerald-400 font-medium">
                      ({pose.sanskritName})
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">{pose.category}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    {pose.difficulty}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-amber-300 font-mono">
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    <span>{pose.targetHoldTime}s</span>
                  </div>
                </div>
              </div>

              {/* Summary */}
              <p className="text-xs text-slate-300 leading-relaxed">
                {pose.summary}
              </p>

              {/* Step instructions */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Alignment Instructions:
                </span>
                <ol className="list-decimal list-inside text-xs text-slate-300 space-y-1 leading-relaxed">
                  {pose.instructions.slice(0, 3).map((step, idx) => (
                    <li key={idx} className="pl-1 text-slate-300">{step}</li>
                  ))}
                </ol>
              </div>

              {/* Biomechanical Target Angles */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Target Joint Angles & Checkpoints:
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {pose.criteria.map((c) => (
                    <div key={c.id} className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-400 truncate">{c.label}</span>
                      <span className="font-mono text-emerald-400 font-bold ml-1">
                        {c.idealAngle ? `${c.idealAngle}°` : 'Adaptive'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Precautions alert */}
              {pose.precautions && pose.precautions.length > 0 && (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <span><strong>Safety Precaution:</strong> {pose.precautions[0]}</span>
                </div>
              )}
            </div>

            {/* Launch CTA */}
            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => handleSelect(pose.id)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-105"
              >
                <span>Practice with AI Vision</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
