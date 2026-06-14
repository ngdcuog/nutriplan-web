import {
  Dish,
  DishListResponse,
  DishRecipeResponse,
  MealPlan,
  MealPlanListResponse,
  TodayRecommendation,
  ShoppingList,
  ShoppingItem,
  ShoppingListListResponse,
  HealthStatus,
  AuthResponse,
  AuthMessageResponse,
  AuthUser,
  UserProfile,
  UpsertProfileRequest,
  NutritionTarget,
  AiCoachChatRequest,
  AiCoachChatResponse,
  AiChatHistoryItem,
  AiExplainResponse,
  AiTodaySummaryResponse,
  AiSubstitutionAdviceResponse,
  SubscriptionPlan,
  Subscription,
  EntitlementsResponse,
  CreateVnpayPaymentResponse,
  CreatePayosPaymentResponse,
  PantrySuggestDishesRequest,
  PantrySuggestDishesResponse,
  IngredientListResponse,
  DishQaReport,
  UpdateDishIngredientsRequest,
  UpdateDishMetadataRequest,
  UpdateDishRecipeStepsRequest
} from './types';

export class ApiClientError extends Error {
  status: number;
  code?: string;
  errors?: Record<string, string[]>;

  constructor(message: string, status: number, code?: string, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

// Environment variables
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
const ENABLE_MOCKS = import.meta.env.VITE_ENABLE_MOCKS === 'true';
const DEMO_USER_ID = import.meta.env.VITE_DEMO_USER_ID || '09b6ae27-82de-4f66-b782-56783299a20c';
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const ACCESS_TOKEN_KEY = 'nutriplan_access_token';
const REFRESH_TOKEN_KEY = 'nutriplan_refresh_token';

export const tokenStore = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (accessToken: string, refreshToken: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
};

const authRefreshExcludedPaths = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

let refreshPromise: Promise<AuthResponse | null> | null = null;

const isAuthRefreshExcluded = (path: string) => authRefreshExcludedPaths.some(excluded => path.startsWith(excluded));

const buildHeaders = (options: RequestInit): HeadersInit => {
  const accessToken = tokenStore.getAccessToken();
  const isFormData = options.body instanceof FormData;
  return {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...options.headers
  };
};

const refreshAccessToken = async (): Promise<AuthResponse | null> => {
  if (refreshPromise) return refreshPromise;

  const refreshToken = tokenStore.getRefreshToken();
  if (!refreshToken) return null;

  refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  })
    .then(async response => {
      if (!response.ok) {
        tokenStore.clear();
        return null;
      }

      const auth = await response.json() as AuthResponse;
      tokenStore.setTokens(auth.accessToken, auth.refreshToken);
      return auth;
    })
    .catch(() => {
      tokenStore.clear();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

// Mock Data Database in Memory for Demo
let mockMealPlans: MealPlan[] = [];
let mockShoppingLists: ShoppingList[] = [];

// Seed Initial Mock Dishes
const mockDishes: Dish[] = [
  {
    id: 'd1c7f8a1-b582-4469-8e4f-e274bb8148b3',
    name: 'Pho bo Ha Noi',
    normalizedName: 'pho bo ha noi',
    description: 'Pho bo truyen thong voi nuoc dung thom ngot ninh tu xuong ong bo.',
    category: 'breakfast',
    cuisineType: 'vietnamese',
    caloriesPer100g: 95,
    proteinPer100g: 6.0,
    carbsPer100g: 12.0,
    fatPer100g: 2.5,
    fiberPer100g: 0.7,
    servingSizeG: 500,
    prepTimeMinutes: 20,
    cookTimeMinutes: 180,
    difficultyLevel: 'hard',
    isActive: true,
    isFeatured: true,
    imageUrl: null,
    dataQuality: 'estimated',
    sourceName: 'Vien Dinh duong Quoc gia',
    sourceUrl: 'https://viendinhduong.vn',
    ingredients: [
      { id: 'di1', ingredientId: 'i1', name: 'Banh pho', category: 'dry_goods', quantity: 180, unit: 'g', gramsEquivalent: 180, isOptional: false, notes: null, sortOrder: 1 },
      { id: 'di2', ingredientId: 'i2', name: 'Thit bo phi le', category: 'meat_fish', quantity: 80, unit: 'g', gramsEquivalent: 80, isOptional: false, notes: null, sortOrder: 2 },
      { id: 'di3', ingredientId: 'i3', name: 'Xuong ong bo', category: 'meat_fish', quantity: 200, unit: 'g', gramsEquivalent: 200, isOptional: false, notes: 'Lay nuoc dung', sortOrder: 3 },
      { id: 'di4', ingredientId: 'i4', name: 'Hanh la va rau thom', category: 'vegetables', quantity: 15, unit: 'g', gramsEquivalent: 15, isOptional: false, notes: null, sortOrder: 4 }
    ],
    recipeSteps: [
      { id: 's1', stepNumber: 1, instruction: 'Ninh xuong ong bo trong 3 tieng cung hanh tay nuong, gung va hoa hoi.', durationMinutes: 180 },
      { id: 's2', stepNumber: 2, instruction: 'Chan so banh pho qua nuoc soi, xep vao to.', durationMinutes: 2 },
      { id: 's3', stepNumber: 3, instruction: 'Thai lat thit bo mong, xep len banh pho cung hanh la.', durationMinutes: 5 },
      { id: 's4', stepNumber: 4, instruction: 'Chan nuoc dung dang soi vao to va dung nong.', durationMinutes: 2 }
    ]
  },
  {
    id: 'd2a6e9f1-a18c-4a3b-9e42-a8c6eb293b4a',
    name: 'Com tam suon nuong',
    normalizedName: 'com tam suon nuong',
    description: 'Com tam mien Nam an kem suon heo uop gia vi nuong.',
    category: 'main',
    cuisineType: 'vietnamese',
    caloriesPer100g: 165,
    proteinPer100g: 8.5,
    carbsPer100g: 22.0,
    fatPer100g: 5.0,
    fiberPer100g: 1.2,
    servingSizeG: 400,
    prepTimeMinutes: 15,
    cookTimeMinutes: 25,
    difficultyLevel: 'medium',
    isActive: true,
    isFeatured: true,
    imageUrl: null,
    dataQuality: 'estimated',
    sourceName: 'USDA FoodData Central',
    sourceUrl: null,
    ingredients: [
      { id: 'di5', ingredientId: 'i5', name: 'Gao tam', category: 'dry_goods', quantity: 120, unit: 'g', gramsEquivalent: 120, isOptional: false, notes: null, sortOrder: 1 },
      { id: 'di6', ingredientId: 'i6', name: 'Suon cot let', category: 'meat_fish', quantity: 150, unit: 'g', gramsEquivalent: 150, isOptional: false, notes: null, sortOrder: 2 },
      { id: 'di7', ingredientId: 'i7', name: 'Mat ong va sa bam', category: 'spice', quantity: 15, unit: 'g', gramsEquivalent: 15, isOptional: false, notes: 'Gia vi uop', sortOrder: 3 },
      { id: 'di8', ingredientId: 'i8', name: 'Dua leo va ca chua', category: 'vegetables', quantity: 50, unit: 'g', gramsEquivalent: 50, isOptional: false, notes: 'An kem', sortOrder: 4 }
    ],
    recipeSteps: [
      { id: 's5', stepNumber: 1, instruction: 'Vo gao tam sach roi nau chin bang noi com dien.', durationMinutes: 25 },
      { id: 's6', stepNumber: 2, instruction: 'Suon rua sach, uop mat ong, sa bam, toi bam va nuoc mam.', durationMinutes: 30 },
      { id: 's7', stepNumber: 3, instruction: 'Nuong suon den khi chin vang deu hai mat.', durationMinutes: 20 },
      { id: 's8', stepNumber: 4, instruction: 'Xoi com ra dia, xep suon, dua leo, ca chua va mo hanh.', durationMinutes: 5 }
    ]
  },
  {
    id: 'd3f6d7a4-8b1e-450a-9d04-aef5cb28d4e9',
    name: 'Canh chua ca loc',
    normalizedName: 'canh chua ca loc',
    description: 'Canh chua thanh mat voi ca loc, thom, ca chua va nuoc cot me.',
    category: 'soup',
    cuisineType: 'vietnamese',
    caloriesPer100g: 65,
    proteinPer100g: 5.2,
    carbsPer100g: 6.8,
    fatPer100g: 2.1,
    fiberPer100g: 1.5,
    servingSizeG: 350,
    prepTimeMinutes: 15,
    cookTimeMinutes: 15,
    difficultyLevel: 'medium',
    isActive: true,
    isFeatured: false,
    imageUrl: null,
    dataQuality: 'estimated',
    sourceName: 'Vien Dinh duong',
    sourceUrl: null,
    ingredients: [
      { id: 'di9', ingredientId: 'i9', name: 'Ca loc phi le', category: 'meat_fish', quantity: 100, unit: 'g', gramsEquivalent: 100, isOptional: false, notes: null, sortOrder: 1 },
      { id: 'di10', ingredientId: 'i10', name: 'Ca chua va thom', category: 'vegetables', quantity: 80, unit: 'g', gramsEquivalent: 80, isOptional: false, notes: null, sortOrder: 2 },
      { id: 'di11', ingredientId: 'i11', name: 'Doc mung, gia do, dau bap', category: 'vegetables', quantity: 120, unit: 'g', gramsEquivalent: 120, isOptional: false, notes: null, sortOrder: 3 },
      { id: 'di12', ingredientId: 'i12', name: 'Me chua nau canh', category: 'spice', quantity: 15, unit: 'g', gramsEquivalent: 15, isOptional: false, notes: 'Loc lay nuoc cot me', sortOrder: 4 }
    ],
    recipeSteps: [
      { id: 's9', stepNumber: 1, instruction: 'Ca loc cat lat vua an, chan so qua nuoc soi de khu mui tanh.', durationMinutes: 5 },
      { id: 's10', stepNumber: 2, instruction: 'Dun soi nuoc, cho nuoc cot me vao khuay deu, them thom va ca chua.', durationMinutes: 8 },
      { id: 's11', stepNumber: 3, instruction: 'Tha ca loc vao nau chin toi, them rau va dun them 2 phut.', durationMinutes: 5 },
      { id: 's12', stepNumber: 4, instruction: 'Nem vua an, them ngo gai va rau ngo roi tat bep.', durationMinutes: 2 }
    ]
  },
  {
    id: 'd4b7c8d9-e0f1-42e3-b456-789012345678',
    name: 'Rau muong xao toi',
    normalizedName: 'rau muong xao toi',
    description: 'Rau muong xao toi phi thom, mon an kem truyen thong trong bua com Viet.',
    category: 'vegetable',
    cuisineType: 'vietnamese',
    caloriesPer100g: 58,
    proteinPer100g: 2.5,
    carbsPer100g: 4.0,
    fatPer100g: 3.5,
    fiberPer100g: 2.0,
    servingSizeG: 200,
    prepTimeMinutes: 10,
    cookTimeMinutes: 5,
    difficultyLevel: 'easy',
    isActive: true,
    isFeatured: false,
    imageUrl: null,
    dataQuality: 'estimated',
    sourceName: 'Vien Dinh duong',
    sourceUrl: null,
    ingredients: [
      { id: 'di13', ingredientId: 'i13', name: 'Rau muong', category: 'vegetables', quantity: 180, unit: 'g', gramsEquivalent: 180, isOptional: false, notes: null, sortOrder: 1 },
      { id: 'di14', ingredientId: 'i14', name: 'Toi cu', category: 'spice', quantity: 15, unit: 'g', gramsEquivalent: 15, isOptional: false, notes: 'Dap dap', sortOrder: 2 },
      { id: 'di15', ingredientId: 'i15', name: 'Dau an', category: 'spice', quantity: 5, unit: 'ml', gramsEquivalent: 5, isOptional: false, notes: null, sortOrder: 3 }
    ],
    recipeSteps: [
      { id: 's13', stepNumber: 1, instruction: 'Rau muong nhat sach, rua nhieu lan voi nuoc roi de rao.', durationMinutes: 10 },
      { id: 's14', stepNumber: 2, instruction: 'Chan so rau muong voi chut muoi roi ngam nuoc da lanh.', durationMinutes: 3 },
      { id: 's15', stepNumber: 3, instruction: 'Phi thom toi, cho rau muong vao xao nhanh tren lua lon.', durationMinutes: 3 }
    ]
  },
  {
    id: 'd5c7b8a1-d9e0-41f2-b3c4-d5e6f7a8b9c0',
    name: 'Sua chua nep cam',
    normalizedName: 'sua chua nep cam',
    description: 'Sua chua deo min ket hop cung gao nep cam nau chin mem.',
    category: 'snack',
    cuisineType: 'vietnamese',
    caloriesPer100g: 110,
    proteinPer100g: 3.5,
    carbsPer100g: 18.0,
    fatPer100g: 2.2,
    fiberPer100g: 1.0,
    servingSizeG: 150,
    prepTimeMinutes: 15,
    cookTimeMinutes: 40,
    difficultyLevel: 'easy',
    isActive: true,
    isFeatured: false,
    imageUrl: null,
    dataQuality: 'estimated',
    sourceName: 'Estimated Recipe',
    sourceUrl: null,
    ingredients: [
      { id: 'di16', ingredientId: 'i16', name: 'Sua chua khong duong', category: 'dairy', quantity: 100, unit: 'g', gramsEquivalent: 100, isOptional: false, notes: null, sortOrder: 1 },
      { id: 'di17', ingredientId: 'i17', name: 'Gao nep cam da nau duong', category: 'dry_goods', quantity: 50, unit: 'g', gramsEquivalent: 50, isOptional: false, notes: null, sortOrder: 2 }
    ],
    recipeSteps: [
      { id: 's16', stepNumber: 1, instruction: 'Gao nep cam ngam no, dem ninh nhu voi la nep va duong phen.', durationMinutes: 60 },
      { id: 's17', stepNumber: 2, instruction: 'Cho nep cam da nguoi vao ly, do sua chua lanh len tren va khuay deu.', durationMinutes: 3 }
    ]
  },
  {
    id: 'd6e7f8a9-b0c1-4d2e-3f4a-5b6c7d8e9f0a',
    name: 'Com trang',
    normalizedName: 'com trang',
    description: 'Com gao te deo ngon nau chin, la tinh bot nen tang trong bua com gia dinh.',
    category: 'starch',
    cuisineType: 'vietnamese',
    caloriesPer100g: 130,
    proteinPer100g: 2.7,
    carbsPer100g: 28.0,
    fatPer100g: 0.3,
    fiberPer100g: 0.4,
    servingSizeG: 180,
    prepTimeMinutes: 5,
    cookTimeMinutes: 20,
    difficultyLevel: 'easy',
    isActive: true,
    isFeatured: false,
    imageUrl: null,
    dataQuality: 'official',
    sourceName: 'Vien Dinh duong',
    sourceUrl: null,
    ingredients: [
      { id: 'di18', ingredientId: 'i18', name: 'Gao te', category: 'dry_goods', quantity: 80, unit: 'g', gramsEquivalent: 80, isOptional: false, notes: null, sortOrder: 1 }
    ],
    recipeSteps: [
      { id: 's18', stepNumber: 1, instruction: 'Dong gao te, vo sach, cho nuoc vua du va bat noi com dien nau chin deo.', durationMinutes: 25 }
    ]
  }
];

// Helper to calculate date strings
const getOffsetDateString = (baseDateStr: string, offsetDays: number): string => {
  const baseDate = new Date(baseDateStr);
  baseDate.setDate(baseDate.getDate() + offsetDays);
  return baseDate.toISOString().split('T')[0];
};

// Generates a mock 7-day meal plan
const generateMockMealPlan = (
  name: string,
  targetCalories: number,
  includeSnack: boolean,
  startDateStr: string
): MealPlan => {
  const id = Math.random().toString(36).substring(2, 11);
  const startDate = startDateStr || new Date().toISOString().split('T')[0];
  const endDate = getOffsetDateString(startDate, 6);

  const days = Array.from({ length: 7 }, (_, i) => {
    const dayNum = i + 1;
    // Distribute calories: breakfast (25%), lunch (35%), dinner (30%), snack (10%)
    const dayTarget = targetCalories;
    const snackCalories = includeSnack ? dayTarget * 0.1 : 0;
    const remainingCalories = dayTarget - snackCalories;
    const bfastCalories = remainingCalories * 0.28;
    const lunchCalories = remainingCalories * 0.38;
    const dinnerCalories = remainingCalories * 0.34;

    const meals: any[] = [
      {
        mealType: 'breakfast',
        totalCalories: Math.round(bfastCalories),
        totalProteinG: 22.5,
        totalCarbsG: 60.0,
        totalFatG: 10.2,
        totalFiberG: 3.5,
        items: [
          {
            id: `item-${dayNum}-bfast-1`,
            day: dayNum,
            mealType: 'breakfast',
            dishId: mockDishes[0].id, // Pho bo
            dishName: mockDishes[0].name,
            dishCategory: mockDishes[0].category,
            portionSizeG: 500,
            calories: mockDishes[0].caloriesPer100g * 5,
            proteinG: mockDishes[0].proteinPer100g * 5,
            carbsG: mockDishes[0].carbsPer100g * 5,
            fatG: mockDishes[0].fatPer100g * 5,
            fiberG: mockDishes[0].fiberPer100g * 5,
            notes: 'An nong kem chanh ot.'
          }
        ]
      },
      {
        mealType: 'lunch',
        totalCalories: Math.round(lunchCalories),
        totalProteinG: 38.0,
        totalCarbsG: 85.0,
        totalFatG: 18.5,
        totalFiberG: 6.2,
        items: [
          {
            id: `item-${dayNum}-lunch-1`,
            day: dayNum,
            mealType: 'lunch',
            dishId: mockDishes[5].id, // Com trang
            dishName: mockDishes[5].name,
            dishCategory: mockDishes[5].category,
            portionSizeG: 180,
            calories: mockDishes[5].caloriesPer100g * 1.8,
            proteinG: mockDishes[5].proteinPer100g * 1.8,
            carbsG: mockDishes[5].carbsPer100g * 1.8,
            fatG: mockDishes[5].fatPer100g * 1.8,
            fiberG: mockDishes[5].fiberPer100g * 1.8,
            notes: 'Com xoi deo nong.'
          },
          {
            id: `item-${dayNum}-lunch-2`,
            day: dayNum,
            mealType: 'lunch',
            dishId: mockDishes[1].id, // Com tam suon
            dishName: mockDishes[1].name,
            dishCategory: mockDishes[1].category,
            portionSizeG: 300,
            calories: mockDishes[1].caloriesPer100g * 3,
            proteinG: mockDishes[1].proteinPer100g * 3,
            carbsG: mockDishes[1].carbsPer100g * 3,
            fatG: mockDishes[1].fatPer100g * 3,
            fiberG: mockDishes[1].fiberPer100g * 3,
            notes: 'Suon nuong vua chin toi, khong bi kho.'
          }
        ]
      },
      {
        mealType: 'dinner',
        totalCalories: Math.round(dinnerCalories),
        totalProteinG: 30.5,
        totalCarbsG: 75.0,
        totalFatG: 15.0,
        totalFiberG: 8.5,
        items: [
          {
            id: `item-${dayNum}-dinner-1`,
            day: dayNum,
            mealType: 'dinner',
            dishId: mockDishes[5].id, // Com trang
            dishName: mockDishes[5].name,
            dishCategory: mockDishes[5].category,
            portionSizeG: 180,
            calories: mockDishes[5].caloriesPer100g * 1.8,
            proteinG: mockDishes[5].proteinPer100g * 1.8,
            carbsG: mockDishes[5].carbsPer100g * 1.8,
            fatG: mockDishes[5].fatPer100g * 1.8,
            fiberG: mockDishes[5].fiberPer100g * 1.8,
            notes: null
          },
          {
            id: `item-${dayNum}-dinner-2`,
            day: dayNum,
            mealType: 'dinner',
            dishId: mockDishes[2].id, // Canh chua ca loc
            dishName: mockDishes[2].name,
            dishCategory: mockDishes[2].category,
            portionSizeG: 350,
            calories: mockDishes[2].caloriesPer100g * 3.5,
            proteinG: mockDishes[2].proteinPer100g * 3.5,
            carbsG: mockDishes[2].carbsPer100g * 3.5,
            fatG: mockDishes[2].fatPer100g * 3.5,
            fiberG: mockDishes[2].fiberPer100g * 3.5,
            notes: 'Ăn nóng kèm cơm.'
          },
          {
            id: `item-${dayNum}-dinner-3`,
            day: dayNum,
            mealType: 'dinner',
            dishId: mockDishes[3].id, // Rau muong xao toi
            dishName: mockDishes[3].name,
            dishCategory: mockDishes[3].category,
            portionSizeG: 200,
            calories: mockDishes[3].caloriesPer100g * 2,
            proteinG: mockDishes[3].proteinPer100g * 2,
            carbsG: mockDishes[3].carbsPer100g * 2,
            fatG: mockDishes[3].fatPer100g * 2,
            fiberG: mockDishes[3].fiberPer100g * 2,
            notes: null
          }
        ]
      }
    ];

    if (includeSnack) {
      meals.push({
        mealType: 'snack',
        totalCalories: Math.round(snackCalories),
        totalProteinG: 5.25,
        totalCarbsG: 27.0,
        totalFatG: 3.3,
        totalFiberG: 1.5,
        items: [
          {
            id: `item-${dayNum}-snack-1`,
            day: dayNum,
            mealType: 'snack',
            dishId: mockDishes[4].id, // Sua chua nep cam
            dishName: mockDishes[4].name,
            dishCategory: mockDishes[4].category,
            portionSizeG: 150,
            calories: mockDishes[4].caloriesPer100g * 1.5,
            proteinG: mockDishes[4].proteinPer100g * 1.5,
            carbsG: mockDishes[4].carbsPer100g * 1.5,
            fatG: mockDishes[4].fatPer100g * 1.5,
            fiberG: mockDishes[4].fiberPer100g * 1.5,
            notes: 'Bao quan mat truoc khi an.'
          }
        ]
      });
    }

    const totalCals = meals.reduce((acc, m) => acc + m.totalCalories, 0);
    const totalProt = meals.reduce((acc, m) => acc + m.totalProteinG, 0);
    const totalCarb = meals.reduce((acc, m) => acc + m.totalCarbsG, 0);
    const totalFat = meals.reduce((acc, m) => acc + m.totalFatG, 0);
    const totalFib = meals.reduce((acc, m) => acc + m.totalFiberG, 0);

    const flatItems = meals.reduce((acc, m) => [...acc, ...m.items], []);

    return {
      day: dayNum,
      totalCalories: totalCals,
      totalProteinG: parseFloat(totalProt.toFixed(1)),
      totalCarbsG: parseFloat(totalCarb.toFixed(1)),
      totalFatG: parseFloat(totalFat.toFixed(1)),
      totalFiberG: parseFloat(totalFib.toFixed(1)),
      meals,
      items: flatItems
    };
  });

  const totalCalsAll = days.reduce((acc, d) => acc + d.totalCalories, 0);
  const totalProtAll = days.reduce((acc, d) => acc + d.totalProteinG, 0);
  const totalCarbAll = days.reduce((acc, d) => acc + d.totalCarbsG, 0);
  const totalFatAll = days.reduce((acc, d) => acc + d.totalFatG, 0);
  const totalFibAll = days.reduce((acc, d) => acc + d.totalFiberG, 0);

  return {
    id,
    userId: DEMO_USER_ID,
    name: name || 'Thuc don 7 ngay',
    description: 'Generated by NutriPlan mock meal plan engine v1.5.',
    durationDays: 7,
    startDate,
    endDate,
    generatedBy: 'algorithm',
    status: 'draft',
    targetCalories,
    targetProteinG: parseFloat((totalProtAll / 7).toFixed(1)),
    targetCarbsG: parseFloat((totalCarbAll / 7).toFixed(1)),
    targetFatG: parseFloat((totalFatAll / 7).toFixed(1)),
    totalCalories: totalCalsAll,
    totalProteinG: parseFloat(totalProtAll.toFixed(1)),
    totalCarbsG: parseFloat(totalCarbAll.toFixed(1)),
    totalFatG: parseFloat(totalFatAll.toFixed(1)),
    totalFiberG: parseFloat(totalFibAll.toFixed(1)),
    days
  };
};

// Generates a mock shopping list based on a meal plan
const generateMockShoppingList = (mealPlan: MealPlan, listName: string): ShoppingList => {
  const id = Math.random().toString(36).substring(2, 11);
  const weekItems: any[] = [];

  // Group dish ingredients
  mealPlan.days.forEach(day => {
    day.meals.forEach(meal => {
      meal.items.forEach(item => {
        const dish = mockDishes.find(d => d.id === item.dishId);
        if (dish && dish.ingredients) {
          dish.ingredients.forEach(ing => {
            const calculatedAmount = (ing.quantity * item.portionSizeG) / dish.servingSizeG;
            const existing = weekItems.find(w => w.ingredientId === ing.ingredientId || (ing.ingredientId === null && w.name === ing.name));

            if (existing) {
              existing.totalAmount += calculatedAmount;
              existing.sources.push({
                dishId: item.dishId,
                dishName: item.dishName,
                mealType: meal.mealType,
                day: day.day,
                amount: calculatedAmount,
                unit: ing.unit
              });
            } else {
              weekItems.push({
                id: `shop-item-${Math.random().toString(36).substring(2, 9)}`,
                ingredientId: ing.ingredientId,
                dishId: item.dishId,
                name: ing.name,
                category: ing.category,
                totalAmount: calculatedAmount,
                unit: ing.unit,
                isChecked: false,
                notes: null,
                sources: [{
                  dishId: item.dishId,
                  dishName: item.dishName,
                  mealType: meal.mealType,
                  day: day.day,
                  amount: calculatedAmount,
                  unit: ing.unit
                }]
              });
            }
          });
        }
      });
    });
  });

  // Category view mapping
  const categoryMap: { [cat: string]: any[] } = {};
  weekItems.forEach(item => {
    if (!categoryMap[item.category]) {
      categoryMap[item.category] = [];
    }
    categoryMap[item.category].push(item);
  });
  const byCategory = Object.keys(categoryMap).map(cat => ({
    category: cat,
    items: categoryMap[cat]
  }));

  // Day view mapping
  const byDay = mealPlan.days.map(day => {
    const dayMeals = day.meals.map(meal => {
      const mealCategoryMap: { [cat: string]: any[] } = {};

      meal.items.forEach(item => {
        const dish = mockDishes.find(d => d.id === item.dishId);
        if (dish && dish.ingredients) {
          dish.ingredients.forEach(ing => {
            const calculatedAmount = (ing.quantity * item.portionSizeG) / dish.servingSizeG;
            const cat = ing.category;
            if (!mealCategoryMap[cat]) {
              mealCategoryMap[cat] = [];
            }
            mealCategoryMap[cat].push({
              id: `shop-item-day-${Math.random().toString(36).substring(2, 9)}`,
              ingredientId: ing.ingredientId,
              dishId: item.dishId,
              name: ing.name,
              category: ing.category,
              totalAmount: calculatedAmount,
              unit: ing.unit,
              isChecked: false,
              notes: null
            });
          });
        }
      });

      const categories = Object.keys(mealCategoryMap).map(cat => ({
        category: cat,
        items: mealCategoryMap[cat]
      }));

      return {
        mealType: meal.mealType,
        categories
      };
    });

    return {
      day: day.day,
      meals: dayMeals
    };
  });

  return {
    id,
    userId: DEMO_USER_ID,
    mealPlanId: mealPlan.id,
    name: listName || 'Danh sach mua sam tuan',
    status: 'active',
    generatedAt: new Date().toISOString(),
    week: {
      totalItems: weekItems.length,
      items: weekItems
    },
    byCategory,
    byDay
  };
};

// Seed initial draft plan in memory
const seedDefaultPlan = () => {
  if (mockMealPlans.length === 0) {
    const plan = generateMockMealPlan('Thuc don mau tang co giam mo', 1800, true, new Date().toISOString().split('T')[0]);
    plan.status = 'active'; // make it active default
    mockMealPlans.push(plan);

    const sList = generateMockShoppingList(plan, 'Danh sach di cho tuan mau');
    mockShoppingLists.push(sList);
  }
};
seedDefaultPlan();

// API Client definition
export const apiClient = {
  // Helper for requests
  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${path}`;

    try {
      let response = await fetch(url, { ...options, headers: buildHeaders(options) });

      if (response.status === 401 && tokenStore.getRefreshToken() && !isAuthRefreshExcluded(path)) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          response = await fetch(url, { ...options, headers: buildHeaders(options) });
        }
      }

      if (!response.ok) {
        let errorData = null;
        try {
          errorData = await response.json();
        } catch {
          // ignore
        }
        throw new ApiClientError(
          errorData?.message || `API error: ${response.status}`,
          response.status,
          errorData?.code,
          errorData?.errors
        );
      }
      if (response.status === 204) {
        return {} as T;
      }
      return await response.json() as T;
    } catch (err: any) {
      console.error(`Fetch failed for URL: ${url}`, err);
      throw err; // Strict throw. Under VITE_ENABLE_MOCKS=false we don't catch to fall back to mocks.
    }
  },

  // Auth APIs
  async register(request: { email: string; password: string; fullName: string }): Promise<AuthMessageResponse> {
    return this.request<AuthMessageResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(request)
    });
  },

  async login(request: { email: string; password: string }): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(request)
    });
    tokenStore.setTokens(response.accessToken, response.refreshToken);
    return response;
  },

  async loginWithGoogle(idToken: string): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken })
    });
    tokenStore.setTokens(response.accessToken, response.refreshToken);
    return response;
  },

  async forgotPassword(email: string): Promise<AuthMessageResponse> {
    return this.request<AuthMessageResponse>('/auth/password/forgot', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  async resetPassword(email: string, token: string, newPassword: string): Promise<AuthMessageResponse> {
    return this.request<AuthMessageResponse>('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify({ email, token, newPassword })
    });
  },

  async sendEmailVerification(email: string): Promise<AuthMessageResponse> {
    return this.request<AuthMessageResponse>('/auth/email/verify/send', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  async confirmEmail(email: string, token: string): Promise<AuthMessageResponse> {
    return this.request<AuthMessageResponse>('/auth/email/verify/confirm', {
      method: 'POST',
      body: JSON.stringify({ email, token })
    });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<AuthMessageResponse> {
    return this.request<AuthMessageResponse>('/auth/password/change', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },

  async deleteMyAccount(request: { currentPassword?: string; confirmationText: string }): Promise<AuthMessageResponse> {
    const response = await this.request<AuthMessageResponse>('/account/me', {
      method: 'DELETE',
      body: JSON.stringify(request)
    });
    tokenStore.clear();
    return response;
  },

  async logout(): Promise<void> {
    const refreshToken = tokenStore.getRefreshToken();
    if (refreshToken) {
      try {
        await this.request<void>('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken })
        });
      } catch {
        // Logout should still clear local session if the API is unavailable.
      }
    }
    tokenStore.clear();
  },

  async getMe(): Promise<AuthUser> {
    return this.request<AuthUser>('/auth/me');
  },

  async getMyProfile(): Promise<UserProfile> {
    return this.request<UserProfile>('/profile/me');
  },

  async updateMyProfile(request: UpsertProfileRequest): Promise<UserProfile> {
    return this.request<UserProfile>('/profile/me', {
      method: 'PUT',
      body: JSON.stringify(request)
    });
  },

  async completeOnboarding(request: UpsertProfileRequest): Promise<UserProfile> {
    return this.request<UserProfile>('/profile/onboarding', {
      method: 'POST',
      body: JSON.stringify(request)
    });
  },

  async getNutritionTarget(): Promise<NutritionTarget> {
    return this.request<NutritionTarget>('/profile/nutrition-target');
  },

  // Health APIs
  async checkHealth(): Promise<HealthStatus> {
    if (ENABLE_MOCKS) {
      return {
        status: 'Healthy',
        database: 'Connected (Mock Mode)',
        timestamp: new Date().toISOString()
      };
    }
    return this.request<HealthStatus>('/health');
  },

  // Dishes APIs
  async getDishes(params: {
    search?: string;
    category?: string;
    dataQuality?: string;
    isActive?: boolean;
    missingImage?: boolean;
    missingIngredients?: boolean;
    missingRecipeSteps?: boolean;
    missingTags?: boolean;
    page?: number;
    pageSize?: number;
    activeOnly?: boolean;
  } = {}): Promise<DishListResponse> {
    if (ENABLE_MOCKS) {
      let filtered = [...mockDishes];
      if (params.search) {
        const query = params.search.toLowerCase().trim();
        filtered = filtered.filter(d =>
          d.name.toLowerCase().includes(query) ||
          d.normalizedName.toLowerCase().includes(query)
        );
      }
      if (params.category) {
        filtered = filtered.filter(d => d.category === params.category);
      }

      const page = params.page || 1;
      const pageSize = params.pageSize || 20;
      const items = filtered.slice((page - 1) * pageSize, page * pageSize);

      return {
        items,
        total: filtered.length,
        page,
        pageSize
      };
    }

    const searchParams = new URLSearchParams();
    if (params.search) searchParams.append('search', params.search);
    if (params.category) searchParams.append('category', params.category);
    if (params.dataQuality) searchParams.append('dataQuality', params.dataQuality);
    if (typeof params.isActive === 'boolean') searchParams.append('isActive', String(params.isActive));
    if (typeof params.missingImage === 'boolean') searchParams.append('missingImage', String(params.missingImage));
    if (typeof params.missingIngredients === 'boolean') searchParams.append('missingIngredients', String(params.missingIngredients));
    if (typeof params.missingRecipeSteps === 'boolean') searchParams.append('missingRecipeSteps', String(params.missingRecipeSteps));
    if (typeof params.missingTags === 'boolean') searchParams.append('missingTags', String(params.missingTags));
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.pageSize) searchParams.append('pageSize', params.pageSize.toString());
    if (typeof params.activeOnly === 'boolean') searchParams.append('activeOnly', String(params.activeOnly));

    return this.request<DishListResponse>(`/dishes?${searchParams.toString()}`);
  },

  async getDishQaReport(): Promise<DishQaReport> {
    return this.request<DishQaReport>('/dishes/qa/report');
  },

  async updateDishTags(id: string, tags: string[]): Promise<Dish> {
    return this.request<Dish>(`/dishes/${id}/tags`, {
      method: 'PUT',
      body: JSON.stringify({ tags })
    });
  },

  async updateDishMetadata(id: string, request: UpdateDishMetadataRequest): Promise<Dish> {
    return this.request<Dish>(`/dishes/${id}/metadata`, {
      method: 'PATCH',
      body: JSON.stringify(request)
    });
  },

  async uploadDishImage(id: string, file: File): Promise<Dish> {
    const formData = new FormData();
    formData.append('file', file);

    return this.request<Dish>(`/dishes/${id}/image`, {
      method: 'POST',
      body: formData
    });
  },

  async updateDishIngredients(id: string, request: UpdateDishIngredientsRequest): Promise<Dish> {
    return this.request<Dish>(`/dishes/${id}/ingredients`, {
      method: 'PUT',
      body: JSON.stringify(request)
    });
  },

  async updateDishRecipeSteps(id: string, request: UpdateDishRecipeStepsRequest): Promise<Dish> {
    return this.request<Dish>(`/dishes/${id}/recipe-steps`, {
      method: 'PUT',
      body: JSON.stringify(request)
    });
  },

  async getDishById(id: string): Promise<Dish> {
    if (ENABLE_MOCKS) {
      const dish = mockDishes.find(d => d.id === id);
      if (!dish) throw new Error('Dish not found');
      return dish;
    }
    return this.request<Dish>(`/dishes/${id}`);
  },

  async getDishRecipe(id: string): Promise<DishRecipeResponse> {
    if (ENABLE_MOCKS) {
      const dish = mockDishes.find(d => d.id === id);
      if (!dish) throw new Error('Dish not found');
      return {
        id: dish.id,
        name: dish.name,
        servingSizeG: dish.servingSizeG,
        prepTimeMinutes: dish.prepTimeMinutes,
        cookTimeMinutes: dish.cookTimeMinutes,
        difficultyLevel: dish.difficultyLevel,
        ingredients: dish.ingredients || [],
        steps: dish.recipeSteps || []
      };
    }
    return this.request<DishRecipeResponse>(`/dishes/${id}/recipe`);
  },

  async getDishCategories(): Promise<string[]> {
    if (ENABLE_MOCKS) {
      return Array.from(new Set(mockDishes.map(d => d.category)));
    }
    return this.request<string[]>('/dishes/categories');
  },

  async getIngredients(params: {
    search?: string;
    category?: string;
    page?: number;
    pageSize?: number;
  } = {}): Promise<IngredientListResponse> {
    if (ENABLE_MOCKS) {
      const seen = new Map<string, IngredientListResponse['items'][number]>();
      mockDishes.forEach(dish => {
        dish.ingredients?.forEach(ingredient => {
          const key = ingredient.name.toLowerCase();
          if (!seen.has(key)) {
            seen.set(key, {
              id: ingredient.ingredientId,
              name: ingredient.name,
              normalizedName: key,
              category: ingredient.category,
              defaultUnit: ingredient.unit,
              notes: ingredient.notes
            });
          }
        });
      });

      const search = params.search?.trim().toLowerCase();
      const allItems = Array.from(seen.values())
        .filter(item => !search || item.name.toLowerCase().includes(search) || item.normalizedName.includes(search));

      return {
        items: allItems.slice(0, params.pageSize ?? 20),
        total: allItems.length,
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 20
      };
    }

    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    if (params.page) query.set('page', String(params.page));
    if (params.pageSize) query.set('pageSize', String(params.pageSize));

    return this.request<IngredientListResponse>(`/ingredients${query.toString() ? `?${query}` : ''}`);
  },

  async suggestPantryDishes(request: PantrySuggestDishesRequest): Promise<PantrySuggestDishesResponse> {
    if (ENABLE_MOCKS) {
      const normalized = request.ingredients.map(item => item.trim().toLowerCase()).filter(Boolean);
      const items = mockDishes.slice(0, request.maxResults || 8).map((dish, index) => ({
        dishId: dish.id,
        name: dish.name,
        category: dish.category,
        cuisineType: dish.cuisineType,
        description: dish.description,
        calories: Math.round(dish.caloriesPer100g * dish.servingSizeG / 100),
        proteinG: Math.round(dish.proteinPer100g * dish.servingSizeG / 100),
        carbsG: Math.round(dish.carbsPer100g * dish.servingSizeG / 100),
        fatG: Math.round(dish.fatPer100g * dish.servingSizeG / 100),
        fiberG: Math.round(dish.fiberPer100g * dish.servingSizeG / 100),
        servingSizeG: dish.servingSizeG,
        matchScore: Math.max(30, 86 - index * 7),
        matchedIngredients: normalized.slice(0, Math.min(2, normalized.length)),
        missingIngredients: ['hành lá', 'cà chua'].slice(0, index % 3),
        matchedCount: Math.min(2, normalized.length),
        totalIngredientCount: 4,
        reason: 'Mock: món này dùng được một phần nguyên liệu bạn đang có và có thể cân nhắc thay vào bữa hôm nay.',
        prepTimeMinutes: dish.prepTimeMinutes,
        cookTimeMinutes: dish.cookTimeMinutes,
        difficultyLevel: dish.difficultyLevel,
        tags: dish.tags || []
      }));

      return { inputIngredients: request.ingredients, items };
    }

    return this.request<PantrySuggestDishesResponse>('/pantry/suggest-dishes', {
      method: 'POST',
      body: JSON.stringify(request)
    });
  },

  // Meal Plan APIs
  async getMealPlans(params: { status?: string; page?: number; pageSize?: number } = {}): Promise<MealPlanListResponse> {
    if (ENABLE_MOCKS) {
      let filtered = [...mockMealPlans];
      if (params.status) {
        filtered = filtered.filter(p => p.status === params.status);
      }
      const page = params.page || 1;
      const pageSize = params.pageSize || 20;

      const items = filtered.slice((page - 1) * pageSize, page * pageSize).map(p => ({
        id: p.id,
        userId: p.userId,
        name: p.name,
        status: p.status,
        durationDays: p.durationDays,
        startDate: p.startDate,
        endDate: p.endDate,
        totalCalories: p.totalCalories,
        targetCalories: p.targetCalories,
        createdAt: new Date().toISOString()
      }));

      return {
        items,
        total: filtered.length,
        page,
        pageSize
      };
    }

    const searchParams = new URLSearchParams();
    if (params.status) searchParams.append('status', params.status);
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.pageSize) searchParams.append('pageSize', params.pageSize.toString());

    return this.request<MealPlanListResponse>(`/meal-plans?${searchParams.toString()}`);
  },

  async getMealPlanById(id: string): Promise<MealPlan> {
    if (ENABLE_MOCKS) {
      const plan = mockMealPlans.find(p => p.id === id);
      if (!plan) throw new Error('Meal plan not found');
      return plan;
    }
    return this.request<MealPlan>(`/meal-plans/${id}`);
  },

  async getTodayRecommendation(date?: string): Promise<TodayRecommendation> {
    if (ENABLE_MOCKS) {
      const activePlan = mockMealPlans.find(p => p.status === 'active') || mockMealPlans[0];
      const selectedDay = activePlan?.days?.[0] || null;

      return {
        userId: DEMO_USER_ID,
        date: date || new Date().toISOString().split('T')[0],
        hasActiveMealPlan: Boolean(activePlan),
        mealPlanId: activePlan?.id || null,
        mealPlanName: activePlan?.name || null,
        dayNumber: selectedDay?.day || null,
        isDateInPlan: Boolean(activePlan),
        day: selectedDay,
        message: activePlan ? null : 'No active meal plan found.'
      };
    }

    const searchParams = new URLSearchParams();
    if (date) searchParams.append('date', date);

    return this.request<TodayRecommendation>(`/today?${searchParams.toString()}`);
  },

  async generateMealPlan(request: {
    name?: string;
    durationDays: number;
    targetCalories: number;
    includeSnack: boolean;
    preferredCuisine?: string;
    startDate: string;
  }): Promise<MealPlan> {
    if (ENABLE_MOCKS) {
      const newPlan = generateMockMealPlan(
        request.name || 'Thuc don cua toi',
        request.targetCalories,
        request.includeSnack,
        request.startDate
      );
      mockMealPlans.push(newPlan);
      return newPlan;
    }

    return this.request<MealPlan>('/meal-plans/generate', {
      method: 'POST',
      body: JSON.stringify({
        userId: DEMO_USER_ID,
        ...request
      })
    });
  },

  async generateMealPlanFromProfile(request: {
    name?: string;
    durationDays: number;
    startDate: string;
    activate?: boolean;
  }): Promise<MealPlan> {
    if (ENABLE_MOCKS) {
      return this.generateMealPlan({
        name: request.name,
        durationDays: request.durationDays,
        targetCalories: 2000,
        includeSnack: true,
        preferredCuisine: 'vietnamese',
        startDate: request.startDate
      });
    }

    return this.request<MealPlan>('/meal-plans/generate-from-profile', {
      method: 'POST',
      body: JSON.stringify(request)
    });
  },

  async activateMealPlan(id: string): Promise<MealPlan> {
    if (ENABLE_MOCKS) {
      // Set all other plans to archived/draft and this one to active
      mockMealPlans.forEach(p => {
        if (p.id === id) {
          p.status = 'active';
        } else if (p.status === 'active') {
          p.status = 'archived';
        }
      });
      return this.getMealPlanById(id);
    }
    return this.request<MealPlan>(`/meal-plans/${id}/activate`, { method: 'POST' });
  },

  async deleteMealPlan(id: string): Promise<void> {
    if (ENABLE_MOCKS) {
      mockMealPlans = mockMealPlans.filter(p => p.id !== id);
      return;
    }
    return this.request<void>(`/meal-plans/${id}`, { method: 'DELETE' });
  },

  async updateMealPlanItem(id: string, itemId: string, request: { portionSizeG?: number; dishId?: string; notes?: string }): Promise<MealPlan> {
    if (ENABLE_MOCKS) {
      const plan = mockMealPlans.find(p => p.id === id);
      if (!plan) throw new Error('Meal plan not found');

      let item: any = null;
      for (const day of plan.days) {
        for (const meal of day.meals) {
          const found = meal.items.find(it => it.id === itemId);
          if (found) {
            item = found;
            break;
          }
        }
        if (item) break;
      }

      if (!item) throw new Error('Meal plan item not found');

      if (request.dishId) {
        const dish = mockDishes.find(d => d.id === request.dishId);
        if (dish) {
          item.dishId = dish.id;
          item.dishName = dish.name;
          item.dishCategory = dish.category;
        }
      }

      if (request.portionSizeG) {
        const baseDish = mockDishes.find(d => d.id === item.dishId) || mockDishes[0];
        const ratio = request.portionSizeG / baseDish.servingSizeG;
        item.portionSizeG = request.portionSizeG;
        item.calories = Math.round(baseDish.caloriesPer100g * (request.portionSizeG / 100));
        item.proteinG = parseFloat((baseDish.proteinPer100g * ratio * (baseDish.servingSizeG / 100)).toFixed(1));
        item.carbsG = parseFloat((baseDish.carbsPer100g * ratio * (baseDish.servingSizeG / 100)).toFixed(1));
        item.fatG = parseFloat((baseDish.fatPer100g * ratio * (baseDish.servingSizeG / 100)).toFixed(1));
        item.fiberG = parseFloat((baseDish.fiberPer100g * ratio * (baseDish.servingSizeG / 100)).toFixed(1));
      }

      if (request.notes !== undefined) {
        item.notes = request.notes;
      }

      // Re-calculate macros
      plan.days.forEach(day => {
        day.meals.forEach(meal => {
          meal.totalCalories = meal.items.reduce((acc: number, it: any) => acc + it.calories, 0);
          meal.totalProteinG = parseFloat(meal.items.reduce((acc: number, it: any) => acc + it.proteinG, 0).toFixed(1));
          meal.totalCarbsG = parseFloat(meal.items.reduce((acc: number, it: any) => acc + it.carbsG, 0).toFixed(1));
          meal.totalFatG = parseFloat(meal.items.reduce((acc: number, it: any) => acc + it.fatG, 0).toFixed(1));
          meal.totalFiberG = parseFloat(meal.items.reduce((acc: number, it: any) => acc + it.fiberG, 0).toFixed(1));
        });

        day.totalCalories = day.meals.reduce((acc: number, m: any) => acc + m.totalCalories, 0);
        day.totalProteinG = parseFloat(day.meals.reduce((acc: number, m: any) => acc + m.totalProteinG, 0).toFixed(1));
        day.totalCarbsG = parseFloat(day.meals.reduce((acc: number, m: any) => acc + m.totalCarbsG, 0).toFixed(1));
        day.totalFatG = parseFloat(day.meals.reduce((acc: number, m: any) => acc + m.totalFatG, 0).toFixed(1));
        day.totalFiberG = parseFloat(day.meals.reduce((acc: number, m: any) => acc + m.totalFiberG, 0).toFixed(1));
      });

      plan.totalCalories = plan.days.reduce((acc, d) => acc + d.totalCalories, 0);
      plan.totalProteinG = parseFloat(plan.days.reduce((acc, d) => acc + d.totalProteinG, 0).toFixed(1));
      plan.totalCarbsG = parseFloat(plan.days.reduce((acc, d) => acc + d.totalCarbsG, 0).toFixed(1));
      plan.totalFatG = parseFloat(plan.days.reduce((acc, d) => acc + d.totalFatG, 0).toFixed(1));
      plan.totalFiberG = parseFloat(plan.days.reduce((acc, d) => acc + d.totalFiberG, 0).toFixed(1));

      return plan;
    }

    return this.request<MealPlan>(`/meal-plans/${id}/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(request)
    });
  },

