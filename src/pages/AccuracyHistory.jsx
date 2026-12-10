
import React, { useState, useEffect, useMemo } from 'react';

import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from 'recharts';

import {
  TrendingUp,
  Award,
  Filter,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  AlertCircle,
  BarChart3
} from 'lucide-react';

import { fetchUserAttempts } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { YOGA_POSES } from '../data/poses';

/* ==========================================
   THEME
========================================== */

const COLORS = {
  navy: '#243B60',
  blue: '#416B9C',
  green: '#28866D',
  text: '#243247',
  muted: '#758296',
  border: '#E3E8EF',
  grid: '#EDF1F5'
};

const tooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: `1px solid ${COLORS.border}`,
  borderRadius: 10,
  color: COLORS.text,
  boxShadow: '0 8px 24px rgba(25,42,68,0.08)',
  fontSize: 12
};

/* ==========================================
   HELPERS
========================================== */

function validScore(value) {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return null;
  }

  const score = Number(value);

  return Number.isFinite(score) &&
    score >= 0 &&
    score <= 100
    ? score
    : null;
}

function formatScore(value) {
  const score = validScore(value);

  return score === null
    ? '—'
    : `${Number(score.toFixed(1))}%`;
}

function getTimestamp(value) {
  if (!value) return 0;

  const date =
    typeof value.toDate === 'function'
      ? value.toDate()
      : new Date(value);

  const timestamp = date.getTime();

  return Number.isFinite(timestamp)
    ? timestamp
    : 0;
}

function formatDate(value) {
  const timestamp = getTimestamp(value);

  if (!timestamp) return 'Date unavailable';

  return new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatDuration(value) {
  const seconds = Number(value);

  if (!Number.isFinite(seconds) || seconds < 0) {
    return '—';
  }

  return `${Number(seconds.toFixed(1))}s`;
}

/* ==========================================
   SUMMARY CARD
========================================== */

function SummaryCard({ icon: Icon, label, value, detail }) {
  return (
    <div className="rounded-xl border border-[#E3E8EF] bg-white p-4 sm:p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-[#758296]">
        <Icon size={15} className="text-[#71849C]" />
        <span>{label}</span>
      </div>

      <p className="mt-3 font-['Manrope'] text-2xl font-extrabold tracking-tight text-[#17263E]">
        {value}
      </p>

      <p className="mt-1 text-xs text-[#8995A5]">
        {detail}
      </p>
    </div>
  );
}

/* ==========================================
   EMPTY CHART STATE
========================================== */

function EmptyChart({ message }) {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] p-6 text-center">
      <BarChart3 size={25} className="mb-3 text-[#98A3B3]" />

      <p className="max-w-xs text-sm leading-relaxed text-[#758296]">
        {message}
      </p>
    </div>
  );
}

/* ==========================================
   MAIN COMPONENT
========================================== */

