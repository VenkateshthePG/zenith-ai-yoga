import React from 'react';
import { 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Music, 
  Clock, 
  ShieldCheck, 
  Activity, 
  Flame, 
  HelpCircle,
  Eye,
  BarChart3,
  BookOpen
} from 'lucide-react';

export default function Header({
  activeTab,
  setActiveTab,
  isModelReady,
  fps,
  voiceEnabled,
  onToggleVoice,
  soundFxEnabled,
  onToggleSoundFx,
  sessionSeconds,
  caloriesBurned,
  onOpenSafety
}) {
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* Brand / Logo */}
        <div className="flex items-center space-x-3.5">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 p-0.5 shadow-lg shadow-emerald-950/60">
            <div className="w-full h-full bg-slate-950/80 backdrop-blur-sm rounded-[14px] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-400 animate-pulse-subtle" />
            </div>
            {isModelReady && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg sm:text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-emerald-300 bg-clip-text text-transparent">
                Zenith Yoga
              </span>
              <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                AI Vision
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">Real-Time Pose Analysis & Guidance</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center bg-slate-900/90 p-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setActiveTab('trainer')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'trainer'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-950/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            AI Trainer
          </button>
          <button
            onClick={() => setActiveTab('library')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'library'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-950/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Pose Library
          </button>
          <button
            onClick={() => setActiveTab('progress')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'progress'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-950/50'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Analytics & History
          </button>
        </nav>

        {/* Top Controls & Status Bar */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Active Session Timer */}
          <div className="hidden lg:flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-slate-300 font-mono">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>{formatTime(sessionSeconds)}</span>
            </div>
            <div className="h-3 w-[1px] bg-slate-700"></div>
            <div className="flex items-center gap-1.5 text-amber-300">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold">{caloriesBurned.toFixed(1)} kcal</span>
            </div>
          </div>

          {/* Privacy badge */}
          <div 
            title="All pose estimation executes locally in WebAssembly. Frames never leave your browser."
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-500/20 text-[11px] text-emerald-300 font-medium cursor-help"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>100% Local Video</span>
          </div>

          {/* FPS meter */}
          {fps > 0 && (
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 text-[11px] text-cyan-400 font-mono">
              <span>{fps}</span>
              <span className="text-slate-500 text-[9px]">FPS</span>
            </div>
          )}

          {/* Audio voice toggle */}
          <button
            onClick={onToggleVoice}
            title={voiceEnabled ? 'Mute AI voice coach' : 'Enable AI voice coach'}
            className={`p-2.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
              voiceEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 shadow-sm shadow-emerald-950/40'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Sound FX toggle */}
          <button
            onClick={onToggleSoundFx}
            title={soundFxEnabled ? 'Mute meditation chimes' : 'Enable meditation chimes'}
            className={`p-2.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
              soundFxEnabled
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-200'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          {/* Safety modal button */}
          <button
            onClick={onOpenSafety}
            title="Yoga safety principles & non-medical disclaimer"
            className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-400 hover:text-amber-300 hover:border-amber-500/40 transition-all cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile nav pills */}
      <div className="flex md:hidden items-center justify-around px-4 py-2 bg-slate-950/90 border-t border-slate-800/80">
        <button
          onClick={() => setActiveTab('trainer')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
            activeTab === 'trainer' ? 'bg-emerald-600 text-white' : 'text-slate-400'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Trainer
        </button>
        <button
          onClick={() => setActiveTab('library')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
            activeTab === 'library' ? 'bg-emerald-600 text-white' : 'text-slate-400'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Library
        </button>
        <button
          onClick={() => setActiveTab('progress')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
            activeTab === 'progress' ? 'bg-emerald-600 text-white' : 'text-slate-400'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Analytics
        </button>
      </div>
    </header>
  );
}