  async deleteMealPlanItem(id: string, itemId: string): Promise<MealPlan> {
    if (ENABLE_MOCKS) {
      const plan = mockMealPlans.find(p => p.id === id);
      if (!plan) throw new Error('Meal plan not found');

      plan.days.forEach(day => {
        day.meals.forEach(meal => {
          meal.items = meal.items.filter((it: any) => it.id !== itemId);
        });
      });

      // Re-calculate macros
      plan.days.forEach(day => {
        day.meals.forEach(meal => {
          meal.totalCalories = meal.items.reduce((acc: number, it: any) => acc + it.calories, 0);
          meal.totalProteinG = parseFloat(meal.items.reduce((acc: number, it: any) => acc + it.proteinG, 0).toFixed(1));
          meal.totalCarbsG = parseFloat(meal.items.reduce((acc: number, it: any) => acc + it.carbsG, 0).toFixed(1));
          meal.totalFatG = parseFloat(meal.items.reduce((acc: number, it: any) => acc + it.fatG, 0).toFixed(1));
          meal.totalFiberG = parseFloat(meal.items.reduce((acc: number, it: any) => acc + it.fiberG, 0).toFixed(1));
        });

        day.totalCalories = day.meals.reduce((acc: number, m: any) => acc + m.totalCalories, 0);
        day.totalProteinG = parseFloat(day.meals.reduce((acc: number, m: any) => acc + m.totalProteinG, 0).toFixed(1));
        day.totalCarbsG = parseFloat(day.meals.reduce((acc: number, m: any) => acc + m.totalCarbsG, 0).toFixed(1));
        day.totalFatG = parseFloat(day.meals.reduce((acc: number, m: any) => acc + m.totalFatG, 0).toFixed(1));
        day.totalFiberG = parseFloat(day.meals.reduce((acc: number, m: any) => acc + m.totalFiberG, 0).toFixed(1));
      });

      plan.totalCalories = plan.days.reduce((acc, d) => acc + d.totalCalories, 0);
      plan.totalProteinG = parseFloat(plan.days.reduce((acc, d) => acc + d.totalProteinG, 0).toFixed(1));
      plan.totalCarbsG = parseFloat(plan.days.reduce((acc, d) => acc + d.totalCarbsG, 0).toFixed(1));
      plan.totalFatG = parseFloat(plan.days.reduce((acc, d) => acc + d.totalFatG, 0).toFixed(1));
      plan.totalFiberG = parseFloat(plan.days.reduce((acc, d) => acc + d.totalFiberG, 0).toFixed(1));

      return plan;
    }

    return this.request<MealPlan>(`/meal-plans/${id}/items/${itemId}`, { method: 'DELETE' });
  },

