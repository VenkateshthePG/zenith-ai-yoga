import React from 'react';
import { AlertTriangle, ShieldCheck, HeartPulse, X, CheckCircle, Info } from 'lucide-react';

export default function SafetyModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl glass-panel-elevated border border-emerald-500/30 text-slate-100 shadow-2xl">
        {/* Header with gradient */}
        <div className="p-6 bg-gradient-to-r from-emerald-950/80 via-slate-900 to-cyan-950/80 border-b border-slate-700/60 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Yoga Practice Safety & Posture Guidance
              </h2>
              <p className="text-xs text-slate-400">Important guidance for mindful and injury-free practice</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Medical disclaimer alert */}
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-3.5">
            <AlertTriangle className="w-6 h-6 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm space-y-1">
              <span className="font-semibold text-amber-300 block">Heuristic Estimation Notice (Non-Medical)</span>
              <p className="text-slate-300 leading-relaxed text-xs">
                This application uses real-time computer vision heuristics to estimate joint angles and posture similarity.
                It is designed exclusively for fitness and educational posture feedback. It does <strong className="text-white">not</strong> provide medical diagnoses, physical therapy prescriptions, or medical-grade biomechanical assessments.
              </p>
            </div>
          </div>

          {/* Golden rules of practice */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <HeartPulse className="w-4 h-4" /> The 4 Core Principles of Safe Asana
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
                <span className="font-semibold text-rose-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                  1. Stop When Experiencing Pain
                </span>
                <p className="text-slate-300 leading-relaxed">
                  Yoga should never produce sharp, electric, or joint pain. If you experience discomfort in your knees, lower back, or neck, ease out of the posture gently.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
                <span className="font-semibold text-cyan-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                  2. Never Lock Joints
                </span>
                <p className="text-slate-300 leading-relaxed">
                  Maintain a subtle micro-bend in your knees and elbows to engage stabilizing musculature and protect connective ligaments from hyperextension.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
                <span className="font-semibold text-emerald-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  3. Synchronize With Smooth Breath
                </span>
                <p className="text-slate-300 leading-relaxed">
                  Breathe deeply through your nose. If your breath becomes shallow, ragged, or held, ease off the depth of the posture until calm breathing resumes.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1.5">
                <span className="font-semibold text-amber-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  4. Optimal Camera Placement
                </span>
                <p className="text-slate-300 leading-relaxed">
                  Position your camera 6–9 feet away at mid-torso height. Ensure your full head, hands, and feet are visible within the frame for accurate joint detection.
                </p>
              </div>
            </div>
          </div>

          {/* Privacy badge confirmation */}
          <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/20 text-xs text-slate-300 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <div>
              <span className="font-semibold text-emerald-300">Privacy & Local Processing:</span> Your webcam video is processed purely inside your browser memory using local WebAssembly. Video frames are never recorded, transmitted, or uploaded to any server.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-900/90 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl font-medium text-sm bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-900/40 transition-all cursor-pointer"
          >
            I Understand & Agree
          </button>
        </div>
      </div>
    </div>
  );
}
