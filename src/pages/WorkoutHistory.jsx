
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Clock3,
  Activity,
  ChevronDown,
  ChevronUp,
  Play,
  ArrowRight,
  AlertCircle
} from 'lucide-react';

import {
  fetchUserSessions,
  fetchUserAttempts
} from '../services/firebase';

import { useAuth } from '../hooks/useAuth';

const formatDuration = value => {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${minutes}m ${remaining}s`;
};

const formatDate = value => {
  if (!value) return 'Date unavailable';

  const date = value?.toDate
    ? value.toDate()
    : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable';
  }

  return date.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatScore = value => {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? `${number.toFixed(1).replace(/\.0$/, '')}%`
    : '—';
};

function SummaryCard({ label, value, detail }) {
  return (
    <div className="rounded-xl border border-[#E3E8EF] bg-white p-4 sm:p-5">
      <p className="text-xs font-medium text-[#758296]">
        {label}
      </p>

      <p className="mt-2 font-['Manrope'] text-xl font-bold tracking-tight text-[#17263E] sm:text-2xl">
        {value}
      </p>

      <p className="mt-1 text-xs text-[#8995A5]">
        {detail}
      </p>
    </div>
  );
}

export default function WorkoutHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const userId = user?.uid;

  const [sessions, setSessions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [expandedSessionId, setExpandedSessionId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      setLoading(true);
      setError('');
      setSessions([]);
      setAttempts([]);
      setExpandedSessionId(null);

      if (!userId) {
        setLoading(false);
        return;
      }

      try {
        const [sessionData, attemptData] = await Promise.all([
          fetchUserSessions(userId),
          fetchUserAttempts(userId)
        ]);

        if (cancelled) return;

        setSessions(
          Array.isArray(sessionData) ? sessionData : []
        );

        setAttempts(
          Array.isArray(attemptData) ? attemptData : []
        );
      } catch (err) {
        console.error('Workout history loading failed:', err);

        if (!cancelled) {
          setError('Unable to load workout history. Please refresh and try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadHistory();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const sortedSessions = useMemo(() => {
    const getTime = value => {
      const date = value?.toDate
        ? value.toDate()
        : new Date(value);

      const time = date.getTime();
      return Number.isFinite(time) ? time : 0;
    };

    return [...sessions].sort(
      (a, b) => getTime(b.sessionDate) - getTime(a.sessionDate)
    );
  }, [sessions]);

  const attemptsBySession = useMemo(() => {
    const grouped = new Map();

    attempts.forEach(attempt => {
      // Only match by the actual session ID.
      // Matching by pose name can mix unrelated sessions.
      if (!attempt.sessionId) return;

      const key = String(attempt.sessionId);
      const existing = grouped.get(key) || [];

      existing.push(attempt);
      grouped.set(key, existing);
    });

    return grouped;
  }, [attempts]);

  const totalDuration = useMemo(() => {
    return sessions.reduce((sum, session) => {
      const duration = Number(session.totalDuration);

      return sum + (
        Number.isFinite(duration) && duration > 0
          ? duration
          : 0
      );
    }, 0);
  }, [sessions]);

  const averageScore = useMemo(() => {
    const scores = sessions
      .map(session => Number(session.averageSessionAccuracy))
      .filter(score =>
        Number.isFinite(score) &&
        score >= 0 &&
        score <= 100
      );

    if (!scores.length) return null;

    return scores.reduce((sum, score) => sum + score, 0)
      / scores.length;
  }, [sessions]);

  const toggleSession = id => {
    setExpandedSessionId(previous =>
      previous === id ? null : id
    );
  };

  return (
    <div className="space-y-6 pb-12">

      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="zenith-eyebrow mb-2">
            YOUR ACTIVITY
          </p>

          <h1 className="zenith-page-title">
            Workout history
          </h1>

          <p className="zenith-page-subtitle">
            A record of your yoga sessions and pose attempts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/trainer')}
          className="zenith-btn zenith-btn-primary"
        >
          <Play size={15} />
          New practice
        </button>
      </div>

      {/* SUMMARY */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Completed sessions"
          value={loading ? '—' : sessions.length}
          detail="Saved practices"
        />

        <SummaryCard
          label="Total practice time"
          value={loading ? '—' : formatDuration(totalDuration)}
          detail="Across all sessions"
        />

        <SummaryCard
          label="Average form score"
          value={
            loading
              ? '—'
              : averageScore === null
                ? '—'
                : formatScore(averageScore)
          }
          detail="Based on saved session scores"
        />
      </div>

      {/* ERROR */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-[#F2D1D4] bg-[#FFF4F4] p-4 text-sm text-[#B74750]"
        >
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* HISTORY LIST */}
      <section className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-[#17263E]">
              Practice sessions
            </h2>

            <p className="mt-1 text-xs text-[#758296]">
              Select a session to view individual attempts.
            </p>
          </div>

          <span className="rounded-md bg-[#EDF2F8] px-3 py-1.5 text-xs font-semibold text-[#243B60]">
            {loading ? 'Loading' : `${sessions.length} sessions`}
          </span>
        </div>

        {loading ? (
          <div
            role="status"
            className="flex min-h-56 flex-col items-center justify-center gap-3 p-8 text-center"
          >
            <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#E3E8EF] border-t-[#243B60]" />

            <p className="text-sm text-[#758296]">
              Loading your workout history...
            </p>
          </div>
        ) : sortedSessions.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EDF2F8] text-[#243B60]">
              <CalendarDays size={23} />
            </div>

            <h3 className="text-base font-bold text-[#17263E]">
              No sessions yet
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#758296]">
              Complete a yoga practice to start building your workout history.
            </p>

            <button
              type="button"
              onClick={() => navigate('/trainer')}
              className="zenith-btn zenith-btn-primary mt-5"
            >
              Start your first practice
              <ArrowRight size={15} />
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E3E8EF]">
            {sortedSessions.map((session, index) => {
              const sessionId = session.sessionId ?? `session-${index}`;
              const isExpanded = expandedSessionId === sessionId;

              const sessionAttempts =
                attemptsBySession.get(String(session.sessionId)) || [];

              const poses = Array.isArray(session.posesPracticed)
                ? session.posesPracticed
                : [];

              const savedAttemptCount =
                Number(session.numberOfAttempts);

              const attemptCount =
                Number.isFinite(savedAttemptCount) &&
                savedAttemptCount >= 0
                  ? savedAttemptCount
                  : sessionAttempts.length;

              return (
                <article key={sessionId}>

                  {/* SESSION ROW */}
                  <button
                    type="button"
                    onClick={() => toggleSession(sessionId)}
                    aria-expanded={isExpanded}
                    className="flex w-full flex-col gap-4 px-5 py-5 text-left transition-colors hover:bg-[#FAFBFD] sm:px-6 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EDF2F8] text-[#243B60]">
                        <CalendarDays size={19} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#243247]">
                          {formatDate(session.sessionDate)}
                        </h3>

                        <p className="mt-1 truncate text-xs text-[#758296]">
                          {poses.length
                            ? poses.join(' · ')
                            : 'Yoga practice'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:justify-end">

                      <div>
                        <p className="text-[11px] text-[#8995A5]">
                          Duration
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#243247]">
                          {formatDuration(session.totalDuration)}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] text-[#8995A5]">
                          Attempts
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#243247]">
                          {attemptCount}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] text-[#8995A5]">
                          Form score
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#243B60]">
                          {formatScore(session.averageSessionAccuracy)}
                        </p>
                      </div>

                      <span className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg border border-[#E3E8EF] text-[#758296] lg:ml-0">
                        {isExpanded ? (
                          <ChevronUp size={16} />
                        ) : (
                          <ChevronDown size={16} />
                        )}
                      </span>
                    </div>
                  </button>

                  {/* EXPANDED DETAILS */}
                  {isExpanded && (
                    <div className="border-t border-[#E3E8EF] bg-[#F9FAFC] px-5 py-5 sm:px-6">

                      <div className="mb-4 flex items-center gap-2">
                        <Activity size={16} className="text-[#416B9C]" />

                        <h4 className="text-sm font-bold text-[#243247]">
                          Individual pose attempts
                        </h4>
                      </div>

                      {sessionAttempts.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-[#DCE3EC] bg-white p-5">
                          <p className="text-sm text-[#758296]">
                            No linked attempt records are available for this session.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                          {sessionAttempts.map((attempt, attemptIndex) => (
                            <div
                              key={attempt.attemptId || attemptIndex}
                              className="rounded-lg border border-[#E3E8EF] bg-white p-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <h5 className="text-sm font-bold text-[#243247]">
                                  {attempt.poseName || 'Yoga pose'}
                                </h5>

                                <span className="text-[11px] font-medium text-[#8995A5]">
                                  #{attempt.attemptNumber || attemptIndex + 1}
                                </span>
                              </div>

                              <div className="mt-4 grid grid-cols-2 gap-3">
                                <div>
                                  <p className="text-[11px] text-[#8995A5]">
                                    Hold duration
                                  </p>

                                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#243247]">
                                    <Clock3 size={13} />
                                    {formatDuration(attempt.holdDuration)}
                                  </p>
                                </div>

                                <div>
                                  <p className="text-[11px] text-[#8995A5]">
                                    Form score
                                  </p>

                                  <p className="mt-1 text-sm font-semibold text-[#243B60]">
                                    {formatScore(attempt.averageAccuracy)}
                                  </p>
                                </div>
                              </div>

                              <div className="mt-4 flex items-center justify-between border-t border-[#EEF1F5] pt-3">
                                <span className="text-xs text-[#8995A5]">
                                  Confidence
                                </span>

                                <span className="rounded-md bg-[#EDF2F8] px-2 py-1 text-[11px] font-semibold capitalize text-[#243B60]">
                                  {attempt.confidenceSummary || 'Not recorded'}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-xs leading-relaxed text-[#8995A5]">
        Form scores reflect the app's posture evaluation and are not a medical assessment.
      </p>
    </div>
  );
}
