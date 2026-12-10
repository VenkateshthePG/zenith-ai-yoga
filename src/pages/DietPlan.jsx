
import React, { useState, useEffect, useMemo } from 'react';

import {
  Utensils,
  Droplets,
  CalendarDays,
  RefreshCw,
  Check,
  ChevronRight,
  Save,
  CheckCircle2,
  AlertCircle,
  X,
  Leaf,
  SlidersHorizontal,
  Info,
  Minus,
  Plus
} from 'lucide-react';

import {
  MEAL_DATABASE,
  DAYS_OF_WEEK,
  generateDefaultWeeklyPlan
} from '../data/mealOptions';

import {
  saveDietPreferences,
  fetchDietPreferences
} from '../services/firebase';

import { useAuth } from '../hooks/useAuth';

/* ==========================================
   OPTIONS
========================================== */

const DIET_OPTIONS = [
  {
    id: 'all',
    label: 'All whole foods',
    description: 'Explore all available meals'
  },
  {
    id: 'vegetarian',
    label: 'Vegetarian',
    description: 'Meals without meat or fish'
  },
  {
    id: 'non-vegetarian',
    label: 'Includes meat & fish',
    description: 'A mixed selection of meals'
  }
];

const ALLERGY_OPTIONS = [
  { id: 'gluten', label: 'Gluten' },
  { id: 'dairy', label: 'Dairy' },
  { id: 'peanuts', label: 'Peanuts' },
  { id: 'nuts', label: 'Tree nuts' }
];

const MEAL_TYPES = [
  {
    key: 'breakfast',
    label: 'Breakfast',
    time: 'Morning',
    number: '01'
  },
  {
    key: 'lunch',
    label: 'Lunch',
    time: 'Afternoon',
    number: '02'
  },
  {
    key: 'snack',
    label: 'Snack',
    time: 'Between meals',
    number: '03'
  },
  {
    key: 'dinner',
    label: 'Dinner',
    time: 'Evening',
    number: '04'
  }
];

/* ==========================================
   HELPERS
========================================== */

function getNutritionTotal(plan, nutrient) {
  if (!plan) return 0;

  return MEAL_TYPES.reduce((sum, type) => {
    const value = Number(
      plan[type.key]?.nutrition?.[nutrient]
    );

    return sum + (
      Number.isFinite(value) ? value : 0
    );
  }, 0);
}

function NutritionItem({ label, value, unit }) {
  return (
    <div className="rounded-xl border border-[#E3E8EF] bg-white p-4">
      <p className="text-xs font-medium text-[#758296]">
        {label}
      </p>

      <p className="mt-2 text-xl font-bold tracking-tight text-[#243B60]">
        {Number(value.toFixed(1))}
        <span className="ml-1 text-xs font-normal text-[#8995A5]">
          {unit}
        </span>
      </p>
    </div>
  );
}

/* ==========================================
   MEAL CARD
========================================== */

