
import React from 'react';

import {
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Activity,
  ShieldAlert,
  ScanLine
} from 'lucide-react';

/* ==========================================
   HELPERS
========================================== */

function getValidScore(evaluation) {
  if (
    !evaluation ||
    evaluation.isScorable !== true
  ) {
    return null;
  }

  const score = Number(evaluation.score);

  return Number.isFinite(score) &&
    score >= 0 &&
    score <= 100
    ? score
    : null;
}

function formatAngle(value) {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return '—';
  }

  const angle = Number(value);

  return Number.isFinite(angle)
    ? `${Math.round(angle)}°`
    : '—';
}

/* ==========================================
   POSTURE CHECKPOINT
========================================== */

function CheckpointCard({ item }) {
  const isGood = item.status === 'good';

  const statusLabel = isGood
    ? 'Aligned'
    : 'Needs adjustment';

  return (
    <div
      className={`rounded-lg border p-3.5 transition-colors ${
        isGood
          ? 'border-[#D9E9E1] bg-[#F8FBF9]'
          : 'border-[#EADFCB] bg-[#FFFCF7]'
      }`}
    >
      {/* CHECKPOINT HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-2">

        <div className="flex min-w-0 items-start gap-2.5">

          <span
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
              isGood
                ? 'bg-[#E5F3EB] text-[#28866D]'
                : 'bg-[#FFF1D9] text-[#B77930]'
            }`}
          >
            {isGood ? (
              <CheckCircle2 size={15} />
            ) : (
              <AlertTriangle size={15} />
            )}
          </span>

          <div className="min-w-0">

            <p className="text-xs font-semibold leading-relaxed text-[#243247]">
              {item.label || 'Posture checkpoint'}
            </p>

            <p
              className={`mt-0.5 text-[11px] font-medium ${
                isGood
                  ? 'text-[#28866D]'
                  : 'text-[#B77930]'
              }`}
            >
              {statusLabel}
            </p>

          </div>

        </div>

      </div>

      {/* ANGLE COMPARISON */}
      <div className="mt-3 grid grid-cols-2 gap-2">

        <div className="rounded-md border border-[#E3E8EF] bg-white px-3 py-2">

          <p className="text-[10px] font-medium text-[#8995A5]">
            CURRENT
          </p>

          <p className="mt-1 font-mono text-sm font-bold text-[#243B60]">
            {formatAngle(item.currentAngle)}
          </p>

        </div>

        <div className="rounded-md border border-[#E3E8EF] bg-white px-3 py-2">

          <p className="text-[10px] font-medium text-[#8995A5]">
            TARGET
          </p>

          <p className="mt-1 font-mono text-sm font-bold text-[#52647D]">
            {formatAngle(item.idealAngle)}
          </p>

        </div>

      </div>

      {/* CORRECTIVE FEEDBACK */}
      {item.feedback && (
        <div className="mt-3 flex items-start gap-2 border-t border-[#E3E8EF] pt-3">

          <ArrowRight
            size={14}
            className={`mt-0.5 shrink-0 ${
              isGood
                ? 'text-[#28866D]'
                : 'text-[#B77930]'
            }`}
          />

          <p className="text-xs leading-relaxed text-[#52647D]">
            {item.feedback}
          </p>

        </div>
      )}

    </div>
  );
}

/* ==========================================
   MAIN COMPONENT
========================================== */

export default function PostureFeedbackPanel({
  pose,
  evaluation
}) {
  const criteriaResults = Array.isArray(
    evaluation?.criteriaResults
  )
    ? evaluation.criteriaResults
    : [];

  const score = getValidScore(evaluation);

  const alignedCount = criteriaResults.filter(
    item => item.status === 'good'
  ).length;

  const totalCount = criteriaResults.length;

  const scoreColor =
    score === null
      ? 'text-[#758296]'
      : score >= 82
        ? 'text-[#28866D]'
        : score >= 65
          ? 'text-[#416B9C]'
          : 'text-[#B77930]';

  return (
    <div className="space-y-5">

      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="flex min-w-0 items-start gap-3">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF2F8] text-[#416B9C]">
            <Activity size={18} />
          </div>

          <div className="min-w-0">

            <h3 className="text-sm font-bold leading-relaxed text-[#17263E]">
              Biomechanical analysis
            </h3>

            <p className="mt-1 text-xs leading-relaxed text-[#758296]">
              Checkpoints for{' '}
              <span className="font-semibold text-[#52647D]">
                {pose?.name || 'selected posture'}
              </span>
            </p>

          </div>

        </div>

        {/* SIMILARITY SCORE */}
        <div className="rounded-lg border border-[#E3E8EF] bg-[#F9FAFC] px-3 py-2">

          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8995A5]">
            Similarity
          </p>

          <p
            className={`mt-1 font-mono text-xl font-bold ${scoreColor}`}
          >
            {score === null
              ? '—'
              : `${Math.round(score)}%`}
          </p>

        </div>

      </div>

      {/* CHECKPOINT SUMMARY */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#E3E8EF] py-3">

        <div className="flex items-center gap-2">
          <ScanLine
            size={15}
            className="text-[#416B9C]"
          />

          <span className="text-xs font-semibold text-[#243247]">
            Posture checkpoints
          </span>
        </div>

        <span className="rounded-md bg-[#EDF2F8] px-2.5 py-1 text-[11px] font-semibold text-[#52647D]">
          {totalCount === 0
            ? 'Waiting for detection'
            : `${alignedCount} of ${totalCount} aligned`}
        </span>

      </div>

      {/* CRITERIA BREAKDOWN */}
      <div className="space-y-2.5">

        {criteriaResults.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] px-4 py-8 text-center">

            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF2F8] text-[#758BA7]">
              <ScanLine size={22} />
            </div>

            <p className="mt-3 text-sm font-semibold text-[#243247]">
              Waiting for posture data
            </p>

            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#758296]">
              Start the camera or simulator to inspect
              live posture checkpoints.
            </p>

          </div>
        ) : (
          criteriaResults.map((item, index) => (
            <CheckpointCard
              key={item.id || index}
              item={item}
            />
          ))
        )}

      </div>

      {/* SAFETY NOTICE */}
      <div className="flex items-start gap-2.5 rounded-lg border border-[#EADFCB] bg-[#FFFAF1] p-3.5">

        <ShieldAlert
          size={17}
          className="mt-0.5 shrink-0 text-[#B77930]"
        />

        <div>
          <p className="text-xs font-semibold text-[#92682E]">
            Practice safely
          </p>

          <p className="mt-1 text-[11px] leading-relaxed text-[#927146]">
            Posture scores are non-medical estimates.
            Avoid forcing a position and stop if you
            experience sharp pain or discomfort.
          </p>
        </div>

      </div>

    </div>
  );
}
