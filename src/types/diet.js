/**
 * Diet & Nutrition Types and Constants
 */

/**
 * @typedef {'breakfast' | 'lunch' | 'dinner' | 'snack'} MealType
 */

/**
 * @typedef {Object} NutritionInfo
 * @property {number} calories
 * @property {number} protein
 * @property {number} carbs
 * @property {number} fat
 * @property {number} fiber
 */

/**
 * @typedef {Object} MealItem
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {MealType} mealType
 * @property {'vegetarian' | 'non-vegetarian' | 'vegan'} category
 * @property {string[]} ingredients
 * @property {NutritionInfo} nutrition
 * @property {string[]} allergens
 * @property {boolean} isIndianOption
 * @property {string} preparationTime
 * @property {string} healthBenefits
 */

/**
 * @typedef {Object} DayMealPlan
 * @property {string} day
 * @property {MealItem} breakfast
 * @property {MealItem} lunch
 * @property {MealItem} dinner
 * @property {MealItem} snack
 * @property {number} waterTargetLiters
 * @property {number} waterLoggedLiters
 */

/**
 * @typedef {Object} DietPreferences
 * @property {string} userId
 * @property {'all' | 'vegetarian' | 'non-vegetarian'} dietaryPreference
 * @property {string[]} allergies
 * @property {number} dailyCalorieTarget
 * @property {number} dailyWaterTarget
 * @property {string[]} preferredCuisines
 */
