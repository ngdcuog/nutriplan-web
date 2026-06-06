// Types for NutriPlan API Responses and Requests

export interface AuthUser {
  id: string;
  email: string;
  fullName: string | null;
  status: string;
  roles: string[];
  onboardingCompleted: boolean;
  profileId: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: AuthUser;
}

export interface AuthMessageResponse {
  message: string;
}

export interface UserProfile {
  id: string;
  userId: string;
  displayName: string | null;
  age: number | null;
  dateOfBirth: string | null;
  gender: string | null;
  heightCm: number | null;
  weightKg: number | null;
  targetWeightKg: number | null;
  tdee: number | null;
  activityLevel: string | null;
  goal: 'lose_weight' | 'maintain_weight' | 'gain_muscle';
  mealsPerDay: number;
  includeSnack: boolean;
  preferredCuisine: string;
  allergies: string[];
  dislikedIngredients: string[];
  dislikedDishNames: string[];
  medicalConditions: string[];
  healthGoalTags: string[];
  lifestyleTags: string[];
  dietaryPreferenceTags: string[];
  onboardingCompleted: boolean;
}

export interface UpsertProfileRequest {
  displayName?: string;
  age?: number;
  dateOfBirth?: string;
  gender?: string;
  heightCm?: number;
  weightKg?: number;
  targetWeightKg?: number;
  activityLevel?: string;
  goal: 'lose_weight' | 'maintain_weight' | 'gain_muscle';
  mealsPerDay: number;
  includeSnack: boolean;
  preferredCuisine: string;
  allergies?: string[];
  dislikedIngredients?: string[];
  dislikedDishNames?: string[];
  medicalConditions?: string[];
  healthGoalTags?: string[];
  lifestyleTags?: string[];
  dietaryPreferenceTags?: string[];
}

export interface NutritionTarget {
  bmr: number;
  tdee: number;
  targetCalories: number;
  targetProteinG: number;
  targetCarbsG: number;
  targetFatG: number;
}

// Dish Types
export interface DishIngredient {
  id: string;
  ingredientId: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  gramsEquivalent: number;
  isOptional: boolean;
  notes: string | null;
  sortOrder: number;
}

export interface RecipeStep {
  id: string;
  stepNumber: number;
  instruction: string;
  durationMinutes: number;
}

export interface Dish {
  id: string;
  name: string;
  normalizedName: string;
  description: string | null;
  category: string;
  cuisineType: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  servingSizeG: number;
  displayServingLabel?: string | null;
  displayServingGrams?: number | null;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  difficultyLevel: 'easy' | 'medium' | 'hard';
  isActive: boolean;
  isFeatured: boolean;
  imageUrl: string | null;
  dataQuality: string;
  sourceName: string | null;
  sourceUrl: string | null;
  tags?: string[];
  ingredients?: DishIngredient[];
  recipeSteps?: RecipeStep[];
}

