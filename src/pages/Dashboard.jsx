
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

import {
  Activity,
  Award,
  Clock3,
  Flame,
  TrendingUp,
  Play,
  CalendarDays,
  BookOpen,
  Utensils,
  ChevronRight,
  Target,
  ArrowRight,
  AlertCircle
} from 'lucide-react';

import {
  fetchUserAttempts,
  fetchUserSessions
} from '../services/firebase';

import { useAuth } from '../hooks/useAuth';

/* ==========================================
   DESIGN COLORS
========================================== */

const COLORS = {
  navy: '#243B60',
  text: '#243247',
  muted: '#758296',
  border: '#E3E8EF',
  grid: '#EDF1F5',
  blue: '#416B9C'
};

/* ==========================================
   HELPER FUNCTIONS
========================================== */

function toDate(value) {
  if (!value) return null;

  const date =
    typeof value.toDate === 'function'
      ? value.toDate()
      : new Date(value);

  return Number.isFinite(date.getTime()) ? date : null;
}

function validAccuracy(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const score = Number(value);

  return Number.isFinite(score) &&
    score >= 0 &&
    score <= 100
    ? score
    : null;
}

function positiveSeconds(value) {
  const number = Number(value);

  return Number.isFinite(number) && number > 0
    ? number
    : 0;
}

function formatDuration(value, compact = false) {
  const seconds = Math.floor(positiveSeconds(value));

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;

  if (hours) {
    return compact
      ? `${hours}h ${minutes}m`
      : `${hours} hr ${minutes} min`;
  }

  if (compact && minutes) {
    return `${minutes}m ${remainder}s`;
  }

  return `${minutes} min ${remainder} sec`;
}

/* ==========================================
   METRIC CARD COMPONENT
========================================== */

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
  loading
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-[#758296]">
        <Icon
          size={15}
          className="shrink-0 text-[#71849C]"
        />

        <span>{label}</span>
      </div>

      <p className="mt-3 break-words font-['Manrope'] text-xl font-extrabold tracking-tight text-[#17263E] sm:text-2xl">
        {loading ? '—' : value}
      </p>

      <p className="mt-1 text-[11px] text-[#8995A5]">
        {detail}
      </p>
    </div>
  );
}

/* ==========================================
   QUICK ACTION COMPONENT
========================================== */

function QuickAction({
  icon: Icon,
  title,
  description,
  onClick
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-lg border border-[#E3E8EF] bg-white px-3 py-3 text-left transition-colors hover:border-[#C9D5E4] hover:bg-[#F9FAFC]"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF2F8] text-[#243B60]">
        <Icon size={17} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#243247]">
          {title}
        </span>

        <span className="mt-0.5 block text-xs text-[#758296]">
          {description}
        </span>
      </span>

      <ChevronRight
        size={16}
        className="shrink-0 text-[#98A3B3] group-hover:text-[#243B60]"
      />
    </button>
  );
}

/* ==========================================
   CHART TOOLTIP STYLE
========================================== */

const tooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: `1px solid ${COLORS.border}`,
  borderRadius: 10,
  color: COLORS.text,
  boxShadow: '0 8px 24px rgba(25,42,68,0.08)',
  fontSize: 12
};