  // Shopping List APIs
  async getShoppingLists(params: { status?: string } = {}): Promise<ShoppingListListResponse> {
    if (ENABLE_MOCKS) {
      let filtered = [...mockShoppingLists];
      if (params.status) {
        filtered = filtered.filter(l => l.status === params.status);
      }
      const items = filtered.map(l => ({
        id: l.id,
        userId: l.userId,
        mealPlanId: l.mealPlanId,
        name: l.name,
        status: l.status,
        generatedAt: l.generatedAt,
        createdAt: l.generatedAt
      }));
      return {
        items,
        total: filtered.length,
        page: 1,
        pageSize: 20
      };
    }

    const searchParams = new URLSearchParams();
    if (params.status) searchParams.append('status', params.status);

    return this.request<ShoppingListListResponse>(`/shopping-lists?${searchParams.toString()}`);
  },

  async getShoppingListById(id: string): Promise<ShoppingList> {
    if (ENABLE_MOCKS) {
      const list = mockShoppingLists.find(l => l.id === id);
      if (!list) throw new Error('Shopping list not found');
      return list;
    }
    return this.request<ShoppingList>(`/shopping-lists/${id}`);
  },

  async generateShoppingListFromMealPlan(mealPlanId: string, name: string): Promise<ShoppingList> {
    if (ENABLE_MOCKS) {
      const mealPlan = mockMealPlans.find(p => p.id === mealPlanId);
      if (!mealPlan) throw new Error('Meal plan not found');
      const newList = generateMockShoppingList(mealPlan, name);
      // Remove any other active lists for simplicity or keep them
      mockShoppingLists.push(newList);
      return newList;
    }

    return this.request<ShoppingList>('/shopping-lists/from-meal-plan', {
      method: 'POST',
      body: JSON.stringify({ mealPlanId, name })
    });
  },

