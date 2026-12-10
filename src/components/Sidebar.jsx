
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import {
  LayoutDashboard,
  Activity,
  BookOpen,
  Utensils,
  TrendingUp,
  CalendarDays,
  BrainCircuit,
  Settings,
  LogOut,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';

import { useAuth } from '../hooks/useAuth';

// ==========================================
// NAVIGATION GROUPS
// ==========================================

const navigationGroups = [
  {
    title: 'WORKSPACE',
    items: [
      {
        path: '/dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard
      },
      {
        path: '/trainer',
        label: 'Live Trainer',
        icon: Activity
      },
      {
        path: '/library',
        label: 'Pose Library',
        icon: BookOpen
      },
      {
        path: '/diet',
        label: 'Diet Plan',
        icon: Utensils
      }
    ]
  },
  {
    title: 'INSIGHTS',
    items: [
      {
        path: '/accuracy',
        label: 'Accuracy History',
        icon: TrendingUp
      },
      {
        path: '/history',
        label: 'Workout History',
        icon: CalendarDays
      },
      {
        path: '/model-performance',
        label: 'Model Performance',
        icon: BrainCircuit
      },
      {
        path: '/settings',
        label: 'Settings',
        icon: Settings
      }
    ]
  }
];

// ==========================================
// SIDEBAR COMPONENT
// ==========================================

export default function Sidebar({ onNavigateMobile }) {
  const { user, logout } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const [loggingOut, setLoggingOut] = useState(false);

  // ==========================================
  // NAVIGATION HANDLER
  // ==========================================

  const handleNav = (path) => {
    navigate(path);

    if (onNavigateMobile) {
      onNavigateMobile();
    }
  };

  // ==========================================
  // LOGOUT HANDLER
  // ==========================================

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();

      if (onNavigateMobile) {
        onNavigateMobile();
      }

      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);

      window.alert(
        'Could not sign out. Please try again.'
      );
    } finally {
      setLoggingOut(false);
    }
  };

  // ==========================================
  // USER INFORMATION
  // ==========================================

  const displayName =
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Yoga Member';

  const userInitial =
    displayName.charAt(0).toUpperCase();

  // ==========================================
  // ACTIVE ROUTE CHECK
  // ==========================================

  const isActiveRoute = (path) => {
    if (path === '/dashboard') {
      return (
        location.pathname === '/dashboard' ||
        location.pathname === '/'
      );
    }

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    );
  };

  // ==========================================
  // SIDEBAR UI
  // ==========================================

  return (
    <aside
      className="
        sticky top-0 z-40
        flex h-screen w-64
        shrink-0 flex-col
        border-r border-[#E3E8EF]
        bg-white
      "
    >

      {/* ======================================
          BRAND
      ====================================== */}

      <div className="px-5 pb-7 pt-7">

        <button
          type="button"
          onClick={() => handleNav('/dashboard')}
          className="
            flex w-full items-center
            gap-3 text-left
          "
          aria-label="Go to Zenith dashboard"
        >

          <div
            className="
              flex h-10 w-10
              shrink-0 items-center
              justify-center rounded-xl
              bg-[#243B60] text-white
            "
          >
            <Activity
              size={21}
              strokeWidth={2}
            />
          </div>

          <div className="min-w-0">

            <h1
              className="
                m-0 text-[20px]
                font-extrabold leading-tight
                tracking-[-0.06em]
                text-[#17263E]
              "
            >
              zenith
            </h1>

            <p
              className="
                mt-0.5 text-[10px]
                font-bold tracking-[0.13em]
                text-[#8995A5]
              "
            >
              AI YOGA STUDIO
            </p>

          </div>

        </button>

      </div>

      {/* ======================================
          NAVIGATION
      ====================================== */}

      <nav
        aria-label="Main navigation"
        className="
          min-h-0 flex-1
          space-y-7 overflow-y-auto
          px-3 pb-6
        "
      >

        {navigationGroups.map((group) => (

          <div key={group.title}>

            {/* Group heading */}

            <p
              className="
                mb-2 px-3
                text-[10px] font-bold
                tracking-[0.12em]
                text-[#98A3B3]
              "
            >
              {group.title}
            </p>

            {/* Navigation items */}

            <div className="space-y-1">

              {group.items.map((item) => {

                const Icon = item.icon;

                const active =
                  isActiveRoute(item.path);

                return (

                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNav(item.path)}
                    aria-current={
                      active ? 'page' : undefined
                    }
                    className={`
                      group flex w-full
                      items-center gap-3
                      rounded-lg px-3 py-2.5
                      text-left text-[13px]
                      font-medium
                      transition-colors
                      ${
                        active
                          ? 'bg-[#EDF2F8] font-semibold text-[#243B60]'
                          : 'text-[#64748B] hover:bg-[#F5F7FA] hover:text-[#243247]'
                      }
                    `}
                  >

                    <Icon
                      size={18}
                      strokeWidth={
                        active ? 2.2 : 1.8
                      }
                      className={
                        active
                          ? 'text-[#243B60]'
                          : 'text-[#8995A5] group-hover:text-[#52647D]'
                      }
                    />

                    <span className="flex-1">
                      {item.label}
                    </span>

                    {active && (
                      <ChevronRight
                        size={14}
                        className="text-[#758296]"
                      />
                    )}

                  </button>

                );

              })}

            </div>

          </div>

        ))}

      </nav>

      {/* ======================================
          FOOTER
      ====================================== */}

      <div
        className="
          shrink-0 border-t
          border-[#E3E8EF]
          px-3 pb-4 pt-4
        "
      >

        {/* User account */}

        <div
          className="
            flex items-center gap-2
            rounded-lg px-2 py-2
          "
        >

          <button
            type="button"
            onClick={() => handleNav('/settings')}
            className="
              flex min-w-0 flex-1
              items-center gap-2.5
              rounded-lg text-left
              hover:opacity-80
            "
            title="Open profile settings"
          >

            {/* User avatar */}

            <div
              className="
                flex h-9 w-9
                shrink-0 items-center
                justify-center rounded-full
                bg-[#EDF2F8]
                text-xs font-bold
                text-[#243B60]
              "
            >
              {userInitial}
            </div>

            {/* User details */}

            <div className="min-w-0">

              <p
                className="
                  truncate text-xs
                  font-bold text-[#243247]
                "
              >
                {displayName}
              </p>

              <p
                className="
                  mt-0.5 truncate
                  text-[11px]
                  text-[#8995A5]
                "
              >
                {user?.email || 'Personal workspace'}
              </p>

            </div>

          </button>

          {/* Logout button */}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Sign out"
            aria-label="Sign out"
            className="
              flex h-8 w-8
              shrink-0 items-center
              justify-center rounded-lg
              text-[#8995A5]
              transition-colors
              hover:bg-[#FFF0F0]
              hover:text-[#C44F55]
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >

            <LogOut size={17} />

          </button>

        </div>

        {/* Privacy note */}

        <div
          className="
            mt-3 flex items-start
            gap-2 border-t
            border-[#EEF1F5]
            px-2 pt-4
          "
        >

          <ShieldCheck
            size={15}
            className="
              mt-0.5 shrink-0
              text-[#28866D]
            "
          />

          <p
            className="
              text-[10px]
              leading-relaxed
              text-[#8995A5]
            "
          >
            Pose landmarks are processed for
            real-time coaching.
          </p>

        </div>

      </div>

    </aside>
  );
}
