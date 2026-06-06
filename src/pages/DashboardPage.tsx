import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Beef, Clock3, Droplets, Flame, RefreshCcw, Search, Sparkles, Wheat, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { Dish, DishRecipeResponse, EntitlementsResponse, MealPlan, MealPlanItem, NutritionTarget, TodayRecommendation, UserProfile } from '../api/types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorState, InlineNotice, LoadingState, PageHeader } from '../components/ui/FeedbackStates';
import { DishThumbnail, DishImagePlaceholder } from '../components/ui/DishImagePlaceholder';
import { ImagePreviewModal } from '../components/ui/ImagePreviewModal';
import { dishCategoryLabels, difficultyLabels, goalLabels, mealTypeLabels } from '../utils/labels';
import { formatNumber } from '../utils/format';
import { servingGramNote, servingLabel, servingWithCalories } from '../utils/servingDisplay';

const mealTimes: Record<string, string> = {
  breakfast: '07:00',
  lunch: '12:00',
  snack: '15:30',
  dinner: '19:00'
};

const isMealPlanQuotaMessage = (message?: string | null) => {
  if (!message) return false;

  const normalized = message.toLowerCase();
  return (
    normalized.includes('3 lượt tạo thực đơn miễn phí') ||
    normalized.includes('free meal plan') ||
    normalized.includes('nâng cấp premium') ||
    normalized.includes('upgrade premium')
  );
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [activePlan, setActivePlan] = useState<MealPlan | null>(null);
  const [todayRecommendation, setTodayRecommendation] = useState<TodayRecommendation | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [nutritionTarget, setNutritionTarget] = useState<NutritionTarget | null>(null);
  const [entitlements, setEntitlements] = useState<EntitlementsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dishImages, setDishImages] = useState<Record<string, string>>({});

  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [lightboxName, setLightboxName] = useState<string>('');
  const [lightboxCategory, setLightboxCategory] = useState<string>('');

  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiSummaryWarnings, setAiSummaryWarnings] = useState<string[]>([]);
  const [aiSummaryLoading, setAiSummaryLoading] = useState(false);

  const [recipeContext, setRecipeContext] = useState<MealPlanItem | null>(null);
  const [recipeData, setRecipeData] = useState<DishRecipeResponse | null>(null);
  const [recipeLoading, setRecipeLoading] = useState(false);

  const [swapItem, setSwapItem] = useState<MealPlanItem | null>(null);
  const [swapDishes, setSwapDishes] = useState<Dish[]>([]);
  const [swapSearch, setSwapSearch] = useState('');
  const [swapCategory, setSwapCategory] = useState('');
  const [swapLoading, setSwapLoading] = useState(false);

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);

    try {
      const [profileResult, targetResult, today, entitlementResult, dishesResult] = await Promise.allSettled([
        apiClient.getMyProfile(),
        apiClient.getNutritionTarget(),
        apiClient.getTodayRecommendation(toDateInputValue(new Date())),
        apiClient.getMyEntitlements(),
        apiClient.getDishes({ pageSize: 150 })
      ]);

      setProfile(profileResult.status === 'fulfilled' ? profileResult.value : null);
      setNutritionTarget(targetResult.status === 'fulfilled' ? targetResult.value : null);
      setEntitlements(entitlementResult.status === 'fulfilled' ? entitlementResult.value : null);

      if (dishesResult.status === 'fulfilled' && dishesResult.value?.items) {
        const map: Record<string, string> = {};
        dishesResult.value.items.forEach((d) => {
          if (d.imageUrl) {
            map[d.id] = d.imageUrl;
          }
        });
        setDishImages(map);
      }

      if (today.status !== 'fulfilled') throw today.reason;
      setTodayRecommendation(today.value);

      if (today.value.hasActiveMealPlan && today.value.mealPlanId) {
        setActivePlan(await apiClient.getMealPlanById(today.value.mealPlanId));
      } else {
        setActivePlan(null);
      }
    } catch (err: any) {
      setError(err?.message || 'Không thể tải gợi ý hôm nay. Vui lòng kiểm tra kết nối API.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const todayDay = useMemo(() => {
    if (todayRecommendation?.day) return todayRecommendation.day;
    return null;
  }, [todayRecommendation]);

  const hasPremium = Boolean(entitlements?.hasPremium);
  const mealPlanGenerateEntitlement = entitlements?.features.find((feature) => feature.featureCode === 'meal_plan_generate');
  const isQuotaBlocked = isMealPlanQuotaMessage(error);

  const generatePlan = async (days: 3 | 7 = 3) => {
    if (days === 7 && !hasPremium) {
      navigate('/pricing');
      return;
    }

    if (mealPlanGenerateEntitlement && !mealPlanGenerateEntitlement.allowed) {
      setError(hasPremium
        ? 'Bạn đã đạt giới hạn tạo thực đơn trong tháng này. Vui lòng thử lại vào tháng sau.'
        : 'Bạn đã dùng hết 3 lượt tạo thực đơn miễn phí trong tháng này. Hãy nâng cấp Premium để tiếp tục.');
      return;
    }

    setGenerating(true);
    setError(null);

    try {
      await apiClient.generateMealPlanFromProfile({
        name: days === 3 ? 'Kế hoạch 3 ngày đầu tiên' : 'Kế hoạch 7 ngày',
        durationDays: days,
        startDate: toDateInputValue(new Date()),
        activate: true
      });
      setAiSummary(null);
      await loadDashboardData();
    } catch (err: any) {
      setError(err?.message || 'Không thể tạo kế hoạch ăn uống từ hồ sơ.');
    } finally {
      setGenerating(false);
    }
  };

  const loadAiTodaySummary = async () => {
    setAiSummaryLoading(true);
    setError(null);

    try {
      const response = await apiClient.getAiTodaySummary();
      setAiSummary(response.answer);
      setAiSummaryWarnings(response.warnings);
    } catch (err: any) {
      setError(err?.message || 'Không thể gọi AI tóm tắt hôm nay.');
    } finally {
      setAiSummaryLoading(false);
    }
  };

  const viewRecipe = async (item: MealPlanItem) => {
    setRecipeContext(item);
    setRecipeData(null);
    setRecipeLoading(true);

    try {
      setRecipeData(await apiClient.getDishRecipe(item.dishId));
    } catch (err: any) {
      setRecipeContext(null);
      setError(err?.message || 'Không thể tải chi tiết món ăn.');
    } finally {
      setRecipeLoading(false);
    }
  };

  const openSwap = async (item: MealPlanItem) => {
    setSwapItem(item);
    setSwapSearch('');
    setSwapCategory(item.dishCategory || '');
    setSwapLoading(true);

    try {
      const dishes = await apiClient.getDishes({ pageSize: 80 });
      setSwapDishes(dishes.items);
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách món thay thế.');
    } finally {
      setSwapLoading(false);
    }
  };

  const swapDish = async (dishId: string) => {
    if (!activePlan || !swapItem) return;

    try {
      await apiClient.updateMealPlanItem(activePlan.id, swapItem.id, { dishId });
      setSwapItem(null);
      setAiSummary(null);
      await loadDashboardData();
    } catch (err: any) {
      setError(err?.message || 'Không thể đổi món.');
    }
  };

  const explanationFor = (item: MealPlanItem) => {
    if (item.explanation) return item.explanation;
    if (item.dishCategory === 'vegetable' || item.dishCategory === 'soup') {
      return 'Giúp bữa ăn cân bằng hơn, thêm chất xơ và giảm cảm giác nặng bụng.';
    }
    if (item.dishCategory === 'main') {
      return 'Bổ sung đạm chính cho bữa ăn, hỗ trợ no lâu và giữ năng lượng ổn định.';
    }
    return 'Khẩu phần đã được engine cân chỉnh theo mục tiêu và hồ sơ của bạn.';
  };

  const filteredSwapDishes = swapDishes.filter((dish) => {
    const query = swapSearch.trim().toLowerCase();
    const matchesSearch = !query || dish.name.toLowerCase().includes(query) || dish.normalizedName.toLowerCase().includes(query);
    const matchesCategory = !swapCategory || dish.category === swapCategory;
    return matchesSearch && matchesCategory;
  });

  const nextMealType = useMemo(() => {
    if (!todayDay?.meals || todayDay.meals.length === 0) return null;
    const now = new Date();
    const currentHour = now.getHours() + now.getMinutes() / 60;
    
    if (currentHour < 9.0) return 'breakfast';
    if (currentHour < 13.5) return 'lunch';
    if (currentHour < 16.5) return 'snack';
    if (currentHour < 21.0) return 'dinner';
    
    return 'breakfast';
  }, [todayDay]);

  const formattedDate = useMemo(() => {
    const now = new Date();
    const daysOfWeek = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dayName = daysOfWeek[now.getDay()];
    const dateNum = now.getDate();
    const monthNum = now.getMonth() + 1;
    const yearNum = now.getFullYear();
    return `${dayName}, ngày ${dateNum} tháng ${monthNum}, ${yearNum}`;
  }, []);

  const sortedMeals = useMemo(() => {
    if (!todayDay?.meals) return [];
    const order: Record<string, number> = { breakfast: 1, lunch: 2, snack: 3, dinner: 4 };
    return [...todayDay.meals].sort((a, b) => {
      const aVal = order[a.mealType] || 99;
      const bVal = order[b.mealType] || 99;
      return aVal - bVal;
    });
  }, [todayDay]);


  if (loading) return <LoadingState message="Đang chuẩn bị gợi ý hôm nay..." />;
  if (error && !isQuotaBlocked) return <ErrorState message={error} onRetry={loadDashboardData} />;

  if (!activePlan || !todayDay) {
    return (
      <div className="today-empty-centered">
        <Card className={`today-empty-card-simple${isQuotaBlocked ? ' is-quota-blocked' : ''}`}>
          <Badge variant="mint" className="badge-center">NutriPlan</Badge>
          <h2>{isQuotaBlocked ? 'Bạn đã dùng hết lượt tạo thực đơn miễn phí' : 'Thiết lập thực đơn hôm nay'}</h2>
          <p>
            {isQuotaBlocked
              ? 'Gói Free gồm 3 kế hoạch 3 ngày mỗi tháng. Bạn vẫn có thể xem và sử dụng các thực đơn đã tạo, hoặc nâng cấp Premium để tiếp tục tạo kế hoạch mới.'
              : 'NutriPlan giúp bạn thiết kế thực đơn lành mạnh dựa trên chỉ số cơ thể, mục tiêu sức khỏe và sở thích ẩm thực cá nhân. Bạn chưa có thực đơn nào hoạt động cho hôm nay.'}
          </p>

          {isQuotaBlocked ? (
            <div className="today-empty-quota-box">
              <span className="profile-box-title">Quyền lợi Premium:</span>
              <p>Tạo thực đơn 3 ngày hoặc 7 ngày, dùng quota cao hơn mỗi tháng, tạo danh sách đi chợ và sử dụng AI Coach nhiều hơn.</p>
            </div>
          ) : profile ? (
            <div className="today-empty-profile-box">
              <span className="profile-box-title">Thông tin hồ sơ sức khỏe:</span>
              <p>
                Mục tiêu: <strong>{goalLabels[profile.goal] || profile.goal}</strong> · Tần suất: <strong>{profile.mealsPerDay} bữa/ngày</strong>
                {nutritionTarget ? ` · Lượng calo đề xuất: ~${formatNumber(nutritionTarget.targetCalories)} kcal/ngày` : ''}
              </p>
            </div>
          ) : (
            <InlineNotice tone="warning" title="Yêu cầu thông tin:">
              Vui lòng cập nhật hồ sơ cá nhân trước để nhận gợi ý thực đơn chính xác nhất.
            </InlineNotice>
          )}

          <div className="today-empty-actions-simple">
            {isQuotaBlocked ? (
              <>
                <Link to="/pricing" style={{ textDecoration: 'none' }}>
                  <Button type="button" variant="primary" className="btn-pill">
                    <Sparkles size={16} />
                    Nâng cấp Premium
                  </Button>
                </Link>
                <Link to="/meal-plan" style={{ textDecoration: 'none' }}>
                  <Button type="button" variant="outline" className="btn-pill">
                    Xem thực đơn đã tạo
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Button type="button" variant="primary" disabled={generating || !profile} onClick={() => generatePlan(3)} className="btn-pill">
                  <Sparkles size={16} />
                  {generating ? 'Đang tạo thực đơn...' : 'Tạo kế hoạch 3 ngày'}
                </Button>

                <Link to="/pantry" style={{ textDecoration: 'none' }}>
                  <Button type="button" variant="outline" className="btn-pill">
                    Có gì nấu nấy
                  </Button>
                </Link>
              </>
            )}
            
            {!profile && (
              <Link to="/profile" style={{ textDecoration: 'none' }}>
                <Button type="button" variant="outline" className="btn-pill">Cập nhật hồ sơ</Button>
              </Link>
            )}
          </div>
          
          <div className="today-empty-tips-simple">
            <span>Mẹo:</span> Bạn có thể cập nhật dị ứng hoặc món ăn không thích trong Hồ sơ bất cứ lúc nào để hệ thống tự động loại bỏ khỏi thực đơn.
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="today-page">
      <PageHeader
        title="Hôm nay"
        description={`Kế hoạch hoạt động: ${todayRecommendation?.mealPlanName || activePlan.name}`}
        actions={(
          <div className="today-header-actions">
            <Button type="button" variant="outline" onClick={() => generatePlan(3)} disabled={generating} className="btn-sm btn-pill">
              <RefreshCcw size={14} />
              Tạo lại 3 ngày
            </Button>
            <Link to="/meal-plan" style={{ textDecoration: 'none' }}>
              <Button type="button" variant="primary" className="btn-sm btn-pill">
                Xem toàn bộ thực đơn <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        )}
      />

      {/* Daily summary card */}
      <Card className="today-welcome-card">
        <div className="today-welcome-header">
          <div className="welcome-title-row">
            <h3>Chào ngày mới, {profile?.displayName || 'Thành viên'}!</h3>
            <Badge variant="mint">Hành trình hôm nay</Badge>
          </div>
          <p className="welcome-summary-text">
            Thực đơn đề xuất cho <strong>{formattedDate}</strong> · Mục tiêu: <strong>{profile ? goalLabels[profile.goal] || profile.goal : 'Dinh dưỡng cân bằng'}</strong> · Kế hoạch: <strong>Ngày {todayRecommendation?.dayNumber || todayDay.day}</strong>
          </p>
        </div>
      </Card>

      {/* Nutrition Summary Cards Grid */}
      <section className="today-metrics-section">
        <div className="today-metrics-grid">
          <Card className="metric-card is-primary">
            <div className="metric-card__icon"><Flame size={16} /></div>
            <div className="metric-card__content">
              <span className="metric-card__label">Năng lượng</span>
              <strong className="metric-card__value">
                {formatNumber(todayDay.totalCalories)}<small>kcal</small>
              </strong>
            </div>
          </Card>
          
          <Card className="metric-card">
            <div className="metric-card__icon"><Beef size={16} /></div>
            <div className="metric-card__content">
              <span className="metric-card__label">Đạm (Protein)</span>
              <strong className="metric-card__value">
                {todayDay.totalProteinG}<small>g</small>
              </strong>
            </div>
          </Card>
          
          <Card className="metric-card">
            <div className="metric-card__icon"><Wheat size={16} /></div>
            <div className="metric-card__content">
              <span className="metric-card__label">Tinh bột (Carbs)</span>
              <strong className="metric-card__value">
                {todayDay.totalCarbsG}<small>g</small>
              </strong>
            </div>
          </Card>
          
          <Card className="metric-card">
            <div className="metric-card__icon"><Droplets size={16} /></div>
            <div className="metric-card__content">
              <span className="metric-card__label">Chất béo (Fat)</span>
              <strong className="metric-card__value">
                {todayDay.totalFatG}<small>g</small>
              </strong>
            </div>
          </Card>
        </div>
      </section>

      {/* Meals Timeline Display - Vietnamese Meal Combo */}
      <section className="today-meals-section">
        <h3 className="section-title-compact">Thực đơn hôm nay</h3>
        <div className="today-meals-list">
          {sortedMeals.map((meal) => {
            const isNext = meal.mealType === nextMealType;
            return (
              <div key={meal.mealType} className={`today-meal-block ${isNext ? 'is-next' : ''}`}>
                <Card className={`today-meal-combo-card ${isNext ? 'is-next-meal' : ''}`}>
                  {isNext && (
                    <div className="next-meal-badge">
                      <Clock3 size={12} /> Bữa ăn tiếp theo
                    </div>
                  )}

                  <div className="meal-combo-header">
                    <div className="meal-combo-title-row">
                      <span className="meal-time">{mealTimes[meal.mealType] || 'Trong ngày'}</span>
                      <h2>{mealTypeLabels[meal.mealType] || meal.mealType}</h2>
                    </div>
                    <span className="meal-total-calories">{formatNumber(meal.totalCalories)} kcal</span>
                  </div>

                  <div className="meal-combo-dishes">
                    {meal.items.map((item, index) => (
                      <div key={item.id} className="meal-combo-dish-row">
                        {index > 0 && <div className="dish-row-divider" />}
                        <div className="dish-row-content">
                          <DishThumbnail 
                            imageUrl={item.imageUrl || dishImages[item.dishId]} 
                            category={item.dishCategory} 
                            name={item.dishName} 
                            onClick={() => {
                              setLightboxImage(item.imageUrl || dishImages[item.dishId]);
                              setLightboxName(item.dishName);
                              setLightboxCategory(item.dishCategory);
                            }}
                          />
                          
                          <div className="dish-row-details">
                            <div className="dish-info-left">
                              <div className="dish-title-badge-row">
                                <h3>{item.dishName}</h3>
                                <Badge variant="mint">{dishCategoryLabels[item.dishCategory] || item.dishCategory}</Badge>
                              </div>
                              {explanationFor(item) && (
                                <div className="dish-why-tag-inline">
                                  {explanationFor(item)}
                                </div>
                              )}
                            </div>

                            <div className="dish-info-middle">
                              <span>{servingWithCalories(item, formatNumber)}</span>
                            </div>

                            <div className="dish-actions-right">
                              <button 
                                type="button" 
                                className="dish-action-link primary" 
                                onClick={() => viewRecipe(item)}
                              >
                                Công thức
                              </button>
                              <button 
                                type="button" 
                                className="dish-action-link secondary" 
                                onClick={() => openSwap(item)}
                              >
                                Đổi món
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Today Summary Coach */}
      <Card className="today-ai-summary-card">
        <div className="today-ai-summary__header">
          <div className="today-ai-summary__title-block">
            <div className="today-ai-badge"><Sparkles size={12} /> AI Coach tư vấn</div>
            <h2>Giải thích thực đơn hôm nay</h2>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={loadAiTodaySummary} disabled={aiSummaryLoading} className="btn-pill btn-sm">
            {aiSummaryLoading ? 'Đang phân tích...' : 'Phân tích nhanh'}
          </Button>
        </div>

        {aiSummary ? (
          <div className="today-ai-summary__body">{aiSummary}</div>
        ) : (
          <p className="dish-empty-note">
            AI Coach có thể phân tích thực đơn hôm nay để giúp bạn hiểu rõ lượng dinh dưỡng hỗ trợ cơ thể thế nào.
          </p>
        )}

        {aiSummaryWarnings.map((warning) => (
          <InlineNotice key={warning} tone="warning">{warning}</InlineNotice>
        ))}

        {/* Dynamic Prompt Suggestion Chips */}
        <div className="today-ai-chips-wrapper">
          <span className="chips-title">Hỏi nhanh AI Coach về bữa hôm nay:</span>
          <div className="ai-chips-list">
            {[
              'Vì sao thực đơn này phù hợp với tôi?',
              'Làm sao để bớt lượng dầu mỡ hôm nay?',
              'Có nên đổi cơm trắng thành gạo lứt?'
            ].map((prompt) => (
              <button 
                key={prompt} 
                type="button" 
                className="ai-prompt-chip" 
                onClick={() => navigate('/ai-coach', { state: { initialPrompt: prompt } })}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </Card>



      {recipeContext && (
        <div className="np-modal-backdrop" onClick={() => setRecipeContext(null)}>
          <Card className="np-modal-card" onClick={(event) => event.stopPropagation()}>
            <button className="np-modal-close" onClick={() => setRecipeContext(null)}><X size={20} /></button>
            {recipeLoading ? (
              <LoadingState message="Đang tải chi tiết món..." />
            ) : recipeData ? (
              <div className="dish-detail">
                {(() => {
                  const imageUrl = recipeContext.imageUrl || dishImages[recipeContext.dishId];
                  return imageUrl ? (
                    <div className="dish-detail__image">
                      <img src={imageUrl} alt={`Ảnh món ${recipeData.name}`} />
                    </div>
                  ) : (
                    <div style={{ position: 'relative', height: '160px', width: '100%', overflow: 'hidden', borderRadius: 'var(--radius-lg)' }}>
                      <DishImagePlaceholder category={recipeContext.dishCategory} height="100%" />
                    </div>
                  );
                })()}

                <div className="dish-detail__header">
                  <div>
                    <span className="eyebrow-cap">{mealTypeLabels[recipeContext.mealType] || recipeContext.mealType}</span>
                    <h2>{recipeData.name}</h2>
                    <div>
                      <Badge variant="shade">{dishCategoryLabels[recipeContext.dishCategory] || recipeContext.dishCategory}</Badge>
                      <Badge variant="mint">{difficultyLabels[recipeData.difficultyLevel] || recipeData.difficultyLevel}</Badge>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => { const item = recipeContext; setRecipeContext(null); openSwap(item); }} className="btn-pill">
                    <RefreshCcw size={14} /> Đổi món này
                  </Button>
                </div>

                <InlineNotice title="Lý do gợi ý:">{explanationFor(recipeContext)}</InlineNotice>

                <div className="dish-detail__stats">
                  <span><strong>{formatNumber(recipeContext.calories)}</strong> kcal</span>
                  <span><strong>{servingLabel(recipeContext)}</strong> khẩu phần</span>
                  {servingGramNote(recipeContext) && <span>{servingGramNote(recipeContext)}</span>}
                  <span><Clock3 size={14} /> {(recipeData.prepTimeMinutes || 0) + (recipeData.cookTimeMinutes || 0)} phút</span>
                </div>

                <section>
                  <h3>Nguyên liệu chính</h3>
                  <div className="ingredient-list">
                    {recipeData.ingredients.length > 0 ? recipeData.ingredients.map((ingredient) => (
                      <div key={ingredient.id} className="ingredient-row">
                        <span><strong>{ingredient.name}</strong>{ingredient.notes ? <small>{ingredient.notes}</small> : null}</span>
                        <span>{formatNumber(ingredient.quantity)} {ingredient.unit}</span>
                      </div>
                    )) : <p className="dish-empty-note">Chưa có dữ liệu nguyên liệu.</p>}
                  </div>
                </section>

                <section>
                  <h3>Cách nấu đơn giản</h3>
                  <div className="recipe-step-list">
                    {recipeData.steps.length > 0 ? recipeData.steps.map((step) => (
                      <div key={step.id} className="recipe-step">
                        <span>{step.stepNumber}</span>
                        <p>{step.instruction}{step.durationMinutes > 0 ? <small>{step.durationMinutes} phút</small> : null}</p>
                      </div>
                    )) : <p className="dish-empty-note">Chưa có hướng dẫn nấu.</p>}
                  </div>
                </section>
              </div>
            ) : null}
          </Card>
        </div>
      )}

      {swapItem && (
        <div className="np-modal-backdrop" onClick={() => setSwapItem(null)}>
          <Card className="np-modal-card" onClick={(event) => event.stopPropagation()}>
            <button className="np-modal-close" onClick={() => setSwapItem(null)}><X size={20} /></button>
            <h2 className="heading-sm">Đổi món cho {swapItem.dishName}</h2>
            <div className="swap-filter-grid">
              <div className="swap-search">
                <Search size={16} />
                <input className="np-input" value={swapSearch} onChange={(event) => setSwapSearch(event.target.value)} placeholder="Tìm món..." />
              </div>
              <select className="np-select" value={swapCategory} onChange={(event) => setSwapCategory(event.target.value)}>
                <option value="">Tất cả</option>
                {Object.entries(dishCategoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="swap-list">
              {swapLoading ? <LoadingState message="Đang tải món thay thế..." /> : filteredSwapDishes.map((dish) => (
                <button key={dish.id} className="np-swap-row" onClick={() => swapDish(dish.id)}>
                  <span><strong>{dish.name}</strong><small>{dishCategoryLabels[dish.category] || dish.category} · {dish.caloriesPer100g} kcal/100g</small></span>
                  <span>Chọn</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}

      <ImagePreviewModal
        isOpen={Boolean(lightboxImage)}
        imageUrl={lightboxImage}
        dishName={lightboxName}
        category={lightboxCategory}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};


function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