  async updateShoppingItemChecked(id: string, itemId: string, isChecked: boolean): Promise<ShoppingList> {
    if (ENABLE_MOCKS) {
      const list = mockShoppingLists.find(l => l.id === id);
      if (!list) throw new Error('Shopping list not found');

      // Helper to update checked status on specific lists
      const updateItem = (itemArray: any[]) => {
        const item = itemArray.find(i => i.id === itemId);
        if (item) item.isChecked = isChecked;
      };

      updateItem(list.week.items);
      list.byCategory.forEach(cat => updateItem(cat.items));
      list.byDay.forEach(day => {
        day.meals.forEach(meal => {
          meal.categories.forEach(cat => updateItem(cat.items));
        });
      });

      return list;
    }

    return this.request<ShoppingList>(`/shopping-lists/${id}/items/${itemId}/checked`, {
      method: 'PATCH',
      body: JSON.stringify({ isChecked })
    });
  },

  async addShoppingItem(id: string, request: {
    name: string;
    category: string;
    totalAmount: number;
    unit: string;
    notes?: string;
  }): Promise<ShoppingList> {
    if (ENABLE_MOCKS) {
      const list = mockShoppingLists.find(l => l.id === id);
      if (!list) throw new Error('Shopping list not found');

      const newItem = {
        id: `shop-item-custom-${Math.random().toString(36).substring(2, 9)}`,
        ingredientId: null,
        dishId: null,
        name: request.name,
        category: request.category,
        totalAmount: request.totalAmount,
        unit: request.unit,
        isChecked: false,
        notes: request.notes || 'User tu them'
      };

      list.week.items.push(newItem);
      list.week.totalItems = list.week.items.length;

      // Add to category
      let catGroup = list.byCategory.find(cat => cat.category === request.category);
      if (!catGroup) {
        catGroup = { category: request.category, items: [] };
        list.byCategory.push(catGroup);
      }
      catGroup.items.push(newItem);

      return list;
    }

    return this.request<ShoppingList>(`/shopping-lists/${id}/items`, {
      method: 'POST',
      body: JSON.stringify(request)
    });
  },