export default function AccuracyHistory() {
  const { user } = useAuth();
  const userId = user?.uid;

  const [attempts, setAttempts] = useState([]);
  const [selectedPoseFilter, setSelectedPoseFilter] =
    useState('ALL');

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  /* ==========================================
     FIREBASE DATA LOADING
  ========================================== */

  useEffect(() => {
    let cancelled = false;

    setAttempts([]);
    setLoading(true);
    setLoadError('');

    async function loadAttempts() {
      if (!userId) {
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const data = await fetchUserAttempts(userId);

        if (!cancelled) {
          setAttempts(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Accuracy history error:', error);

        if (!cancelled) {
          setAttempts([]);
          setLoadError(
            'Unable to load accuracy records. Please refresh and try again.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAttempts();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  /* ==========================================
     FILTER ATTEMPTS BY POSE
  ========================================== */

  const filteredAttempts = useMemo(() => {
    if (selectedPoseFilter === 'ALL') {
      return attempts;
    }

    return attempts.filter(
      attempt => attempt.poseId === selectedPoseFilter
    );
  }, [attempts, selectedPoseFilter]);

  /* ==========================================
     CHRONOLOGICAL ATTEMPTS AND IMPROVEMENT
  ========================================== */

  const attemptsWithImprovement = useMemo(() => {
    const chronological = [...filteredAttempts].sort(
      (a, b) =>
        getTimestamp(a.startTimestamp) -
        getTimestamp(b.startTimestamp)
    );

    let previousScore = null;

    const enriched = chronological.map((attempt, index) => {
      const currentScore = validScore(
        attempt.averageAccuracy
      );

      let improvementPercent = null;

      if (
        currentScore !== null &&
        previousScore !== null
      ) {
        improvementPercent =
          currentScore - previousScore;
      }

      if (currentScore !== null) {
        previousScore = currentScore;
      }

      return {
        ...attempt,
        index: index + 1,
        improvementPercent
      };
    });

    return enriched.reverse();
  }, [filteredAttempts]);

  /* ==========================================
     ACCURACY PROGRESSION CHART
  ========================================== */

  const progressChartData = useMemo(() => {
    return [...attemptsWithImprovement]
      .reverse()
      .filter(
        attempt =>
          validScore(attempt.averageAccuracy) !== null
      )
      .map((attempt, index) => ({
        attempt: `Att ${index + 1}`,
        pose: attempt.poseName || 'Yoga pose',
        accuracy: validScore(
          attempt.averageAccuracy
        ),
        best: validScore(attempt.maxAccuracy),
        duration: Number(attempt.holdDuration) || 0
      }));
  }, [attemptsWithImprovement]);

  /* ==========================================
     POSE COMPARISON CHART
  ========================================== */

  const poseComparisonData = useMemo(() => {
    const groups = new Map();

    attempts.forEach(attempt => {
      const poseName = attempt.poseName || 'Yoga pose';

      if (!groups.has(poseName)) {
        groups.set(poseName, {
          scores: [],
          bestScores: []
        });
      }

      const group = groups.get(poseName);

      const average = validScore(
        attempt.averageAccuracy
      );

      const best = validScore(
        attempt.maxAccuracy
      );

      if (average !== null) {
        group.scores.push(average);
      }

      if (best !== null) {
        group.bestScores.push(best);
      }
    });

    return Array.from(groups.entries())
      .map(([pose, group]) => ({
        pose,

        averageAccuracy: group.scores.length
          ? Math.round(
              group.scores.reduce(
                (sum, score) => sum + score,
                0
              ) / group.scores.length
            )
          : null,

        bestAccuracy: group.bestScores.length
          ? Math.max(...group.bestScores)
          : null
      }))
      .filter(
        item =>
          item.averageAccuracy !== null ||
          item.bestAccuracy !== null
      );
  }, [attempts]);

  /* ==========================================
     SUMMARY STATISTICS
  ========================================== */

  const summary = useMemo(() => {
    const scores = filteredAttempts
      .map(attempt =>
        validScore(attempt.averageAccuracy)
      )
      .filter(score => score !== null);

    const bestScores = filteredAttempts
      .map(attempt =>
        validScore(
          attempt.maxAccuracy ??
          attempt.averageAccuracy
        )
      )
      .filter(score => score !== null);

    const average = scores.length
      ? scores.reduce(
          (sum, score) => sum + score,
          0
        ) / scores.length
      : null;

    const best = bestScores.length
      ? Math.max(...bestScores)
      : null;

    const uniquePoses = new Set(
      filteredAttempts
        .map(attempt => attempt.poseId || attempt.poseName)
        .filter(Boolean)
    ).size;

    return {
      total: filteredAttempts.length,
      average,
      best,
      uniquePoses
    };
  }, [filteredAttempts]);

  /* ==========================================
     RENDER
  ========================================== */

  return (
    <div className="space-y-6 pb-12">

      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <p className="zenith-eyebrow mb-2">
            PRACTICE INSIGHTS
          </p>

          <h1 className="zenith-page-title">
            Accuracy history
          </h1>

          <p className="zenith-page-subtitle">
            Explore your recorded posture scores and progress over time.
          </p>
        </div>

        {/* POSE FILTER */}
        <div className="flex items-center gap-2">
          <Filter
            size={17}
            className="shrink-0 text-[#758296]"
          />

          <select
            aria-label="Filter by yoga pose"
            value={selectedPoseFilter}
            onChange={event =>
              setSelectedPoseFilter(event.target.value)
            }
            className="zenith-input min-w-[190px] cursor-pointer"
          >
            <option value="ALL">
              All poses ({attempts.length})
            </option>

            {YOGA_POSES.map(pose => (
              <option key={pose.id} value={pose.id}>
                {pose.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ERROR */}
      {loadError && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-lg border border-[#F2D1D4] bg-[#FFF4F4] p-4 text-sm text-[#B74750]"
        >
          <AlertCircle size={18} />
          <span>{loadError}</span>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">

        <SummaryCard
          icon={Activity}
          label="Total attempts"
          value={loading ? '—' : summary.total}
          detail="Recorded holds"
        />

        <SummaryCard
          icon={TrendingUp}
          label="Average score"
          value={
            loading
              ? '—'
              : formatScore(summary.average)
          }
          detail="Selected attempts"
        />

        <SummaryCard
          icon={Award}
          label="Best score"
          value={
            loading
              ? '—'
              : formatScore(summary.best)
          }
          detail="Peak recorded"
        />

        <SummaryCard
          icon={Target}
          label="Poses practiced"
          value={
            loading
              ? '—'
              : summary.uniquePoses
          }
          detail="Distinct yoga poses"
        />

      </section>

      {/* CHARTS */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">

        {/* ACCURACY PROGRESSION */}
        <div className="min-w-0 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6">

          <div className="mb-5">
            <h2 className="text-base font-bold text-[#17263E]">
              Accuracy progression
            </h2>

            <p className="mt-1 text-xs text-[#758296]">
              Form scores from earlier to more recent attempts
            </p>
          </div>

          <div className="h-64 w-full">

            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-[#758296]">
                Loading chart...
              </div>
            ) : progressChartData.length === 0 ? (
              <EmptyChart message="No scored attempts available for this filter." />
            ) : (
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart
                  data={progressChartData}
                  margin={{
                    top: 10,
                    right: 12,
                    left: -22,
                    bottom: 0
                  }}
                >
                  <defs>
                    <linearGradient
                      id="zenithProgressGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={COLORS.blue}
                        stopOpacity={0.18}
                      />

                      <stop
                        offset="100%"
                        stopColor={COLORS.blue}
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
                    dataKey="attempt"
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
                    dataKey="accuracy"
                    name="Form score"
                    stroke={COLORS.blue}
                    strokeWidth={2.5}
                    fill="url(#zenithProgressGradient)"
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

        {/* POSE COMPARISON */}
        <div className="min-w-0 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6">

          <div className="mb-5">
            <h2 className="text-base font-bold text-[#17263E]">
              Pose comparison
            </h2>

            <p className="mt-1 text-xs text-[#758296]">
              Average and peak form scores by yoga pose
            </p>
          </div>

          <div className="h-64 w-full">

            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-[#758296]">
                Loading chart...
              </div>
            ) : poseComparisonData.length === 0 ? (
              <EmptyChart message="Practice some poses to see their average and peak scores." />
            ) : (
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <BarChart
                  data={poseComparisonData}
                  margin={{
                    top: 10,
                    right: 12,
                    left: -22,
                    bottom: 5
                  }}
                >
                  <CartesianGrid
                    stroke={COLORS.grid}
                    strokeDasharray="3 4"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="pose"
                    tick={{
                      fill: COLORS.muted,
                      fontSize: 10
                    }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                    height={60}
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

                  <Tooltip contentStyle={tooltipStyle} />

                  <Legend
                    wrapperStyle={{
                      fontSize: 11,
                      color: COLORS.muted
                    }}
                  />

                  <Bar
                    dataKey="averageAccuracy"
                    name="Average score"
                    fill={COLORS.blue}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={30}
                  />

                  <Bar
                    dataKey="bestAccuracy"
                    name="Peak score"
                    fill={COLORS.green}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={30}
                  />

                </BarChart>
              </ResponsiveContainer>
            )}

          </div>
        </div>
      </section>

      {/* ATTEMPTS TABLE */}
      <section className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] px-5 py-5 sm:px-6">

          <div>
            <h2 className="text-base font-bold text-[#17263E]">
              Individual attempts
            </h2>

            <p className="mt-1 text-xs text-[#758296]">
              Detailed history of your recorded yoga holds
            </p>
          </div>

          <span className="rounded-md bg-[#EDF2F8] px-3 py-1.5 text-xs font-semibold text-[#243B60]">
            {loading
              ? 'Loading'
              : `${attemptsWithImprovement.length} attempts`}
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-48 items-center justify-center text-sm text-[#758296]">
            Loading attempt records...
          </div>
        ) : attemptsWithImprovement.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center p-8 text-center">
            <Target
              size={26}
              className="mb-3 text-[#98A3B3]"
            />

            <p className="text-sm font-medium text-[#243247]">
              No attempts found
            </p>

            <p className="mt-1 text-xs text-[#758296]">
              Try selecting another pose or complete a practice.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[950px] border-collapse text-left">

              <thead className="bg-[#F9FAFC]">
                <tr className="border-b border-[#E3E8EF] text-[11px] font-semibold uppercase tracking-wide text-[#8995A5]">

                  <th className="px-4 py-3">
                    Attempt
                  </th>

                  <th className="px-4 py-3">
                    Yoga pose
                  </th>

                  <th className="px-4 py-3">
                    Date & time
                  </th>

                  <th className="px-4 py-3">
                    Hold
                  </th>

                  <th className="px-4 py-3">
                    Avg. score
                  </th>

                  <th className="px-4 py-3">
                    Peak score
                  </th>

                  <th className="px-4 py-3">
                    Confidence
                  </th>

                  <th className="px-4 py-3">
                    Change
                  </th>

                </tr>
              </thead>

              <tbody className="divide-y divide-[#EEF1F5]">

                {attemptsWithImprovement.map(
                  (attempt, index) => {
                    const delta =
                      attempt.improvementPercent;

                    return (
                      <tr
                        key={attempt.attemptId || index}
                        className="transition-colors hover:bg-[#FAFBFD]"
                      >

                        <td className="px-4 py-4 text-xs font-semibold text-[#416B9C]">
                          #{attempt.attemptNumber || attempt.index}
                        </td>

                        <td className="px-4 py-4 text-xs font-semibold text-[#243247]">
                          {attempt.poseName || 'Yoga pose'}
                        </td>

                        <td className="px-4 py-4 text-xs text-[#758296]">
                          {formatDate(attempt.startTimestamp)}
                        </td>

                        <td className="px-4 py-4 text-xs font-medium text-[#52647D]">
                          {formatDuration(attempt.holdDuration)}
                        </td>

                        <td className="px-4 py-4 text-xs font-bold text-[#243B60]">
                          {formatScore(attempt.averageAccuracy)}
                        </td>

                        <td className="px-4 py-4 text-xs font-medium text-[#52647D]">
                          {formatScore(attempt.maxAccuracy)}
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-flex rounded-md bg-[#EDF2F8] px-2.5 py-1 text-[11px] font-semibold capitalize text-[#52647D]">
                            {attempt.confidenceSummary || 'Not recorded'}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-xs font-semibold">

                          {delta === null ? (
                            <span className="text-[#98A3B3]">
                              —
                            </span>
                          ) : delta > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[#28866D]">
                              <ArrowUpRight size={15} />
                              +{Number(delta.toFixed(1))} pts
                            </span>
                          ) : delta < 0 ? (
                            <span className="inline-flex items-center gap-1 text-[#B77930]">
                              <ArrowDownRight size={15} />
                              {Number(delta.toFixed(1))} pts
                            </span>
                          ) : (
                            <span className="text-[#758296]">
                              No change
                            </span>
                          )}

                        </td>
                      </tr>
                    );
                  }
                )}

              </tbody>
            </table>

          </div>
        )}
      </section>

      <p className="text-xs leading-relaxed text-[#8995A5]">
        Form scores are generated by Zenith's posture evaluation
        system and are not medical assessments. Score changes
        are shown in percentage points.
      </p>

    </div>
  );
}