function MealCard({
  type,
  meal,
  onSwap
}) {
  return (
    <article className="flex h-full flex-col justify-between rounded-xl border border-[#E3E8EF] bg-white p-5 transition-colors hover:border-[#C9D5E4]">

      <div>
        <div className="flex items-start justify-between gap-3">

          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#8995A5]">
              {type.number} / {type.time.toUpperCase()}
            </p>

            <h3 className="mt-1 text-sm font-bold text-[#243247]">
              {type.label}
            </h3>
          </div>

          <button
            type="button"
            onClick={onSwap}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#E3E8EF] px-3 py-2 text-xs font-semibold text-[#416B9C] transition-colors hover:bg-[#EDF2F8]"
          >
            <RefreshCw size={13} />
            Swap meal
          </button>

        </div>

        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-2">

            <h4 className="text-base font-bold text-[#17263E]">
              {meal?.name || 'Meal not selected'}
            </h4>

            {meal?.isIndianOption && (
              <span className="rounded-md bg-[#F5F0E8] px-2 py-1 text-[10px] font-semibold text-[#927146]">
                Indian classic
              </span>
            )}

          </div>

          <p className="mt-2 text-sm leading-relaxed text-[#758296]">
            {meal?.description || 'Choose a meal to view its details.'}
          </p>
        </div>

        {meal?.nutrition && (
          <div className="mt-5 flex flex-wrap gap-2">

            <span className="rounded-md bg-[#F2F5F9] px-2.5 py-1.5 text-[11px] text-[#52647D]">
              {meal.nutrition.calories} kcal
            </span>

            <span className="rounded-md bg-[#F2F5F9] px-2.5 py-1.5 text-[11px] text-[#52647D]">
              {meal.nutrition.protein}g protein
            </span>

            <span className="rounded-md bg-[#F2F5F9] px-2.5 py-1.5 text-[11px] text-[#52647D]">
              {meal.nutrition.carbs}g carbs
            </span>

            <span className="rounded-md bg-[#F2F5F9] px-2.5 py-1.5 text-[11px] text-[#52647D]">
              {meal.nutrition.fat}g fat
            </span>

          </div>
        )}

        {Array.isArray(meal?.ingredients) &&
          meal.ingredients.length > 0 && (
            <div className="mt-5 border-t border-[#EEF1F5] pt-4">

              <p className="text-[11px] font-semibold text-[#8995A5]">
                INGREDIENTS
              </p>

              <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                {meal.ingredients.join(', ')}
              </p>

            </div>
          )}
      </div>

      {meal?.healthBenefits && (
        <div className="mt-5 flex items-start gap-2 rounded-lg bg-[#F4F8F6] p-3">

          <Leaf
            size={15}
            className="mt-0.5 shrink-0 text-[#28866D]"
          />

          <p className="text-xs leading-relaxed text-[#527566]">
            {meal.healthBenefits}
          </p>

        </div>
      )}

    </article>
  );
}

/* ==========================================
   MAIN DIET PLAN COMPONENT
========================================== */