  async updateShoppingItem(id: string, itemId: string, request: Partial<ShoppingItem>): Promise<ShoppingList> {
    if (ENABLE_MOCKS) {
      const list = mockShoppingLists.find(l => l.id === id);
      if (!list) throw new Error('Shopping list not found');

      const updateItemObj = (item: any) => {
        if (request.name !== undefined) item.name = request.name;
        if (request.totalAmount !== undefined) item.totalAmount = request.totalAmount;
        if (request.unit !== undefined) item.unit = request.unit;
        if (request.isChecked !== undefined) item.isChecked = request.isChecked;
        if (request.notes !== undefined) item.notes = request.notes;
        if (request.category !== undefined) item.category = request.category;
      };

      const weekItem = list.week.items.find(i => i.id === itemId);
      if (weekItem) {
        const oldCategory = weekItem.category;
        updateItemObj(weekItem);

        // If category changed, we need to move it in byCategory groups
        if (request.category && request.category !== oldCategory) {
          // Remove from old category
          const oldCatGroup = list.byCategory.find(c => c.category === oldCategory);
          if (oldCatGroup) {
            oldCatGroup.items = oldCatGroup.items.filter(i => i.id !== itemId);
          }
          // Add to new category
          let newCatGroup = list.byCategory.find(c => c.category === request.category);
          if (!newCatGroup) {
            newCatGroup = { category: request.category, items: [] };
            list.byCategory.push(newCatGroup);
          }
          newCatGroup.items.push(weekItem);
        } else {
          // Update in place in category group
          list.byCategory.forEach(cat => {
            const catItem = cat.items.find(i => i.id === itemId);
            if (catItem) updateItemObj(catItem);
          });
        }
      }

      return list;
    }

    return this.request<ShoppingList>(`/shopping-lists/${id}/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(request)
    });
  },

  async deleteShoppingItem(id: string, itemId: string): Promise<ShoppingList> {
    if (ENABLE_MOCKS) {
      const list = mockShoppingLists.find(l => l.id === id);
      if (!list) throw new Error('Shopping list not found');

      list.week.items = list.week.items.filter(i => i.id !== itemId);
      list.week.totalItems = list.week.items.length;

      list.byCategory.forEach(cat => {
        cat.items = cat.items.filter(i => i.id !== itemId);
      });
      list.byCategory = list.byCategory.filter(cat => cat.items.length > 0);

      return list;
    }

    return this.request<ShoppingList>(`/shopping-lists/${id}/items/${itemId}`, {
      method: 'DELETE'
    });
  },

  async completeShoppingList(id: string): Promise<ShoppingList> {
    if (ENABLE_MOCKS) {
      const list = mockShoppingLists.find(l => l.id === id);
      if (!list) throw new Error('Shopping list not found');
      list.status = 'completed';
      return list;
    }
    return this.request<ShoppingList>(`/shopping-lists/${id}/complete`, { method: 'POST' });
  },

  async chatWithAiCoach(request: AiCoachChatRequest): Promise<AiCoachChatResponse> {
    if (ENABLE_MOCKS) {
      return {
        answer: 'AI Coach đang ở mock mode. Khi nối backend thật, câu trả lời sẽ dựa trên hồ sơ và thực đơn hôm nay.',
        warnings: [],
        sourcesUsed: ['mock'],
        isMedicalSensitive: false,
        answerType: 'meal_plan_context',
        quotaRemaining: null
      };
    }

    return this.request<AiCoachChatResponse>('/ai/coach/chat', {
      method: 'POST',
      body: JSON.stringify(request)
    });
  },

  async explainMealPlanItemWithAi(itemId: string): Promise<AiExplainResponse> {
    return this.request<AiExplainResponse>(`/ai/meal-plan/items/${itemId}/explain`, {
      method: 'POST'
    });
  },

  async getAiCoachHistory(take = 30): Promise<AiChatHistoryItem[]> {
    if (ENABLE_MOCKS) return [];
    return this.request<AiChatHistoryItem[]>(`/ai/coach/history?take=${take}`);
  },

  async getAiTodaySummary(): Promise<AiTodaySummaryResponse> {
    if (ENABLE_MOCKS) {
      return {
        answer: 'Hôm nay hãy ưu tiên ăn đúng các bữa chính, uống đủ nước và dùng danh sách món đã được engine cân khẩu phần.',
        warnings: [],
        sourcesUsed: ['mock'],
        isMedicalSensitive: false,
        answerType: 'meal_plan_context'
      };
    }

    return this.request<AiTodaySummaryResponse>('/ai/today/summary', {
      method: 'POST'
    });
  },

  async getAiSubstitutionAdvice(itemId: string): Promise<AiSubstitutionAdviceResponse> {
    return this.request<AiSubstitutionAdviceResponse>(`/ai/meal-plan/items/${itemId}/substitution-advice`, {
      method: 'POST'
    });
  },

  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return this.request<SubscriptionPlan[]>('/subscription/plans');
  },

  async getMySubscription(): Promise<Subscription | null> {
    return this.request<Subscription | null>('/subscription/me');
  },

  async getMyEntitlements(): Promise<EntitlementsResponse> {
    return this.request<EntitlementsResponse>('/me/entitlements');
  },

  async createVnpayPayment(planCode: string, returnUrl?: string): Promise<CreateVnpayPaymentResponse> {
    return this.request<CreateVnpayPaymentResponse>('/payments/vnpay/create', {
      method: 'POST',
      body: JSON.stringify({ planCode, returnUrl })
    });
  },

  async createPayosPayment(planCode: string, returnUrl?: string, cancelUrl?: string): Promise<CreatePayosPaymentResponse> {
    return this.request<CreatePayosPaymentResponse>('/payments/payos/create', {
      method: 'POST',
      body: JSON.stringify({ planCode, returnUrl, cancelUrl })
    });
  }
};
