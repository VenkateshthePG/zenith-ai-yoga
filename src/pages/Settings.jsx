import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Volume2, ShieldCheck, Database, LogOut, Key, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function Settings() {
  const { user, logout, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      <div className="p-6 rounded-3xl glass-panel border border-slate-800 space-y-1">
        <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
          <User className="w-5 h-5 text-emerald-400" />
          Profile & Application Settings
        </h2>
        <p className="text-xs text-slate-400">
          Manage your account, biometric preferences, and Firebase Cloud synchronization.
        </p>
      </div>

      {/* Account Profile Card */}
      <div className="p-6 rounded-3xl glass-panel border border-slate-800 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-slate-950 font-bold text-lg">
              {user?.displayName ? user.displayName.charAt(0).toUpperCase() : user?.email ? user.email.charAt(0).toUpperCase() : 'Y'}
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">{user?.displayName || 'Zenith Yogi'}</h4>
              <p className="text-xs text-slate-400 font-mono">{user?.email}</p>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">UID: {user?.uid}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/30 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Firebase Cloud Connection Status Card */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              Cloud Database Status
            </span>

            {isFirebaseConfigured ? (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold flex items-center gap-1 text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Firebase Cloud Firestore Connected
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold flex items-center gap-1 text-[11px]">
                <AlertCircle className="w-3.5 h-3.5" />
                Firebase Config Missing in .env
              </span>
            )}
          </div>

          <p className="text-slate-400 leading-relaxed text-[11px]">
            {isFirebaseConfigured
              ? 'Your attempts, sessions, and diet plans automatically synchronize securely with your Firebase Cloud Firestore instance under your authenticated UID.'
              : 'Add your Firebase credentials to .env to connect with Cloud Firestore.'}
          </p>
        </div>
      </div>

      {/* Safety & Non-Medical Notice Card */}
      <div className="p-6 rounded-3xl glass-panel border border-slate-800 space-y-3">
        <h4 className="text-sm font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Camera Privacy & Non-Medical Assurance
        </h4>
        <p className="text-xs text-slate-300 leading-relaxed">
          1. <strong>Privacy:</strong> Video frames captured by your webcam are analyzed strictly within your browser via MediaPipe WebAssembly. No images or videos are ever uploaded, streamed, or recorded.
          <br />
          2. <strong>Heuristic Estimation:</strong> Posture accuracy percentages are computed via mathematical joint-angle comparison algorithms and do not constitute clinical or medical diagnostics. Always listen to your body and discontinue immediately if you experience pain.
        </p>
      </div>
    </div>
  );
}