export default function DietPlan() {
  const { user } = useAuth();
  const userId = user?.uid;

  const [dietPreference, setDietPreference] =
    useState('all');

  const [selectedAllergies, setSelectedAllergies] =
    useState([]);

  const [selectedDayIndex, setSelectedDayIndex] =
    useState(0);

  const [weeklyPlan, setWeeklyPlan] = useState(
    () => generateDefaultWeeklyPlan('all', [])
  );

  const [swapModalOpen, setSwapModalOpen] =
    useState(false);

  const [swapTarget, setSwapTarget] =
    useState(null);

  const [saveStatus, setSaveStatus] =
    useState('');

  const [loadError, setLoadError] =
    useState('');

  const [loading, setLoading] =
    useState(true);

  const [waterGlasses, setWaterGlasses] =
    useState(6);

  const [waterTargetLiters, setWaterTargetLiters] =
    useState(2.5);

  /* ==========================================
     LOAD FIREBASE PREFERENCES
  ========================================== */

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setLoadError('');
    setSaveStatus('');

    setDietPreference('all');
    setSelectedAllergies([]);
    setWeeklyPlan(
      generateDefaultWeeklyPlan('all', [])
    );

    async function loadPreferences() {
      if (!userId) {
        if (!cancelled) setLoading(false);
        return;
      }

      try {
        const saved =
          await fetchDietPreferences(userId);

        if (cancelled || !saved) return;

        const preference =
          saved.dietaryPreference || 'all';

        const allergies =
          Array.isArray(saved.allergies)
            ? saved.allergies
            : [];

        setDietPreference(preference);
        setSelectedAllergies(allergies);

        if (
          Array.isArray(saved.weeklyPlan) &&
          saved.weeklyPlan.length === 7
        ) {
          setWeeklyPlan(saved.weeklyPlan);
        } else {
          setWeeklyPlan(
            generateDefaultWeeklyPlan(
              preference,
              allergies
            )
          );
        }

        const savedTarget =
          Number(saved.waterTargetLiters);

        if (
          Number.isFinite(savedTarget) &&
          savedTarget > 0
        ) {
          setWaterTargetLiters(savedTarget);
        }

      } catch (error) {
        console.error(
          'Error loading diet preferences:',
          error
        );

        if (!cancelled) {
          setLoadError(
            'Could not load your saved plan. A default plan is shown.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPreferences();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  /* ==========================================
     DIETARY PREFERENCE
  ========================================== */

  const handlePreferenceChange = newPreference => {
    setDietPreference(newPreference);

    setWeeklyPlan(
      generateDefaultWeeklyPlan(
        newPreference,
        selectedAllergies
      )
    );

    setSaveStatus('');
  };

  /* ==========================================
     ALLERGY FILTERS
  ========================================== */

  const toggleAllergy = allergyKey => {
    const updated = selectedAllergies.includes(
      allergyKey
    )
      ? selectedAllergies.filter(
          item => item !== allergyKey
        )
      : [...selectedAllergies, allergyKey];

    setSelectedAllergies(updated);

    setWeeklyPlan(
      generateDefaultWeeklyPlan(
        dietPreference,
        updated
      )
    );

    setSaveStatus('');
  };

  /* ==========================================
     SAVE PLAN TO FIREBASE
  ========================================== */

  const handleSavePlan = async () => {
    if (!userId) {
      setSaveStatus('error');
      return;
    }

    if (saveStatus === 'saving') return;

    setSaveStatus('saving');

    try {
      await saveDietPreferences(userId, {
        userId,
        dietaryPreference: dietPreference,
        allergies: selectedAllergies,
        weeklyPlan,
        waterTargetLiters
      });

      setSaveStatus('saved');
    } catch (error) {
      console.error('Error saving diet plan:', error);
      setSaveStatus('error');
    }
  };

  /* ==========================================
     MEAL SWAPPING
  ========================================== */

  const openSwapModal = (dayIndex, mealType) => {
    setSwapTarget({
      dayIndex,
      mealType
    });

    setSwapModalOpen(true);
  };

  const closeSwapModal = () => {
    setSwapModalOpen(false);
    setSwapTarget(null);
  };

  const executeMealSwap = newMeal => {
    if (!swapTarget) return;

    const { dayIndex, mealType } = swapTarget;

    setWeeklyPlan(previous => {
      const updated = [...previous];

      updated[dayIndex] = {
        ...updated[dayIndex],
        [mealType]: newMeal
      };

      return updated;
    });

    setSaveStatus('');
    closeSwapModal();
  };

  /* ==========================================
     AVAILABLE SWAP OPTIONS
  ========================================== */

  const swapOptions = useMemo(() => {
    if (!swapTarget) return [];

    return MEAL_DATABASE.filter(meal => {
      if (
        meal.mealType !== swapTarget.mealType
      ) {
        return false;
      }

      if (
        dietPreference === 'vegetarian' &&
        meal.category !== 'vegetarian'
      ) {
        return false;
      }

      if (
        selectedAllergies.some(allergy =>
          meal.allergens?.includes(allergy)
        )
      ) {
        return false;
      }

      return true;
    });
  }, [
    swapTarget,
    dietPreference,
    selectedAllergies
  ]);

  /* ==========================================
     SELECTED DAY AND NUTRITION
  ========================================== */

  const currentDayPlan =
    weeklyPlan[selectedDayIndex] ||
    weeklyPlan[0] ||
    {};

  const nutrition = useMemo(() => ({
    calories: getNutritionTotal(
      currentDayPlan,
      'calories'
    ),

    protein: getNutritionTotal(
      currentDayPlan,
      'protein'
    ),

    carbs: getNutritionTotal(
      currentDayPlan,
      'carbs'
    ),

    fat: getNutritionTotal(
      currentDayPlan,
      'fat'
    )
  }), [currentDayPlan]);

  /* ==========================================
     HYDRATION
  ========================================== */

  const waterLiters = waterGlasses * 0.25;

  const hydrationProgress = Math.min(
    100,
    (waterLiters / waterTargetLiters) * 100
  );

  /* ==========================================
     RENDER
  ========================================== */

  return (
    <div className="space-y-6 pb-12">

      {/* PAGE HEADER */}
      <header className="flex flex-wrap items-start justify-between gap-4">

        <div>
          <p className="zenith-eyebrow mb-2">
            NUTRITION & WELLNESS
          </p>

          <h1 className="zenith-page-title">
            Diet plan
          </h1>

          <p className="zenith-page-subtitle">
            Organize balanced meals and personalize your weekly menu.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSavePlan}
          disabled={
            loading ||
            saveStatus === 'saving'
          }
          className="zenith-btn zenith-btn-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saveStatus === 'saved' ? (
            <>
              <CheckCircle2 size={16} />
              Plan saved
            </>
          ) : (
            <>
              <Save size={16} />
              {saveStatus === 'saving'
                ? 'Saving...'
                : 'Save weekly plan'}
            </>
          )}
        </button>

      </header>

      {/* STATUS MESSAGES */}
      {loading && (
        <div
          role="status"
          className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-3 text-sm text-[#758296]"
        >
          Loading your saved preferences...
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[#F2D1D4] bg-[#FFF4F4] p-4 text-sm text-[#B74750]"
        >
          <AlertCircle size={17} />
          {loadError}
        </div>
      )}

      {saveStatus === 'saved' && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-[#CDE8DB] bg-[#F4FAF7] p-3 text-sm text-[#28866D]"
        >
          <CheckCircle2 size={17} />
          Your weekly plan has been saved.
        </div>
      )}

      {saveStatus === 'error' && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[#F2D1D4] bg-[#FFF4F4] p-3 text-sm text-[#B74750]"
        >
          <AlertCircle size={17} />
          Could not save your plan. Please try again.
        </div>
      )}

      {/* PREFERENCES */}
      <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6">

        <div className="mb-5 flex items-center gap-2">
          <SlidersHorizontal
            size={18}
            className="text-[#416B9C]"
          />

          <div>
            <h2 className="text-base font-bold text-[#17263E]">
              Meal preferences
            </h2>

            <p className="mt-1 text-xs text-[#758296]">
              Customize the meals shown in your plan.
            </p>
          </div>
        </div>

        {/* DIET TYPE */}
        <div>
          <p className="mb-3 text-xs font-semibold text-[#52647D]">
            Dietary preference
          </p>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">

            {DIET_OPTIONS.map(option => {
              const selected =
                dietPreference === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() =>
                    handlePreferenceChange(option.id)
                  }
                  aria-pressed={selected}
                  className={`flex items-start gap-3 rounded-lg border p-3.5 text-left transition-colors ${
                    selected
                      ? 'border-[#A8BCD4] bg-[#EDF2F8]'
                      : 'border-[#E3E8EF] bg-white hover:bg-[#F9FAFC]'
                  }`}
                >

                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      selected
                        ? 'border-[#243B60] bg-[#243B60] text-white'
                        : 'border-[#C6CFDB]'
                    }`}
                  >
                    {selected && <Check size={11} />}
                  </span>

                  <span>
                    <span className="block text-sm font-semibold text-[#243247]">
                      {option.label}
                    </span>

                    <span className="mt-1 block text-xs leading-relaxed text-[#758296]">
                      {option.description}
                    </span>
                  </span>

                </button>
              );
            })}

          </div>
        </div>

        {/* ALLERGY FILTERS */}
        <div className="mt-6 border-t border-[#EEF1F5] pt-5">

          <p className="text-xs font-semibold text-[#52647D]">
            Ingredient exclusions
          </p>

          <p className="mb-3 mt-1 text-xs text-[#8995A5]">
            Select ingredients to exclude from generated meal options.
          </p>

          <div className="flex flex-wrap gap-2">

            {ALLERGY_OPTIONS.map(option => {
              const selected =
                selectedAllergies.includes(option.id);

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() =>
                    toggleAllergy(option.id)
                  }
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-[#A8BCD4] bg-[#EDF2F8] text-[#243B60]'
                      : 'border-[#E3E8EF] bg-white text-[#64748B] hover:bg-[#F9FAFC]'
                  }`}
                >

                  {selected ? (
                    <Check size={13} />
                  ) : (
                    <Plus size={13} />
                  )}

                  {option.label}

                </button>
              );
            })}

          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#F9FAFC] p-3">

            <Info
              size={15}
              className="mt-0.5 shrink-0 text-[#758296]"
            />

            <p className="text-xs leading-relaxed text-[#758296]">
              Ingredient filters depend on the meal database.
              Always verify ingredients and labels when managing allergies.
            </p>

          </div>
        </div>

      </section>

      {/* WEEKLY PLAN */}
      <section>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-base font-bold text-[#17263E]">
              Weekly meal plan
            </h2>

            <p className="mt-1 text-xs text-[#758296]">
              Select a day to review or change its meals.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 text-xs text-[#758296]">
            <CalendarDays size={15} />
            7-day plan
          </span>

        </div>

        {/* DAY TABS */}
        <div
          role="tablist"
          aria-label="Days of the week"
          className="flex gap-2 overflow-x-auto pb-2"
        >

          {DAYS_OF_WEEK.map((day, index) => {
            const selected =
              selectedDayIndex === index;

            return (
              <button
                key={day}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() =>
                  setSelectedDayIndex(index)
                }
                className={`shrink-0 rounded-lg border px-4 py-2.5 text-xs font-semibold transition-colors ${
                  selected
                    ? 'border-[#243B60] bg-[#243B60] text-white'
                    : 'border-[#E3E8EF] bg-white text-[#64748B] hover:bg-[#EDF2F8]'
                }`}
              >
                {day}
              </button>
            );
          })}

        </div>

        {/* NUTRITION SUMMARY */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">

          <NutritionItem
            label="Estimated energy"
            value={nutrition.calories}
            unit="kcal"
          />

          <NutritionItem
            label="Protein"
            value={nutrition.protein}
            unit="g"
          />

          <NutritionItem
            label="Carbohydrates"
            value={nutrition.carbs}
            unit="g"
          />

          <NutritionItem
            label="Fats"
            value={nutrition.fat}
            unit="g"
          />

        </div>

        {/* MEAL CARDS */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">

          {MEAL_TYPES.map(type => (
            <MealCard
              key={`${selectedDayIndex}-${type.key}`}
              type={type}
              meal={currentDayPlan[type.key]}
              onSwap={() =>
                openSwapModal(
                  selectedDayIndex,
                  type.key
                )
              }
            />
          ))}

        </div>

        <p className="mt-3 text-xs text-[#8995A5]">
          Nutrition values are estimates from the meal database,
          not personalized dietary requirements.
        </p>

      </section>

      {/* HYDRATION TRACKER */}
      <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6">

        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

          <div className="flex items-start gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDF2F8] text-[#416B9C]">
              <Droplets size={21} />
            </div>

            <div>
              <h2 className="text-base font-bold text-[#17263E]">
                Hydration tracker
              </h2>

              <p className="mt-1 max-w-md text-xs leading-relaxed text-[#758296]">
                A simple manual log for your water intake.
                Hydration needs vary with activity and weather.
              </p>
            </div>

          </div>

          <div className="flex items-center gap-3">

            <button
              type="button"
              onClick={() =>
                setWaterGlasses(previous =>
                  Math.max(0, previous - 1)
                )
              }
              aria-label="Remove one glass of water"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E3E8EF] text-[#52647D] hover:bg-[#F5F7FA]"
            >
              <Minus size={16} />
            </button>

            <div className="min-w-[75px] text-center">
              <p className="text-lg font-bold text-[#243B60]">
                {waterGlasses}
              </p>

              <p className="text-[11px] text-[#8995A5]">
                glasses
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setWaterGlasses(previous =>
                  previous + 1
                )
              }
              aria-label="Add one glass of water"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#243B60] text-white hover:bg-[#17263E]"
            >
              <Plus size={16} />
            </button>

          </div>

        </div>

        <div className="mt-5">

          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs text-[#758296]">
              Logged water
            </span>

            <span className="text-xs font-semibold text-[#243B60]">
              {waterLiters.toFixed(2)} L
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Water intake progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(hydrationProgress)}
            className="h-2 overflow-hidden rounded-full bg-[#EDF2F8]"
          >
            <div
              className="h-full rounded-full bg-[#416B9C] transition-all"
              style={{
                width: `${hydrationProgress}%`
              }}
            />
          </div>

          <p className="mt-2 text-[11px] text-[#8995A5]">
            Each logged glass represents 250 ml.
            The saved reference is {waterTargetLiters.toFixed(2)} L;
            it is not a universal intake recommendation.
          </p>

        </div>

      </section>

      {/* MEAL SWAP MODAL */}
      {swapModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#17263E]/50 p-4"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              closeSwapModal();
            }
          }}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="swap-meal-title"
            className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-[#E3E8EF] bg-white shadow-2xl"
          >

            {/* MODAL HEADER */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E3E8EF] p-5">

              <div>
                <h2
                  id="swap-meal-title"
                  className="text-base font-bold text-[#17263E]"
                >
                  Choose another meal
                </h2>

                <p className="mt-1 text-xs text-[#758296]">
                  Select an alternative for{' '}
                  {swapTarget?.mealType || 'this meal'}.
                </p>
              </div>

              <button
                type="button"
                onClick={closeSwapModal}
                aria-label="Close meal selection"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#758296] hover:bg-[#F5F7FA]"
              >
                <X size={19} />
              </button>

            </div>

            {/* MODAL CONTENT */}
            <div className="space-y-2 overflow-y-auto p-5">

              {swapOptions.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#DCE3EC] p-6 text-center">

                  <Utensils
                    size={25}
                    className="mx-auto mb-3 text-[#8995A5]"
                  />

                  <p className="text-sm font-semibold text-[#243247]">
                    No matching meals found
                  </p>

                  <p className="mt-1 text-xs text-[#758296]">
                    Try changing your meal preferences or ingredient exclusions.
                  </p>

                </div>
              ) : (
                swapOptions.map(option => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() =>
                      executeMealSwap(option)
                    }
                    className="group flex w-full items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] p-4 text-left transition-colors hover:border-[#A8BCD4] hover:bg-[#F9FAFC]"
                  >

                    <div className="min-w-0">

                      <div className="flex flex-wrap items-center gap-2">

                        <p className="text-sm font-semibold text-[#243247]">
                          {option.name}
                        </p>

                        {option.isIndianOption && (
                          <span className="rounded-md bg-[#F5F0E8] px-2 py-0.5 text-[10px] text-[#927146]">
                            Indian
                          </span>
                        )}

                      </div>

                      <p className="mt-1 text-xs leading-relaxed text-[#758296]">
                        {option.description}
                      </p>

                      <p className="mt-2 text-[11px] text-[#52647D]">
                        {option.nutrition?.calories ?? '—'} kcal
                        {' · '}
                        {option.nutrition?.protein ?? '—'}g protein
                      </p>

                    </div>

                    <ChevronRight
                      size={17}
                      className="shrink-0 text-[#8995A5] group-hover:text-[#243B60]"
                    />

                  </button>
                ))
              )}

            </div>

            {/* MODAL FOOTER */}
            <div className="border-t border-[#E3E8EF] bg-[#F9FAFC] px-5 py-3">

              <p className="text-xs text-[#758296]">
                Changes will be included when you save your weekly plan.
              </p>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
