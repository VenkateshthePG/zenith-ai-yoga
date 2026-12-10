import React, { useState } from 'react';
import { Volume2, VolumeX, Volume1, Sliders, Check, Sparkles } from 'lucide-react';
import { speechCoach } from '../utils/speechSynthesizer';

export default function VoiceControls({ 
  voiceEnabled, 
  onToggleVoice, 
  latestFeedback 
}) {
  const [showSettings, setShowSettings] = useState(false);
  const [rate, setRate] = useState(1.0);
  const [volume, setVolume] = useState(0.85);

  const handleRateChange = (newRate) => {
    setRate(newRate);
    speechCoach.rate = newRate;
  };

  const handleVolumeChange = (newVol) => {
    setVolume(newVol);
    // Web Speech API utterance uses volume
  };

  const testVoice = () => {
    speechCoach.speak("Hello! I am your AI yoga coach. Let's practice with calm focus.", { priority: true });
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleVoice}
          title={voiceEnabled ? 'Mute AI voice coach' : 'Enable AI voice coach'}
          className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-all cursor-pointer ${
            voiceEnabled
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm shadow-emerald-950/40'
              : 'bg-slate-900/80 text-slate-400 border-slate-700 hover:text-slate-200'
          }`}
        >
          {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{voiceEnabled ? 'Voice Coach On' : 'Voice Muted'}</span>
        </button>

        <button
          onClick={() => setShowSettings(!showSettings)}
          title="Voice speech settings"
          className="p-2 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Voice Settings Popover */}
      {showSettings && (
        <div className="absolute top-12 left-0 z-40 w-64 p-4 rounded-2xl glass-panel-elevated border border-slate-700 shadow-2xl space-y-3 bg-slate-900/95 animate-fadeIn">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Volume1 className="w-3.5 h-3.5 text-emerald-400" />
              Voice Settings
            </span>
            <button
              onClick={() => setShowSettings(false)}
              className="text-slate-500 hover:text-slate-200 text-xs"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>Speech Rate</span>
              <span className="font-mono text-emerald-400">{rate}x</span>
            </div>
            <input
              type="range"
              min="0.8"
              max="1.3"
              step="0.05"
              value={rate}
              onChange={(e) => handleRateChange(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <div className="pt-2">
            <button
              onClick={testVoice}
              className="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-emerald-400" />
              Test Voice Audio
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
