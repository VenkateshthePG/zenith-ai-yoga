/**
 * Structured Indian and global wholesome meals for yoga practitioners.
 * Focuses on balanced sattvic & vitality nutrition: protein, fiber, clean carbs, healthy fats.
 */

export const MEAL_DATABASE = [
  // --- BREAKFAST ---
  {
    id: 'bf_poha',
    name: 'Vegetable Poha with Peanuts',
    description: 'Flattened rice tossed with mustard seeds, curry leaves, turmeric, peas, carrots, and crunchy roasted peanuts.',
    mealType: 'breakfast',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '15 mins',
    nutrition: { calories: 290, protein: 7, carbs: 48, fat: 8, fiber: 5 },
    allergens: ['peanuts'],
    healthBenefits: 'Easily digestible carbohydrates with steady energy release and rich iron from flattened rice.',
    ingredients: ['Flattened rice (poha)', 'Peas', 'Carrots', 'Peanuts', 'Mustard seeds', 'Curry leaves', 'Lemon']
  },
  {
    id: 'bf_idli',
    name: 'Steamed Idli with Sambar & Coconut Chutney',
    description: 'Fermented lentil and rice cakes steamed light and fluffy, accompanied by hot spiced vegetable lentil stew.',
    mealType: 'breakfast',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '20 mins',
    nutrition: { calories: 310, protein: 10, carbs: 54, fat: 5, fiber: 6 },
    allergens: [],
    healthBenefits: 'Probiotic benefits from natural fermentation supporting healthy gut flora and nutrient bioavailability.',
    ingredients: ['Rice', 'Urad dal', 'Toor dal', 'Drumstick', 'Pumpkin', 'Curry leaves', 'Tamarind']
  },
  {
    id: 'bf_upma',
    name: 'Vegetable Semolina Upma',
    description: 'Roasted semolina tempered with mustard seeds, ginger, green chilies, and finely diced seasonal vegetables.',
    mealType: 'breakfast',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '15 mins',
    nutrition: { calories: 280, protein: 8, carbs: 46, fat: 6, fiber: 4 },
    allergens: ['gluten'],
    healthBenefits: 'Comforting morning warmth with wholesome dietary fiber and ginger for digestive fire (Agni).',
    ingredients: ['Semolina (rava)', 'Beans', 'Carrots', 'Ginger', 'Cashews', 'Mustard seeds']
  },
  {
    id: 'bf_eggs',
    name: 'Scrambled Eggs with Whole-Grain Toast & Avocado',
    description: 'Farm-fresh pasture-raised eggs scrambled with herbs, served with toasted sourdough and sliced avocado.',
    mealType: 'breakfast',
    category: 'non-vegetarian',
    isIndianOption: false,
    prepTime: '12 mins',
    nutrition: { calories: 360, protein: 18, carbs: 26, fat: 18, fiber: 6 },
    allergens: ['eggs', 'gluten'],
    healthBenefits: 'Complete essential amino acid profile and healthy monounsaturated omega fats for joint lubrication.',
    ingredients: ['2 Eggs', 'Whole-grain bread', 'Avocado', 'Olive oil', 'Black pepper', 'Coriander']
  },
  {
    id: 'bf_oats',
    name: 'Spiced Warm Oats with Apple & Cinnamon',
    description: 'Rolled whole oats simmered with plant milk, cardamom, sliced apples, and crushed almonds.',
    mealType: 'breakfast',
    category: 'vegetarian',
    isIndianOption: false,
    prepTime: '10 mins',
    nutrition: { calories: 310, protein: 9, carbs: 52, fat: 7, fiber: 8 },
    allergens: ['nuts'],
    healthBenefits: 'Beta-glucan soluble fiber that stabilizes blood glucose throughout morning yoga practices.',
    ingredients: ['Rolled oats', 'Oat milk', 'Apple', 'Almonds', 'Cinnamon', 'Chia seeds']
  },

  // --- LUNCH ---
  {
    id: 'ln_dal_roti',
    name: 'Yellow Dal Tadka, Multigrain Roti & Seasonal Sabzi',
    description: 'Simmered yellow toor and moong dal tempered with cumin, garlic, and ghee, served with soft rotis and bhindi masala.',
    mealType: 'lunch',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '25 mins',
    nutrition: { calories: 460, protein: 18, carbs: 72, fat: 11, fiber: 12 },
    allergens: ['gluten'],
    healthBenefits: 'Classic balancing protein-carb pairing with cumin and turmeric reducing exercise-induced oxidative stress.',
    ingredients: ['Toor dal', 'Moong dal', 'Whole wheat flour', 'Okra (bhindi)', 'Cumin', 'Turmeric', 'Tomatoes']
  },
  {
    id: 'ln_rajma',
    name: 'Rajma Masala with Steamed Brown Basmati Rice',
    description: 'Tender red kidney beans slow-cooked in a rich spiced onion-tomato gravy with steamed brown basmati rice and cucumber salad.',
    mealType: 'lunch',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '30 mins',
    nutrition: { calories: 490, protein: 19, carbs: 84, fat: 8, fiber: 14 },
    allergens: [],
    healthBenefits: 'High resistant starch and plant protein promoting long-lasting satiety and stable endurance.',
    ingredients: ['Red kidney beans (rajma)', 'Brown basmati rice', 'Onions', 'Tomatoes', 'Ginger-garlic', 'Coriander']
  },
  {
    id: 'ln_paneer',
    name: 'Tawa Paneer with Roti & Spiced Chickpea Salad',
    description: 'Lightly pan-seared cottage cheese cubes with bell peppers, accompanied by soft phulkas and a crisp sprouted legume salad.',
    mealType: 'lunch',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '20 mins',
    nutrition: { calories: 510, protein: 24, carbs: 56, fat: 20, fiber: 9 },
    allergens: ['dairy', 'gluten'],
    healthBenefits: 'Rich calcium and casein protein promoting muscular rebuilding and bone mineral density.',
    ingredients: ['Paneer', 'Bell peppers', 'Wheat roti', 'Sprouted moong', 'Lemon juice', 'Chaat masala']
  },
  {
    id: 'ln_chicken',
    name: 'Grilled Herb Chicken with Basmati Rice & Steamed Greens',
    description: 'Tender chicken breast marinated in yogurt, coriander, and garam masala, served with rice and spiced spinach.',
    mealType: 'lunch',
    category: 'non-vegetarian',
    isIndianOption: true,
    prepTime: '25 mins',
    nutrition: { calories: 530, protein: 38, carbs: 55, fat: 12, fiber: 5 },
    allergens: ['dairy'],
    healthBenefits: 'Lean muscle repair protein and iron essential for cellular oxygen transport.',
    ingredients: ['Chicken breast', 'Yogurt', 'Basmati rice', 'Spinach', 'Garam masala', 'Garlic']
  },

  // --- DINNER ---
  {
    id: 'dn_khichdi',
    name: 'Vegetable Moong Dal Khichdi with Curd & Papad',
    description: 'Ayurvedic comforting one-pot harmony of yellow moong dal, rice, ghee, spinach, and carrots with cooling probiotic yogurt.',
    mealType: 'dinner',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '20 mins',
    nutrition: { calories: 410, protein: 16, carbs: 65, fat: 9, fiber: 8 },
    allergens: ['dairy'],
    healthBenefits: 'Known as the gold standard of yogic meals: maximally gentle on the digestion before restful sleep.',
    ingredients: ['Split yellow moong dal', 'Rice', 'Spinach', 'Carrots', 'Cumin', 'Pure desi ghee', 'Curd']
  },
  {
    id: 'dn_pulao',
    name: 'Vegetable Millet Pulao with Cucumber Mint Raita',
    description: 'Fragrant foxtail millet cooked with green peas, cauliflower, bay leaves, and roasted cumin with whisked mint yogurt.',
    mealType: 'dinner',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '22 mins',
    nutrition: { calories: 380, protein: 12, carbs: 62, fat: 8, fiber: 9 },
    allergens: ['dairy'],
    healthBenefits: 'Gluten-free ancient grain packed with magnesium that aids muscular relaxation and restorative slumber.',
    ingredients: ['Millet', 'Green peas', 'Cauliflower', 'Mint leaves', 'Curd', 'Cumin seeds', 'Cardamom']
  },
  {
    id: 'dn_dal_sabzi',
    name: 'Moong Sprouts Curry with Roti & Lauki Sabzi',
    description: 'Sprouted green gram curry with soft bottle gourd sabzi cooked in light cumin broth and warm rotis.',
    mealType: 'dinner',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '25 mins',
    nutrition: { calories: 390, protein: 17, carbs: 64, fat: 7, fiber: 11 },
    allergens: ['gluten'],
    healthBenefits: 'Hydrating, light vegetable bases paired with activated living enzymes from fresh sprouts.',
    ingredients: ['Moong sprouts', 'Bottle gourd (lauki)', 'Whole wheat roti', 'Tomato gravy', 'Coriander']
  },
  {
    id: 'dn_fish',
    name: 'Pan-Seared Spiced Salmon with Steamed Quinoa & Asparagus',
    description: 'Wild salmon fillet crusted in turmeric, mustard, and pepper, served on fluffy quinoa with lemon asparagus.',
    mealType: 'dinner',
    category: 'non-vegetarian',
    isIndianOption: false,
    prepTime: '20 mins',
    nutrition: { calories: 460, protein: 32, carbs: 36, fat: 18, fiber: 6 },
    allergens: ['fish'],
    healthBenefits: 'Anti-inflammatory Omega-3 fatty acids EPA/DHA reducing joint stiffness and enhancing muscle recovery.',
    ingredients: ['Salmon fillet', 'Quinoa', 'Asparagus', 'Lemon', 'Turmeric', 'Olive oil']
  },

  // --- SNACKS ---
  {
    id: 'sn_chana',
    name: 'Roasted Spiced Chana (Bengal Gram)',
    description: 'Dry roasted black chickpeas tossed with black pepper, rock salt, and a pinch of amchur (dry mango).',
    mealType: 'snack',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '2 mins',
    nutrition: { calories: 160, protein: 8, carbs: 24, fat: 3, fiber: 7 },
    allergens: [],
    healthBenefits: 'Low glycemic crunch that curbs sugar cravings while nourishing active connective tissue.',
    ingredients: ['Roasted chana', 'Rock salt', 'Chaat masala', 'Amchur']
  },
  {
    id: 'sn_nuts',
    name: 'Almonds, Walnuts & Pumpkin Seed Medley',
    description: 'Handful of raw Californian almonds, brain-boosting walnuts, and zinc-rich pumpkin seeds.',
    mealType: 'snack',
    category: 'vegetarian',
    isIndianOption: false,
    prepTime: '1 min',
    nutrition: { calories: 190, protein: 6, carbs: 8, fat: 16, fiber: 4 },
    allergens: ['nuts'],
    healthBenefits: 'Dense vitamin E, magnesium, and healthy lipids that protect cell membranes against physical fatigue.',
    ingredients: ['Almonds', 'Walnuts', 'Pumpkin seeds']
  },
  {
    id: 'sn_fruit',
    name: 'Fresh Papaya & Pomegranate Bowl with Mint',
    description: 'Fresh ripe papaya cubes with antioxidant-rich ruby pomegranate pearls and fresh torn garden mint.',
    mealType: 'snack',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '5 mins',
    nutrition: { calories: 120, protein: 2, carbs: 29, fat: 0.5, fiber: 5 },
    allergens: [],
    healthBenefits: 'Papain enzymes that facilitate protein assimilation and flush cellular metabolic waste.',
    ingredients: ['Papaya', 'Pomegranate', 'Mint', 'Black salt']
  },
  {
    id: 'sn_makhana',
    name: 'Roasted Fox Nuts (Phool Makhana)',
    description: 'Crisp lotus seeds roasted in cold-pressed coconut oil or ghee with turmeric and pink Himalayan salt.',
    mealType: 'snack',
    category: 'vegetarian',
    isIndianOption: true,
    prepTime: '7 mins',
    nutrition: { calories: 140, protein: 4, carbs: 22, fat: 3, fiber: 4 },
    allergens: [],
    healthBenefits: 'Traditional sattvic snack light on the stomach, alkaline, and high in potassium.',
    ingredients: ['Fox nuts (makhana)', 'Ghee', 'Turmeric', 'Pink salt']
  }
];

export const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

export function generateDefaultWeeklyPlan(preference = 'all', allergies = []) {
  const isExcluded = (meal) => {
    if (preference === 'vegetarian' && meal.category !== 'vegetarian') return true;
    if (allergies.some(allergen => meal.allergens.includes(allergen))) return true;
    return false;
  };

  const getFiltered = (type) => {
    const list = MEAL_DATABASE.filter(m => m.mealType === type && !isExcluded(m));
    return list.length > 0 ? list : MEAL_DATABASE.filter(m => m.mealType === type);
  };

  const breakfasts = getFiltered('breakfast');
  const lunches = getFiltered('lunch');
  const dinners = getFiltered('dinner');
  const snacks = getFiltered('snack');

  return DAYS_OF_WEEK.map((day, idx) => ({
    day,
    breakfast: breakfasts[idx % breakfasts.length],
    lunch: lunches[idx % lunches.length],
    dinner: dinners[idx % dinners.length],
    snack: snacks[idx % snacks.length],
    waterTargetLiters: 2.5,
    waterLoggedLiters: 1.5 + (idx % 3) * 0.5
  }));
}
