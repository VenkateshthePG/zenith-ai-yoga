
import React, { useMemo, useState } from 'react';

import { YOGA_POSES } from '../data/poses';

import {
  BookOpen,
  Search,
  SlidersHorizontal,
  Target,
  Clock3,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  RotateCcw,
  Layers3
} from 'lucide-react';

/* ==========================================
   HELPER COMPONENTS
========================================== */

function DifficultyBadge({ difficulty }) {
  const isBeginner =
    difficulty?.toLowerCase() === 'beginner';

  return (
    <span
      className={`inline-flex items-center rounded-md px-2.5 py-1 text-[10px] font-semibold ${
        isBeginner
          ? 'bg-[#E9F4EE] text-[#28866D]'
          : 'bg-[#EDF2F8] text-[#416B9C]'
      }`}
    >
      {difficulty || 'General'}
    </span>
  );
}

function SectionHeading({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={14} className="text-[#71849C]" />

      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
        {children}
      </h4>
    </div>
  );
}

function formatTargetAngle(angle) {
  if (
    angle === null ||
    angle === undefined ||
    angle === ''
  ) {
    return 'Adaptive';
  }

  if (typeof angle === 'number') {
    return `${angle}°`;
  }

  const text = String(angle);

  return text.includes('°')
    ? text
    : `${text}°`;
}

/* ==========================================
   POSE CARD
========================================== */

function PoseLibraryCard({
  pose,
  onSelectAndPractice
}) {
  const [showAllSteps, setShowAllSteps] =
    useState(false);

  const [showAllCriteria, setShowAllCriteria] =
    useState(false);

  const instructions = Array.isArray(
    pose.instructions
  )
    ? pose.instructions
    : [];

  const criteria = Array.isArray(pose.criteria)
    ? pose.criteria
    : [];

  const visibleInstructions = showAllSteps
    ? instructions
    : instructions.slice(0, 3);

  const visibleCriteria = showAllCriteria
    ? criteria
    : criteria.slice(0, 4);

  const hasMoreSteps = instructions.length > 3;
  const hasMoreCriteria = criteria.length > 4;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[#E3E8EF] bg-white transition-colors hover:border-[#CBD6E3]">

      {/* CARD CONTENT */}
      <div className="flex-1 space-y-5 p-5 sm:p-6">

        {/* HEADER */}
        <div className="space-y-3">

          <div className="flex flex-wrap items-center justify-between gap-2">

            <DifficultyBadge
              difficulty={pose.difficulty}
            />

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Clock3 size={14} />
              {pose.targetHoldTime ?? '—'} sec
            </span>

          </div>

          <div>
            <h3 className="text-lg font-bold tracking-tight text-[#17263E]">
              {pose.name}
            </h3>

            {pose.sanskritName && (
              <p className="mt-1 font-serif text-sm italic text-[#71849C]">
                {pose.sanskritName}
              </p>
            )}
          </div>

          {pose.category && (
            <span className="inline-flex rounded-md border border-[#E3E8EF] bg-[#F9FAFC] px-2.5 py-1 text-[11px] font-medium text-[#64748B]">
              {pose.category}
            </span>
          )}

        </div>

        {/* SUMMARY */}
        {pose.summary && (
          <p className="text-xs leading-6 text-[#64748B]">
            {pose.summary}
          </p>
        )}

        {/* INSTRUCTIONS */}
        <section className="space-y-3 border-t border-[#E8ECF2] pt-4">

          <SectionHeading icon={CheckCircle2}>
            Alignment steps
          </SectionHeading>

          {instructions.length > 0 ? (
            <>
              <ol className="space-y-3">
                {visibleInstructions.map(
                  (step, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#EDF2F8] text-[10px] font-bold text-[#416B9C]">
                        {index + 1}
                      </span>

                      <p className="text-xs leading-relaxed text-[#52647D]">
                        {step}
                      </p>
                    </li>
                  )
                )}
              </ol>

              {hasMoreSteps && (
                <button
                  type="button"
                  onClick={() =>
                    setShowAllSteps(prev => !prev)
                  }
                  aria-expanded={showAllSteps}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#416B9C] hover:text-[#243B60]"
                >
                  {showAllSteps
                    ? 'Show fewer steps'
                    : `View all ${instructions.length} steps`}

                  {showAllSteps ? (
                    <ChevronUp size={14} />
                  ) : (
                    <ChevronDown size={14} />
                  )}
                </button>
              )}
            </>
          ) : (
            <p className="text-xs text-[#8995A5]">
              No alignment instructions available.
            </p>
          )}

        </section>

        {/* TARGET ANGLES */}
        <section className="space-y-3 border-t border-[#E8ECF2] pt-4">

          <div className="flex items-center justify-between gap-2">
            <SectionHeading icon={Target}>
              Alignment checkpoints
            </SectionHeading>

            <span className="rounded-md bg-[#F1F4F8] px-2 py-1 text-[10px] font-semibold text-[#64748B]">
              {criteria.length} total
            </span>
          </div>

          {criteria.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">

                {visibleCriteria.map((criterion, index) => (
                  <div
                    key={criterion.id || index}
                    className="rounded-lg border border-[#E3E8EF] bg-[#FAFBFD] p-3"
                  >

                    <p className="text-[11px] leading-relaxed text-[#758296]">
                      {criterion.label}
                    </p>

                    <p className="mt-1 font-mono text-sm font-bold text-[#243B60]">
                      {formatTargetAngle(
                        criterion.idealAngle
                      )}
                    </p>

                  </div>
                ))}

              </div>

              {hasMoreCriteria && (
                <button
                  type="button"
                  onClick={() =>
                    setShowAllCriteria(prev => !prev)
                  }
                  aria-expanded={showAllCriteria}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#416B9C] hover:text-[#243B60]"
                >
                  {showAllCriteria
                    ? 'Show fewer checkpoints'
                    : `View all ${criteria.length} checkpoints`}

                  {showAllCriteria ? (
                    <ChevronUp size={14} />
                  ) : (
                    <ChevronDown size={14} />
                  )}
                </button>
              )}
            </>
          ) : (
            <p className="text-xs text-[#8995A5]">
              No checkpoint data available.
            </p>
          )}

        </section>

      </div>

      {/* PRACTICE BUTTON */}
      <div className="border-t border-[#E8ECF2] bg-[#FCFDFE] p-4 sm:px-6">

        <button
          type="button"
          onClick={() =>
            onSelectAndPractice?.(pose.id)
          }
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#243B60] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#17263E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#416B9C] focus-visible:ring-offset-2"
        >
          Practice in AI Trainer
          <ArrowRight size={15} />
        </button>

      </div>

    </article>
  );
}

