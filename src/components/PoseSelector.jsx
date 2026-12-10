
import React from 'react';

import { YOGA_POSES } from '../data/poses';

import {
  Target,
  Clock3,
  ChevronRight,
  Check,
  Layers3
} from 'lucide-react';

/* ==========================================
   POSE CARD
========================================== */

function PoseCard({
  pose,
  isSelected,
  onSelect
}) {
  const isBeginner =
    pose.difficulty === 'Beginner';

  const checkpointCount =
    Array.isArray(pose.criteria)
      ? pose.criteria.length
      : 0;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`group relative flex h-full min-w-0 flex-col rounded-lg border p-3.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#416B9C] focus-visible:ring-offset-2 ${
        isSelected
          ? 'border-[#9DB5D0] bg-[#EDF2F8]'
          : 'border-[#E3E8EF] bg-white hover:border-[#C5D3E3] hover:bg-[#FAFBFD]'
      }`}
    >

      {/* TOP ROW */}
      <div className="flex w-full items-center justify-between gap-2">

        {/* DIFFICULTY */}
        <span
          className={`inline-flex max-w-full items-center rounded-md px-2 py-1 text-[10px] font-semibold ${
            isBeginner
              ? 'bg-[#E9F4EE] text-[#28866D]'
              : 'bg-[#F2F4F8] text-[#64748B]'
          }`}
        >
          {pose.difficulty || 'General'}
        </span>

        {/* SELECTED INDICATOR */}
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
            isSelected
              ? 'border-[#243B60] bg-[#243B60] text-white'
              : 'border-[#D5DDE7] bg-white text-transparent'
          }`}
        >
          {isSelected && <Check size={12} />}
        </span>

      </div>

      {/* POSE INFORMATION */}
      <div className="mt-4 min-w-0 flex-1">

        <h4
          className={`text-sm font-bold leading-snug tracking-tight ${
            isSelected
              ? 'text-[#243B60]'
              : 'text-[#243247]'
          }`}
        >
          {pose.name}
        </h4>

        {pose.sanskritName && (
          <p className="mt-1 break-words font-serif text-xs italic leading-relaxed text-[#758296]">
            {pose.sanskritName}
          </p>
        )}

        {pose.category && (
          <p className="mt-3 text-[11px] leading-relaxed text-[#8995A5]">
            {pose.category}
          </p>
        )}

      </div>

      {/* HOLD TIME */}
      <div className="mt-4 flex items-center gap-1.5 text-xs text-[#64748B]">

        <Clock3
          size={13}
          className="shrink-0 text-[#71849C]"
        />

        <span>
          {pose.targetHoldTime ?? '—'} sec hold
        </span>

      </div>

      {/* FOOTER */}
      <div className="mt-3 flex w-full items-center justify-between gap-2 border-t border-[#E0E7EF] pt-3">

        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#758296]">

          <Target
            size={13}
            className="shrink-0 text-[#71849C]"
          />

          {checkpointCount} checkpoints

        </span>

        <ChevronRight
          size={15}
          className={`shrink-0 transition-transform ${
            isSelected
              ? 'translate-x-0.5 text-[#243B60]'
              : 'text-[#A2ADBB] group-hover:translate-x-0.5 group-hover:text-[#416B9C]'
          }`}
        />

      </div>

    </button>
  );
}

/* ==========================================
   MAIN POSE SELECTOR
========================================== */

export default function PoseSelector({
  activePoseId,
  onSelectPose
}) {
  const selectedPose = YOGA_POSES.find(
    pose => pose.id === activePoseId
  );

  return (
    <div className="w-full space-y-4">

      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-3">

        <div>

          <div className="flex items-center gap-2">

            <Layers3
              size={16}
              className="text-[#416B9C]"
            />

            <h3 className="text-sm font-bold tracking-tight text-[#17263E]">
              Yoga pose library
            </h3>

          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-[#758296]">
            Select an asana to begin real-time posture guidance.
          </p>

        </div>

        <span className="rounded-md border border-[#E3E8EF] bg-[#F9FAFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#64748B]">
          {YOGA_POSES.length} poses
        </span>

      </div>

      {/* POSE GRID */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">

        {YOGA_POSES.map(pose => (
          <PoseCard
            key={pose.id}
            pose={pose}
            isSelected={
              pose.id === activePoseId
            }
            onSelect={() =>
              onSelectPose?.(pose.id)
            }
          />
        ))}

      </div>

      {/* SELECTED POSE SUMMARY */}
      {selectedPose && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D8E3EF] bg-[#F7FAFD] px-4 py-3">

          <div className="flex min-w-0 items-center gap-3">

            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E7EFF8] text-[#416B9C]">
              <Check size={17} />
            </span>

            <div className="min-w-0">

              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8995A5]">
                Selected pose
              </p>

              <p className="mt-0.5 text-sm font-bold text-[#243B60]">
                {selectedPose.name}
              </p>

            </div>

          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">

            <span className="inline-flex items-center gap-1.5">
              <Clock3 size={13} />
              {selectedPose.targetHoldTime ?? '—'} sec
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Target size={13} />
              {Array.isArray(selectedPose.criteria)
                ? selectedPose.criteria.length
                : 0}{' '}
              checkpoints
            </span>

          </div>

        </div>
      )}

    </div>
  );
}
