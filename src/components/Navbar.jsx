
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Menu,
  Clock3,
  Flame,
  HelpCircle,
  Music2,
  Volume2,
  VolumeX,
  LogOut,
  ChevronDown,
  Settings2,
  CheckCircle2,
  LoaderCircle,
  Activity
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';

export default function Navbar({
  onToggleMobileSidebar,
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
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const formatTime = (seconds = 0) => {
    const safeSeconds = Math.max(
      0,
      Math.floor(Number(seconds) || 0)
    );

    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;

    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
      setProfileOpen(false);
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);
      window.alert('Could not sign out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };

  const displayName =
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Yoga Member';

  const initial = displayName.charAt(0).toUpperCase();

  const formattedCalories =
    Number(caloriesBurned || 0).toFixed(1);

  return (
    <header
      className="
        sticky top-0 z-30
        h-[68px] w-full
        border-b border-[#E3E8EF]
        bg-white/95 backdrop-blur-md
      "
    >
      <div
        className="
          flex h-full items-center
          justify-between gap-3
          px-4 sm:px-6 lg:px-8
        "
      >
        {/* LEFT SIDE */}
        <div className="flex min-w-0 items-center gap-3">

          {/* Mobile menu */}
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            aria-label="Open navigation menu"
            className="
              inline-flex h-9 w-9
              items-center justify-center
              rounded-lg
              text-[#64748B]
              transition-colors
              hover:bg-[#F1F4F8]
              hover:text-[#243B60]
              lg:hidden
            "
          >
            <Menu size={20} />
          </button>

          {/* Vision status */}
          <div
            className={`
              flex items-center gap-2
              rounded-md px-2.5 py-1.5
              text-xs font-semibold
              ${
                isModelReady
                  ? 'bg-[#EAF6F1] text-[#28866D]'
                  : 'bg-[#FFF4E7] text-[#B77930]'
              }
            `}
          >
            {isModelReady ? (
              <CheckCircle2 size={14} />
            ) : (
              <LoaderCircle
                size={14}
                className="animate-spin"
              />
            )}

            <span className="hidden min-[380px]:inline">
              {isModelReady
                ? 'Vision ready'
                : 'Loading vision'}
            </span>
          </div>

          {/* FPS indicator */}
          {Number(fps) > 0 && (
            <div
              className="
                hidden items-center gap-1.5
                rounded-md border border-[#E3E8EF]
                px-2.5 py-1.5
                text-xs font-medium
                text-[#758296]
                md:flex
              "
            >
              <Activity size={13} />
              <span>{Math.round(fps)} FPS</span>
            </div>
          )}
        </div>

        {/* RIGHT SIDE */}
        <div className="flex items-center gap-1 sm:gap-2">

          {/* Session metrics */}
          <div
            className="
              mr-2 hidden items-center
              gap-4 border-r border-[#E3E8EF]
              pr-4 xl:flex
            "
          >
            <div className="flex items-center gap-2">
              <Clock3
                size={15}
                className="text-[#758296]"
              />

              <span
                className="
                  text-sm font-semibold
                  tabular-nums text-[#243247]
                "
              >
                {formatTime(sessionSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Flame
                size={15}
                className="text-[#758296]"
              />

              <span
                className="
                  text-sm font-semibold
                  text-[#243247]
                "
              >
                {formattedCalories} kcal
              </span>
            </div>
          </div>

          {/* Voice toggle */}
          <button
            type="button"
            onClick={onToggleVoice}
            title={
              voiceEnabled
                ? 'Disable voice coaching'
                : 'Enable voice coaching'
            }
            aria-label={
              voiceEnabled
                ? 'Disable voice coaching'
                : 'Enable voice coaching'
            }
            aria-pressed={voiceEnabled}
            className={`
              flex h-9 w-9 items-center
              justify-center rounded-lg
              transition-colors
              ${
                voiceEnabled
                  ? 'bg-[#EDF2F8] text-[#243B60]'
                  : 'text-[#9AA5B5] hover:bg-[#F1F4F8]'
              }
            `}
          >
            {voiceEnabled ? (
              <Volume2 size={18} />
            ) : (
              <VolumeX size={18} />
            )}
          </button>

          {/* Sound effects */}
          <button
            type="button"
            onClick={onToggleSoundFx}
            title={
              soundFxEnabled
                ? 'Mute meditation sounds'
                : 'Enable meditation sounds'
            }
            aria-label="Toggle meditation sounds"
            aria-pressed={soundFxEnabled}
            className={`
              flex h-9 w-9 items-center
              justify-center rounded-lg
              transition-colors
              ${
                soundFxEnabled
                  ? 'bg-[#EDF2F8] text-[#243B60]'
                  : 'text-[#9AA5B5] hover:bg-[#F1F4F8]'
              }
            `}
          >
            <Music2 size={18} />
          </button>

          {/* Safety */}
          <button
            type="button"
            onClick={onOpenSafety}
            title="Safety guidelines"
            aria-label="Open safety guidelines"
            className="
              flex h-9 w-9 items-center
              justify-center rounded-lg
              text-[#758296]
              transition-colors
              hover:bg-[#F1F4F8]
              hover:text-[#243B60]
            "
          >
            <HelpCircle size={18} />
          </button>

          {/* Separator */}
          <div
            className="
              mx-1 hidden h-6 w-px
              bg-[#E3E8EF] sm:block
            "
          />

          {/* Profile dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen(prev => !prev)}
              aria-expanded={profileOpen}
              aria-label="Account menu"
              className="
                flex items-center gap-2
                rounded-lg p-1
                transition-colors
                hover:bg-[#F5F7FA]
              "
            >
              <div
                className="
                  flex h-9 w-9 shrink-0
                  items-center justify-center
                  rounded-lg bg-[#243B60]
                  text-sm font-bold text-white
                "
              >
                {initial}
              </div>

              <div className="hidden text-left lg:block">
                <p
                  className="
                    max-w-[115px] truncate
                    text-xs font-bold
                    text-[#243247]
                  "
                >
                  {displayName}
                </p>

                <p className="text-[11px] text-[#758296]">
                  My account
                </p>
              </div>

              <ChevronDown
                size={14}
                className="
                  hidden text-[#9AA5B5]
                  lg:block
                "
              />
            </button>

            {/* Dropdown */}
            {profileOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close account menu"
                  onClick={() => setProfileOpen(false)}
                  className="fixed inset-0 z-40 cursor-default"
                />

                <div
                  className="
                    absolute right-0 top-12 z-50
                    w-60 overflow-hidden
                    rounded-xl border border-[#E3E8EF]
                    bg-white p-2
                    shadow-[0_12px_32px_rgba(25,42,68,0.12)]
                  "
                >
                  <div className="px-3 py-3">
                    <p
                      className="
                        truncate text-sm font-bold
                        text-[#243247]
                      "
                    >
                      {displayName}
                    </p>

                    <p
                      className="
                        mt-1 truncate text-xs
                        text-[#758296]
                      "
                    >
                      {user?.email || 'Zenith member'}
                    </p>
                  </div>

                  <div className="my-1 h-px bg-[#E3E8EF]" />

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="
                      flex w-full items-center
                      gap-3 rounded-lg
                      px-3 py-2.5 text-left
                      text-sm text-[#52647D]
                      hover:bg-[#F5F7FA]
                    "
                  >
                    <Settings2 size={16} />
                    Settings & profile
                  </button>

                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={handleLogout}
                    className="
                      flex w-full items-center
                      gap-3 rounded-lg
                      px-3 py-2.5 text-left
                      text-sm text-[#C44F55]
                      hover:bg-[#FFF0F0]
                    "
                  >
                    <LogOut size={16} />
                    {loggingOut
                      ? 'Signing out...'
                      : 'Sign out'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