/* ==========================================
   MAIN POSE LIBRARY
========================================== */

export default function PoseLibraryView({
  onSelectAndPractice
}) {
  const [searchQuery, setSearchQuery] =
    useState('');

  const [difficultyFilter, setDifficultyFilter] =
    useState('all');

  const [categoryFilter, setCategoryFilter] =
    useState('all');

  const difficulties = useMemo(
    () => [
      ...new Set(
        YOGA_POSES
          .map(pose => pose.difficulty)
          .filter(Boolean)
      )
    ],
    []
  );

  const categories = useMemo(
    () => [
      ...new Set(
        YOGA_POSES
          .map(pose => pose.category)
          .filter(Boolean)
      )
    ],
    []
  );

  const filteredPoses = useMemo(() => {
    const query = searchQuery
      .trim()
      .toLowerCase();

    return YOGA_POSES.filter(pose => {
      const searchableText = [
        pose.name,
        pose.sanskritName,
        pose.category,
        pose.summary
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch =
        !query || searchableText.includes(query);

      const matchesDifficulty =
        difficultyFilter === 'all' ||
        pose.difficulty === difficultyFilter;

      const matchesCategory =
        categoryFilter === 'all' ||
        pose.category === categoryFilter;

      return (
        matchesSearch &&
        matchesDifficulty &&
        matchesCategory
      );
    });
  }, [
    searchQuery,
    difficultyFilter,
    categoryFilter
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setDifficultyFilter('all');
    setCategoryFilter('all');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    difficultyFilter !== 'all' ||
    categoryFilter !== 'all';

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>
          <div className="mb-2 flex items-center gap-2">

            <BookOpen
              size={19}
              className="text-[#416B9C]"
            />

            <span className="text-[11px] font-bold uppercase tracking-wider text-[#758296]">
              Explore & learn
            </span>

          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#17263E] sm:text-3xl">
            Yoga Pose Library
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#758296]">
            Explore yoga postures, learn alignment
            fundamentals, and review the checkpoints
            used by your AI trainer.
          </p>

        </div>

        {/* TOTAL POSES */}
        <div className="flex items-center gap-3 rounded-xl border border-[#E3E8EF] bg-white px-4 py-3">

          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EDF2F8] text-[#416B9C]">
            <Layers3 size={19} />
          </div>

          <div>
            <p className="text-xl font-bold text-[#243B60]">
              {YOGA_POSES.length}
            </p>

            <p className="text-[11px] text-[#758296]">
              Available poses
            </p>
          </div>

        </div>

      </div>

      {/* SEARCH & FILTERS */}
      <div className="rounded-xl border border-[#E3E8EF] bg-white p-4 sm:p-5">

        <div className="mb-4 flex items-center gap-2">

          <SlidersHorizontal
            size={16}
            className="text-[#416B9C]"
          />

          <h2 className="text-sm font-bold text-[#243247]">
            Find a pose
          </h2>

        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">

          {/* SEARCH */}
          <div className="relative">

            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8995A5]"
            />

            <input
              type="search"
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
              placeholder="Search by pose name or category..."
              aria-label="Search yoga poses"
              className="h-11 w-full rounded-lg border border-[#DCE3EC] bg-white pl-10 pr-3 text-xs text-[#243247] outline-none transition-colors placeholder:text-[#A2ADBB] focus:border-[#416B9C] focus:ring-2 focus:ring-[#416B9C]/10"
            />

          </div>

          {/* DIFFICULTY FILTER */}
          <select
            value={difficultyFilter}
            onChange={(event) =>
              setDifficultyFilter(event.target.value)
            }
            aria-label="Filter by difficulty"
            className="h-11 w-full rounded-lg border border-[#DCE3EC] bg-white px-3 text-xs text-[#52647D] outline-none focus:border-[#416B9C]"
          >
            <option value="all">
              All difficulties
            </option>

            {difficulties.map(difficulty => (
              <option
                key={difficulty}
                value={difficulty}
              >
                {difficulty}
              </option>
            ))}
          </select>

          {/* CATEGORY FILTER */}
          <select
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value)
            }
            aria-label="Filter by category"
            className="h-11 w-full rounded-lg border border-[#DCE3EC] bg-white px-3 text-xs text-[#52647D] outline-none focus:border-[#416B9C]"
          >
            <option value="all">
              All categories
            </option>

            {categories.map(category => (
              <option
                key={category}
                value={category}
              >
                {category}
              </option>
            ))}
          </select>

        </div>

        {/* FILTER STATUS */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8ECF2] pt-3">

          <p className="text-xs text-[#758296]">
            Showing{' '}
            <span className="font-bold text-[#243B60]">
              {filteredPoses.length}
            </span>{' '}
            of {YOGA_POSES.length} poses
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#416B9C] hover:text-[#243B60]"
            >
              <RotateCcw size={13} />
              Clear filters
            </button>
          )}

        </div>

      </div>

      {/* POSE GRID */}
      {filteredPoses.length > 0 ? (
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">

          {filteredPoses.map(pose => (
            <PoseLibraryCard
              key={pose.id}
              pose={pose}
              onSelectAndPractice={
                onSelectAndPractice
              }
            />
          ))}

        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[#DCE3EC] bg-white px-6 py-14 text-center">

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#EDF2F8] text-[#416B9C]">
            <Search size={22} />
          </div>

          <h3 className="mt-4 text-sm font-bold text-[#243247]">
            No matching poses
          </h3>

          <p className="mt-2 text-xs text-[#758296]">
            Try another search term or adjust your filters.
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#DCE3EC] bg-white px-4 py-2 text-xs font-semibold text-[#416B9C] hover:bg-[#F5F7FA]"
          >
            <RotateCcw size={14} />
            Reset filters
          </button>

        </div>
      )}

      {/* LIBRARY FOOTER */}
      <div className="rounded-lg border border-[#DCE6F0] bg-[#F7FAFD] px-4 py-3">

        <p className="text-xs leading-relaxed text-[#64748B]">
          <span className="font-semibold text-[#243B60]">
            About alignment checkpoints:
          </span>{' '}
          Target angles are reference measurements used
          by the trainer. They are not universal
          requirements, and comfortable alignment may
          vary between individuals.
        </p>

      </div>

    </div>
  );
}