/* ==========================================
   DASHBOARD COMPONENT
========================================== */

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const userId = user?.uid;

  const [attempts, setAttempts] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  /* ==========================================
     LOAD FIREBASE DATA
  ========================================== */

  useEffect(() => {
    let cancelled = false;

    setAttempts([]);
    setSessions([]);
    setLoading(true);
    setLoadError('');

    async function load() {
      if (!userId) {
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const [attemptData, sessionData] =
          await Promise.all([
            fetchUserAttempts(userId),
            fetchUserSessions(userId)
          ]);

        if (cancelled) return;

        setAttempts(
          Array.isArray(attemptData) ? attemptData : []
        );

        setSessions(
          Array.isArray(sessionData) ? sessionData : []
        );
      } catch (error) {
        console.error('Dashboard loading error:', error);

        if (!cancelled) {
          setAttempts([]);
          setSessions([]);

          setLoadError(
            'Unable to load your workout data. Please refresh and try again.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  /* ==========================================
     SORT RECENT ATTEMPTS
  ========================================== */

  const sortedAttempts = useMemo(() => {
    return [...attempts].sort((a, b) => {
      const aTime =
        toDate(a.startTimestamp)?.getTime() ?? 0;

      const bTime =
        toDate(b.startTimestamp)?.getTime() ?? 0;

      return bTime - aTime;
    });
  }, [attempts]);

  /* ==========================================
     ACCURACY STATISTICS
  ========================================== */

  const accuracyScores = useMemo(() => {
    return attempts
      .map(attempt =>
        validAccuracy(attempt.averageAccuracy)
      )
      .filter(score => score !== null);
  }, [attempts]);

  const averageAccuracy = accuracyScores.length
    ? Math.round(
        accuracyScores.reduce(
          (sum, score) => sum + score,
          0
        ) / accuracyScores.length
      )
    : null;

  const bestAccuracy = useMemo(() => {
    const scores = attempts
      .map(attempt =>
        validAccuracy(
          attempt.maxAccuracy ??
          attempt.averageAccuracy
        )
      )
      .filter(score => score !== null);

    return scores.length
      ? Math.round(Math.max(...scores))
      : null;
  }, [attempts]);

  /* ==========================================
     TOTAL PRACTICE DURATION
  ========================================== */

  const totalDurationSeconds = useMemo(() => {
    return sessions.reduce(
      (sum, session) =>
        sum + positiveSeconds(session.totalDuration),
      0
    );
  }, [sessions]);

  /* ==========================================
     WEEKLY PRACTICE DATA
  ========================================== */

  const {
    weeklyDurationData,
    totalWeekSeconds
  } = useMemo(() => {
    const now = new Date();

    const days = Array.from(
      { length: 7 },
      (_, index) => {
        const date = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() - 6 + index
        );

        return {
          date,
          day: date.toLocaleDateString(
            undefined,
            { weekday: 'short' }
          ),
          seconds: 0
        };
      }
    );

    const byDate = new Map(
      days.map(day => [
        day.date.toDateString(),
        day
      ])
    );

    sessions.forEach(session => {
      const date = toDate(session.sessionDate);

      if (!date || date > now) return;

      const matchingDay = byDate.get(
        date.toDateString()
      );

      if (matchingDay) {
        matchingDay.seconds += positiveSeconds(
          session.totalDuration
        );
      }
    });

    return {
      weeklyDurationData: days.map(
        ({ day, seconds }) => ({
          day,
          minutes: Number(
            (seconds / 60).toFixed(2)
          )
        })
      ),

      totalWeekSeconds: days.reduce(
        (sum, day) => sum + day.seconds,
        0
      )
    };
  }, [sessions]);

  /* ==========================================
     ACCURACY TREND CHART DATA
  ========================================== */

  const trendData = useMemo(() => {
    return sortedAttempts
      .filter(
        attempt =>
          validAccuracy(
            attempt.averageAccuracy
          ) !== null
      )
      .slice(0, 10)
      .reverse()
      .map((attempt, index) => ({
        name: `Att ${index + 1}`,
        score: validAccuracy(
          attempt.averageAccuracy
        ),
        pose: attempt.poseName || 'Yoga pose'
      }));
  }, [sortedAttempts]);

  /* ==========================================
     USER DISPLAY DATA
  ========================================== */

  const displayName =
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Yogi';

  const lastPracticedPose =
    sortedAttempts[0]?.poseName;

  /* ==========================================
     RENDER DASHBOARD
  ========================================== */

  return (
    <div className="space-y-6 pb-12">

      {/* WELCOME SECTION */}
      <section className="rounded-xl border border-[#E3E8EF] bg-white p-6 sm:p-8">

        <p className="zenith-eyebrow mb-3">
          YOUR PRACTICE SPACE
        </p>

        <h1 className="zenith-page-title">
          Welcome back, {displayName}.
        </h1>

        <p className="zenith-page-subtitle max-w-xl">
          Build consistency, improve your form,
          and keep track of every practice.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">

          <button
            type="button"
            onClick={() => navigate('/trainer')}
            className="zenith-btn zenith-btn-primary"
          >
            <Play size={16} />
            Start practice
          </button>

          <button
            type="button"
            onClick={() => navigate('/accuracy')}
            className="zenith-btn zenith-btn-secondary"
          >
            <TrendingUp size={16} />
            View progress
          </button>

        </div>
      </section>

      {/* FIREBASE ERROR */}
      {loadError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[#F2D1D4] bg-[#FFF4F4] p-4 text-sm text-[#B74750]"
        >
          <AlertCircle size={17} />
          {loadError}
        </div>
      )}

      {/* SIX STATISTICS CARDS */}
      <section aria-label="Workout statistics">

        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-[#17263E]">
            Your overview
          </h2>

          <span className="text-xs text-[#8995A5]">
            All-time activity
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">

          <MetricCard
            icon={CalendarDays}
            label="Sessions"
            value={sessions.length}
            detail="Completed"
            loading={loading}
          />

          <MetricCard
            icon={Target}
            label="Attempts"
            value={attempts.length}
            detail="Recorded holds"
            loading={loading}
          />

          <MetricCard
            icon={TrendingUp}
            label="Avg. form score"
            value={
              averageAccuracy === null
                ? '—'
                : `${averageAccuracy}%`
            }
            detail="Saved attempts"
            loading={loading}
          />

          <MetricCard
            icon={Award}
            label="Best form score"
            value={
              bestAccuracy === null
                ? '—'
                : `${bestAccuracy}%`
            }
            detail="Peak recorded"
            loading={loading}
          />

          <MetricCard
            icon={Clock3}
            label="Practice time"
            value={formatDuration(
              totalDurationSeconds,
              true
            )}
            detail="Total duration"
            loading={loading}
          />

          <MetricCard
            icon={Flame}
            label="This week"
            value={formatDuration(
              totalWeekSeconds,
              true
            )}
            detail="Last seven days"
            loading={loading}
          />

        </div>
      </section>

      {/* CHARTS */}
      <section
        className="grid grid-cols-1 gap-5 lg:grid-cols-2"
        aria-label="Practice charts"
      >

        {/* ACCURACY CHART */}
        <div className="min-w-0 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6">

          <div className="mb-5">
            <h2 className="text-base font-bold text-[#17263E]">
              Form score trend
            </h2>

            <p className="mt-1 text-xs text-[#758296]">
              Your ten most recent scored attempts
            </p>
          </div>

          <div className="h-64 w-full">

            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-[#758296]">
                Loading chart...
              </div>
            ) : trendData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] p-5 text-center">

                <TrendingUp
                  size={23}
                  className="mb-3 text-[#8995A5]"
                />

                <p className="text-sm text-[#758296]">
                  No scored attempts yet.
                </p>

                <button
                  type="button"
                  onClick={() => navigate('/trainer')}
                  className="mt-3 text-xs font-semibold text-[#243B60] hover:underline"
                >
                  Start a pose practice
                </button>

              </div>
            ) : (
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart
                  data={trendData}
                  margin={{
                    top: 10,
                    right: 12,
                    left: -22,
                    bottom: 0
                  }}
                >

                  <defs>
                    <linearGradient
                      id="zenithAccuracyGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#416B9C"
                        stopOpacity={0.18}
                      />

                      <stop
                        offset="100%"
                        stopColor="#416B9C"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke={COLORS.grid}
                    strokeDasharray="3 4"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    tick={{
                      fill: COLORS.muted,
                      fontSize: 11
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    domain={[0, 100]}
                    tick={{
                      fill: COLORS.muted,
                      fontSize: 11
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={value => [
                      `${value}%`,
                      'Form score'
                    ]}
                  />

                  <Area
                    type="monotone"
                    dataKey="score"
                    name="Form score"
                    stroke={COLORS.blue}
                    strokeWidth={2.5}
                    fill="url(#zenithAccuracyGradient)"
                    dot={{
                      r: 3,
                      fill: COLORS.blue
                    }}
                    activeDot={{ r: 5 }}
                  />

                </AreaChart>
              </ResponsiveContainer>
            )}

          </div>
        </div>

        {/* WEEKLY PRACTICE CHART */}
        <div className="min-w-0 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6">

          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">

            <div>
              <h2 className="text-base font-bold text-[#17263E]">
                Weekly practice
              </h2>

              <p className="mt-1 text-xs text-[#758296]">
                Practice duration over the last seven days
              </p>
            </div>

            <span className="rounded-md bg-[#EDF2F8] px-2.5 py-1 text-xs font-semibold text-[#243B60]">
              {loading
                ? '—'
                : `${Number(
                    (totalWeekSeconds / 60).toFixed(2)
                  )} min`}
            </span>

          </div>

          <div className="h-64 w-full">

            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-[#758296]">
                Loading chart...
              </div>
            ) : (
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <BarChart
                  data={weeklyDurationData}
                  margin={{
                    top: 10,
                    right: 12,
                    left: -22,
                    bottom: 0
                  }}
                >

                  <CartesianGrid
                    stroke={COLORS.grid}
                    strokeDasharray="3 4"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="day"
                    tick={{
                      fill: COLORS.muted,
                      fontSize: 11
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    domain={[0, 'auto']}
                    tick={{
                      fill: COLORS.muted,
                      fontSize: 11
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={value => [
                      `${Number(value).toFixed(2)} min`,
                      'Practice time'
                    ]}
                  />

                  <Bar
                    dataKey="minutes"
                    name="Practice time"
                    fill={COLORS.blue}
                    radius={[5, 5, 0, 0]}
                    maxBarSize={40}
                  />

                </BarChart>
              </ResponsiveContainer>
            )}

          </div>
        </div>
      </section>

      {/* QUICK ACTIONS AND RECENT ACTIVITY */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">

        {/* QUICK ACTIONS */}
        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6">

          <h2 className="text-base font-bold text-[#17263E]">
            Quick actions
          </h2>

          <p className="mb-4 mt-1 text-xs text-[#758296]">
            Pick up where you left off
          </p>

          <div className="space-y-2">

            <QuickAction
              icon={Play}
              title="Start yoga session"
              description="Open the live trainer"
              onClick={() => navigate('/trainer')}
            />

            <QuickAction
              icon={TrendingUp}
              title="Accuracy history"
              description="Review saved form scores"
              onClick={() => navigate('/accuracy')}
            />

            <QuickAction
              icon={Utensils}
              title="Diet plan"
              description="Open your weekly meal planner"
              onClick={() => navigate('/diet')}
            />

            <QuickAction
              icon={BookOpen}
              title="Pose library"
              description="Explore available yoga poses"
              onClick={() => navigate('/library')}
            />

          </div>
        </div>

        {/* RECENT ACTIVITY */}
        <div className="min-w-0 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 lg:col-span-2">

          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">

            <div>
              <h2 className="text-base font-bold text-[#17263E]">
                Recent activity
              </h2>

              <p className="mt-1 text-xs text-[#758296]">
                Your latest recorded pose attempts
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#243B60] hover:underline"
            >
              Workout history
              <ArrowRight size={14} />
            </button>

          </div>

          {lastPracticedPose && !loading && (
            <p className="mb-3 text-xs text-[#758296]">
              Last pose:{' '}
              <span className="font-semibold text-[#243247]">
                {lastPracticedPose}
              </span>
            </p>
          )}

          {loading ? (
            <div className="flex min-h-52 items-center justify-center text-sm text-[#758296]">
              Loading recent activity...
            </div>
          ) : sortedAttempts.length === 0 ? (
            <div className="flex min-h-52 flex-col items-center justify-center rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] p-5 text-center">

              <Activity
                size={24}
                className="mb-3 text-[#8995A5]"
              />

              <p className="text-sm text-[#758296]">
                No recent attempts recorded.
              </p>

              <button
                type="button"
                onClick={() => navigate('/trainer')}
                className="mt-3 text-xs font-semibold text-[#243B60] hover:underline"
              >
                Start your first practice
              </button>

            </div>
          ) : (
            <div className="divide-y divide-[#E3E8EF]">

              {sortedAttempts
                .slice(0, 4)
                .map((attempt, index) => {
                  const date = toDate(
                    attempt.startTimestamp
                  );

                  const score = validAccuracy(
                    attempt.averageAccuracy
                  );

                  return (
                    <div
                      key={attempt.attemptId || index}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1"
                    >

                      <div className="flex min-w-0 items-center gap-3">

                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF2F8] text-[#243B60]">
                          <Activity size={17} />
                        </span>

                        <div className="min-w-0">

                          <p className="truncate text-sm font-semibold text-[#243247]">
                            {attempt.poseName || 'Yoga pose'}
                          </p>

                          <p className="mt-0.5 text-xs text-[#8995A5]">
                            {formatDuration(
                              attempt.holdDuration,
                              true
                            )}{' '}
                            hold ·{' '}
                            {date
                              ? date.toLocaleDateString()
                              : 'Date unavailable'}
                          </p>

                        </div>
                      </div>

                      <div className="flex items-center gap-3">

                        <div className="text-right">

                          <p className="text-sm font-bold text-[#243B60]">
                            {score === null
                              ? '—'
                              : `${score}%`}
                          </p>

                          <p className="text-[11px] text-[#8995A5]">
                            Form score
                          </p>

                        </div>

                        {attempt.confidenceSummary && (
                          <span className="rounded-md bg-[#EDF2F8] px-2 py-1 text-[11px] font-semibold capitalize text-[#52647D]">
                            {attempt.confidenceSummary}
                          </span>
                        )}

                      </div>
                    </div>
                  );
                })}

            </div>
          )}

        </div>
      </section>

      {/* DISCLAIMER */}
      <p className="text-xs leading-relaxed text-[#8995A5]">
        Form scores are app-generated posture estimates,
        not medical assessments.
      </p>

    </div>
  );
}