export interface DishListResponse {
  items: Dish[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DishQaIssue {
  dishId: string;
  dishName: string;
  normalizedName: string;
  category: string;
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
}

export interface DishQaCategorySummary {
  category: string;
  total: number;
  missingIngredients: number;
  missingRecipeSteps: number;
  missingTags: number;
  missingImage: number;
}

export interface DishQaReport {
  totalDishes: number;
  activeDishes: number;
  totalIssues: number;
  issues: DishQaIssue[];
  categorySummary: DishQaCategorySummary[];
}

export interface UpdateDishMetadataRequest {
  dataQuality?: string;
  isFeatured?: boolean;
  isActive?: boolean;
  sourceName?: string | null;
  sourceUrl?: string | null;
  imageUrl?: string | null;
  displayServingLabel?: string | null;
  displayServingGrams?: number | null;
}

export interface UpdateDishIngredientItemRequest {
  ingredientId?: string | null;
  ingredientName?: string | null;
  normalizedName?: string | null;
  category?: string | null;
  defaultUnit?: string | null;
  quantity: number;
  unit: string;
  gramsEquivalent?: number | null;
  isOptional: boolean;
  notes?: string | null;
  sortOrder: number;
}

export interface UpdateDishIngredientsRequest {
  ingredients: UpdateDishIngredientItemRequest[];
}

export interface UpdateDishRecipeStepItemRequest {
  stepNumber: number;
  instruction: string;
  durationMinutes?: number | null;
}

export interface UpdateDishRecipeStepsRequest {
  steps: UpdateDishRecipeStepItemRequest[];
}

export interface DishRecipeResponse {
  id: string;
  name: string;
  servingSizeG: number;
  displayServingLabel?: string | null;
  displayServingGrams?: number | null;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  difficultyLevel: 'easy' | 'medium' | 'hard';
  tags?: string[];
  ingredients: DishIngredient[];
  steps: RecipeStep[];
}

export interface PantrySuggestDishesRequest {
  ingredients: string[];
  mealType?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  targetCalories?: number;
  goal?: 'lose_weight' | 'maintain_weight' | 'gain_muscle';
  maxResults?: number;
}

export interface PantryDishSuggestion {
  dishId: string;
  name: string;
  category: string;
  cuisineType: string;
  description: string | null;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  servingSizeG: number;
  displayServingLabel?: string | null;
  displayServingGrams?: number | null;
  matchScore: number;
  matchedIngredients: string[];
  missingIngredients: string[];
  matchedCount: number;
  totalIngredientCount: number;
  reason: string;
  prepTimeMinutes: number | null;
  cookTimeMinutes: number | null;
  difficultyLevel: 'easy' | 'medium' | 'hard' | null;
  tags: string[];
}

export interface PantrySuggestDishesResponse {
  inputIngredients: string[];
  items: PantryDishSuggestion[];
}

// Ingredient Types
export interface Ingredient {
  id: string;
  name: string;
  normalizedName: string;
  category: string;
  defaultUnit: string;
  notes: string | null;
  caloriesPer100g?: number;
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatPer100g?: number;
  fiberPer100g?: number;
  isActive?: boolean;
}

export interface IngredientListResponse {
  items: Ingredient[];
  total: number;
  page: number;
  pageSize: number;
}

// Meal Plan Types
export interface MealPlanItem {
  id: string;
  day: number;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  dishId: string;
  dishName: string;
  dishCategory: string;
  portionSizeG: number;
  displayServingLabel?: string | null;
  displayServingGrams?: number | null;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  explanation?: string | null;
  notes: string | null;
  imageUrl?: string | null;
}

export interface MealPlanMeal {
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
  items: MealPlanItem[];
}

export interface MealPlanDay {
  day: number;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
  meals: MealPlanMeal[];
  items: MealPlanItem[]; // Flat list of items for compat/debug
}

export interface MealPlan {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  durationDays: number;
  startDate: string;
  endDate: string;
  generatedBy: string;
  status: 'draft' | 'active' | 'completed' | 'archived';
  targetCalories: number;
  targetProteinG: number;
  targetCarbsG: number;
  targetFatG: number;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
  personalization?: MealPlanPersonalization | null;
  days: MealPlanDay[];
}

export interface MealPlanPersonalization {
  engineVersion: string;
  goal: string;
  appliedRules: string[];
  excludedAllergies: string[];
  excludedDislikedIngredients: string[];
  excludedDislikedDishNames: string[];
  medicalCautions: string[];
}

export interface MealPlanSummary {
  id: string;
  userId: string;
  name: string;
  status: 'draft' | 'active' | 'completed' | 'archived';
  durationDays: number;
  startDate: string;
  endDate: string;
  totalCalories: number;
  targetCalories: number;
  createdAt: string;
}

export interface MealPlanListResponse {
  items: MealPlanSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TodayRecommendation {
  userId: string;
  date: string;
  hasActiveMealPlan: boolean;
  mealPlanId: string | null;
  mealPlanName: string | null;
  dayNumber: number | null;
  isDateInPlan: boolean;
  day: MealPlanDay | null;
  message: string | null;
}

// Shopping List Types
export interface ShoppingItemSource {
  dishId: string;
  dishName: string;
  mealType: string;
  day: number;
  amount: number;
  unit: string;
}

export interface ShoppingItem {
  id: string;
  ingredientId: string | null;
  dishId: string | null;
  name: string;
  category: string;
  totalAmount: number;
  unit: string;
  isChecked: boolean;
  notes: string | null;
  sources?: ShoppingItemSource[];
}

export interface ShoppingListWeek {
  totalItems: number;
  items: ShoppingItem[];
}

export interface ShoppingListCategoryGroup {
  category: string;
  items: ShoppingItem[];
}

export interface ShoppingListMealGroup {
  mealType: string;
  categories: ShoppingListCategoryGroup[];
}

export interface ShoppingListDayGroup {
  day: number;
  meals: ShoppingListMealGroup[];
}

export interface ShoppingList {
  id: string;
  userId: string;
  mealPlanId: string;
  name: string;
  status: 'active' | 'completed';
  generatedAt: string;
  week: ShoppingListWeek;
  byCategory: ShoppingListCategoryGroup[];
  byDay: ShoppingListDayGroup[];
}

export interface ShoppingListSummary {
  id: string;
  userId: string;
  mealPlanId: string;
  name: string;
  status: 'active' | 'completed';
  generatedAt: string;
  createdAt: string;
}

export interface ShoppingListListResponse {
  items: ShoppingListSummary[];
  total: number;
  page: number;
  pageSize: number;
}

// Health Status Types
export interface HealthStatus {
  status: string;
  database?: string;
  timestamp?: string;
  service?: string;
  checkedAtUtc?: string;
}

export interface AiCoachChatRequest {
  message: string;
  includeTodayContext: boolean;
  includeProfileContext: boolean;
}

export interface AiCoachChatResponse {
  answer: string;
  warnings: string[];
  sourcesUsed: string[];
  isMedicalSensitive: boolean;
  answerType: string;
  quotaRemaining?: number | null;
}

export interface AiChatHistoryItem {
  id: string;
  messageType: 'user' | 'assistant' | 'system';
  content: string;
  answerType?: string | null;
  warnings: string[];
  sourcesUsed: string[];
  createdAt: string;
}

export interface AiExplainResponse {
  answer: string;
  warnings: string[];
  sourcesUsed: string[];
  isMedicalSensitive: boolean;
  answerType?: string;
}

export interface AiTodaySummaryResponse {
  answer: string;
  warnings: string[];
  sourcesUsed: string[];
  isMedicalSensitive: boolean;
  answerType?: string;
}

export interface AiSubstitutionCandidate {
  dishId: string;
  dishName: string;
  reason: string;
}

export interface AiSubstitutionAdviceResponse {
  message: string;
  warnings: string[];
  candidates: AiSubstitutionCandidate[];
  answerType?: string;
}

export interface SubscriptionPlan {
  code: string;
  name: string;
  price: number;
  currency: string;
  durationDays: number;
  isActive: boolean;
}

export interface Subscription {
  id: string;
  planCode: string;
  status: string;
  source: string;
  provider: string;
  startsAt: string;
  expiresAt: string | null;
  autoRenew: boolean;
}

export interface FeatureEntitlement {
  featureCode: string;
  allowed: boolean;
  premiumRequired: boolean;
  dailyLimit: number | null;
  usedToday: number;
  period?: 'daily' | 'monthly' | null;
  limit?: number | null;
  used?: number;
  remaining?: number | null;
}

export interface EntitlementsResponse {
  tier: 'free' | 'premium';
  hasPremium: boolean;
  activeSubscription: Subscription | null;
  features: FeatureEntitlement[];
}

export interface CreateVnpayPaymentResponse {
  paymentUrl: string;
  orderCode: string;
}

export interface CreatePayosPaymentResponse {
  checkoutUrl: string;
  orderCode: string;
  paymentLinkId: string | null;
  qrCode: string | null;
}

// Health Profile Type
export interface HealthProfile {
  fullName: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  height: number;
  weight: number;
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  goal: 'lose_weight' | 'maintain' | 'gain_weight' | 'build_muscle' | 'eat_healthy';
  healthConditions: string[];
  allergies: string[];
}
