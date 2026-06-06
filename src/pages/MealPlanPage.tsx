import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, CheckCircle, Edit2, Search, Sparkles, Trash2, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { AiSubstitutionAdviceResponse, Dish, DishRecipeResponse, EntitlementsResponse, MealPlan, MealPlanItem, MealPlanSummary } from '../api/types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Input } from '../components/ui/Input';
import { ErrorState, InlineNotice, LoadingState, PageHeader } from '../components/ui/FeedbackStates';
import { Toast, ToastState } from '../components/ui/Toast';
import { DishThumbnail, DishImagePlaceholder } from '../components/ui/DishImagePlaceholder';
import { ImagePreviewModal } from '../components/ui/ImagePreviewModal';
import { dishCategoryLabels, difficultyLabels, mealTypeLabels } from '../utils/labels';
import { formatDayName, formatNumber } from '../utils/format';
import { servingGramNote, servingLabel } from '../utils/servingDisplay';

type ConfirmAction =
  | { type: 'plan'; id: string }
  | { type: 'item'; planId: string; itemId: string }
  | null;

const mealTimes: Record<string, string> = {
  breakfast: '07:00',
  lunch: '12:00',
  snack: '15:30',
  dinner: '19:00'
};

const portionMultiplierOptions = [0.75, 1, 1.25, 1.5];

const personalizationLabels: Record<string, string> = {
  calorie_target: 'Mục tiêu calo',
  macro_target: 'Tỉ lệ dinh dưỡng',
  meal_composition: 'Cấu trúc bữa ăn',
  reduce_repetition: 'Giảm lặp món',
  goal_lose_weight: 'Mục tiêu giảm cân',
  goal_gain_weight: 'Mục tiêu tăng cân',
  goal_maintain_weight: 'Mục tiêu giữ cân',
  allergy_filter: 'Bộ lọc dị ứng',
  dislike_filter: 'Loại bỏ món ghét',
  disease_restriction: 'Hạn chế bệnh lý'
};

export const MealPlanPage: React.FC = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<MealPlanSummary[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null);
  const [entitlements, setEntitlements] = useState<EntitlementsResponse | null>(null);
  const [selectedDay, setSelectedDay] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);

  const [dishImages, setDishImages] = useState<Record<string, string>>({});

  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [lightboxName, setLightboxName] = useState<string>('');
  const [lightboxCategory, setLightboxCategory] = useState<string>('');

  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [formName, setFormName] = useState('Kế hoạch ăn uống của tôi');
  const [formDuration, setFormDuration] = useState<3 | 7>(3);
  const [formStartDate, setFormStartDate] = useState(toDateInputValue(new Date()));

  const [recipeContext, setRecipeContext] = useState<MealPlanItem | null>(null);
  const [recipeData, setRecipeData] = useState<DishRecipeResponse | null>(null);
  const [recipeLoading, setRecipeLoading] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);

  const [swapItem, setSwapItem] = useState<{ planId: string; item: MealPlanItem } | null>(null);
  const [swapDishes, setSwapDishes] = useState<Dish[]>([]);
  const [swapSearch, setSwapSearch] = useState('');
  const [swapCategory, setSwapCategory] = useState('');
  const [swapLoading, setSwapLoading] = useState(false);
  const [aiSubstitutionAdvice, setAiSubstitutionAdvice] = useState<AiSubstitutionAdviceResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [editingPortionItemId, setEditingPortionItemId] = useState<string | null>(null);
  const [portionMultiplier, setPortionMultiplier] = useState(1);

  const loadData = async (selectId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const [response, entitlementResponse, dishesResult] = await Promise.all([
        apiClient.getMealPlans(),
        apiClient.getMyEntitlements().catch(() => null),
        apiClient.getDishes({ pageSize: 150 }).catch(() => null)
      ]);
      setPlans(response.items);
      setEntitlements(entitlementResponse);

      if (dishesResult?.items) {
        const map: Record<string, string> = {};
        dishesResult.items.forEach((d) => {
          if (d.imageUrl) {
            map[d.id] = d.imageUrl;
          }
        });
        setDishImages(map);
      }

      if (response.items.length === 0) {
        setSelectedPlan(null);
        setShowGenerateForm(true);
        return;
      }

      const active = response.items.find((plan) => plan.status === 'active');
      const targetId = selectId || active?.id || response.items[0].id;
      const fullPlan = await apiClient.getMealPlanById(targetId);
      setSelectedPlan(fullPlan);
      setSelectedDay(1);
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách thực đơn.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const mealPlanGenerateEntitlement = entitlements?.features.find((feature) => feature.featureCode === 'meal_plan_generate');
  const mealPlanGenerateLimit = mealPlanGenerateEntitlement?.limit ?? null;
  const mealPlanGenerateRemaining = mealPlanGenerateEntitlement?.remaining ?? null;
  const mealPlanGenerateUsed = mealPlanGenerateEntitlement?.used ?? mealPlanGenerateEntitlement?.usedToday ?? 0;
  const todayInputValue = toDateInputValue(new Date());

  const generatePlan = async (event: React.FormEvent) => {
    event.preventDefault();
    if (formStartDate < todayInputValue) {
      setToast({ tone: 'error', message: 'Ngày bắt đầu không được nhỏ hơn hôm nay.' });
      return;
    }

    const overlappingPlan = findOverlappingPlan(plans, formStartDate, formDuration);
    if (overlappingPlan) {
      setToast({
        tone: 'error',
        message: `Khoảng ngày đã chọn trùng với "${overlappingPlan.name}" (${formatDateRange(overlappingPlan.startDate, overlappingPlan.endDate)}). Hãy chọn ngày khác hoặc xóa/lưu trữ thực đơn cũ.`
      });
      return;
    }

    if (formDuration === 7 && !entitlements?.hasPremium) {
      setToast({ tone: 'info', message: 'Kế hoạch 7 ngày là tính năng Premium. Hãy nâng cấp để dùng.' });
      navigate('/pricing');
      return;
    }

    if (mealPlanGenerateEntitlement && !mealPlanGenerateEntitlement.allowed) {
      setToast({
        tone: 'info',
        message: entitlements?.hasPremium
          ? 'Bạn đã đạt giới hạn tạo thực đơn trong tháng này. Vui lòng thử lại vào tháng sau.'
          : 'Bạn đã dùng hết 3 lượt tạo thực đơn miễn phí trong tháng này. Hãy nâng cấp Premium để tiếp tục.'
      });
      if (!entitlements?.hasPremium) navigate('/pricing');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const plan = await apiClient.generateMealPlanFromProfile({
        name: formName.trim() || 'Kế hoạch ăn uống của tôi',
        durationDays: formDuration,
        startDate: formStartDate,
        activate: true
      });
      setShowGenerateForm(false);
      setToast({ tone: 'success', message: 'Đã tạo và kích hoạt thực đơn mới.' });
      await loadData(plan.id);
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể tạo thực đơn từ hồ sơ.' });
    } finally {
      setSaving(false);
    }
  };

  const activatePlan = async (id: string) => {
    setSaving(true);
    try {
      await apiClient.activateMealPlan(id);
      setToast({ tone: 'success', message: 'Đã kích hoạt thực đơn.' });
      await loadData(id);
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể kích hoạt thực đơn.' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!confirmAction) return;
    setSaving(true);
    try {
      if (confirmAction.type === 'plan') {
        await apiClient.deleteMealPlan(confirmAction.id);
        setToast({ tone: 'success', message: 'Đã xóa thực đơn.' });
        await loadData();
      } else {
        setSelectedPlan(await apiClient.deleteMealPlanItem(confirmAction.planId, confirmAction.itemId));
        setToast({ tone: 'success', message: 'Đã xóa món khỏi thực đơn.' });
      }
      setConfirmAction(null);
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể xóa dữ liệu.' });
    } finally {
      setSaving(false);
    }
  };

  const generateShoppingList = async (plan: MealPlan) => {
    if (!entitlements?.hasPremium) {
      setToast({ tone: 'info', message: 'Danh sách đi chợ là tính năng Premium. Hãy nâng cấp để dùng.' });
      navigate('/pricing');
      return;
    }

    setSaving(true);
    try {
      await apiClient.generateShoppingListFromMealPlan(plan.id, `Danh sách đi chợ cho ${plan.name}`);
      setToast({ tone: 'success', message: 'Đã tạo danh sách đi chợ.' });
      navigate('/shopping');
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể tạo danh sách đi chợ.' });
    } finally {
      setSaving(false);
    }
  };

  const viewRecipe = async (item: MealPlanItem) => {
    setRecipeContext(item);
    setRecipeData(null);
    setAiExplanation(null);
    setRecipeLoading(true);
    try {
      setRecipeData(await apiClient.getDishRecipe(item.dishId));
    } catch (err: any) {
      setRecipeContext(null);
      setToast({ tone: 'error', message: err?.message || 'Không thể tải công thức món ăn.' });
    } finally {
      setRecipeLoading(false);
    }
  };

  const savePortion = async (planId: string, item: MealPlanItem) => {
    if (portionMultiplier <= 0) return;
    const portionSizeG = Math.max(1, Math.round(getPortionBaseGrams(item) * portionMultiplier));
    setSaving(true);
    try {
      setSelectedPlan(await apiClient.updateMealPlanItem(planId, item.id, { portionSizeG }));
      setEditingPortionItemId(null);
      setToast({ tone: 'success', message: 'Đã cập nhật khẩu phần.' });
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể cập nhật khẩu phần.' });
    } finally {
      setSaving(false);
    }
  };

  const openSwap = async (planId: string, item: MealPlanItem) => {
    setSwapItem({ planId, item });
    setSwapSearch('');
    setSwapCategory(item.dishCategory);
    setAiSubstitutionAdvice(null);
    setSwapLoading(true);
    try {
      const dishes = await apiClient.getDishes({ pageSize: 80 });
      setSwapDishes(dishes.items);
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể tải món thay thế.' });
    } finally {
      setSwapLoading(false);
    }
  };

  const swapDish = async (dishId: string) => {
    if (!swapItem || !selectedPlan) return;
    setSaving(true);
    try {
      setSelectedPlan(await apiClient.updateMealPlanItem(selectedPlan.id, swapItem.item.id, { dishId }));
      setSwapItem(null);
      setAiSubstitutionAdvice(null);
      setToast({ tone: 'success', message: 'Đã đổi món.' });
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể đổi món.' });
    } finally {
      setSaving(false);
    }
  };

  const explainCurrentRecipeWithAi = async () => {
    if (!recipeContext) return;
    setAiLoading(true);
    try {
      const response = await apiClient.explainMealPlanItemWithAi(recipeContext.id);
      setAiExplanation(response.answer);
      if (response.warnings.length > 0) {
        setToast({ tone: 'info', message: response.warnings.join(' ') });
      }
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể gọi AI explain.' });
    } finally {
      setAiLoading(false);
    }
  };

  const loadAiSubstitutionAdvice = async () => {
    if (!swapItem) return;
    setAiLoading(true);
    try {
      setAiSubstitutionAdvice(await apiClient.getAiSubstitutionAdvice(swapItem.item.id));
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể gọi AI substitution advice.' });
    } finally {
      setAiLoading(false);
    }
  };

  const getDayDateLabel = (startDateStr: string, dayNum: number) => {
    try {
      const date = new Date(`${startDateStr}T00:00:00`);
      date.setDate(date.getDate() + (dayNum - 1));
      return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    } catch {
      return '';
    }
  };

  const currentDay = selectedPlan?.days.find((day) => day.day === selectedDay);
  const filteredSwapDishes = swapDishes.filter((dish) => {
    const query = swapSearch.trim().toLowerCase();
    const matchesSearch = !query || dish.name.toLowerCase().includes(query) || dish.normalizedName.toLowerCase().includes(query);
    const matchesCategory = !swapCategory || dish.category === swapCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading && !showGenerateForm) return <LoadingState message="Đang tải thực đơn..." />;
  if (error) return <ErrorState message={error} onRetry={() => loadData(selectedPlan?.id)} />;

  return (
    <div className="meal-plan-page">
      <PageHeader
        title="Thực đơn cá nhân"
        description="Tạo thực đơn từ hồ sơ sức khỏe, xem từng ngày, đổi món hoặc chỉnh khẩu phần khi cần."
        actions={(
          <Button variant="outline" onClick={() => setShowGenerateForm((value) => !value)} className="btn-pill btn-sm">
            {showGenerateForm ? 'Quay lại' : 'Tạo thực đơn mới'}
          </Button>
        )}
      />

      {showGenerateForm ? (
        <Card className="meal-plan-form-card">
          <h2>Tạo thực đơn từ hồ sơ</h2>
          <InlineNotice tone="info">
            Calories, macro, dị ứng và món không thích được lấy từ hồ sơ cá nhân. FE không cần tự tính các giá trị này.
          </InlineNotice>
          {!entitlements?.hasPremium && (
            <InlineNotice tone="warning" title="Gói Free:">
              Bạn có thể tạo thực đơn 3 ngày
              {mealPlanGenerateLimit ? `, còn ${mealPlanGenerateRemaining}/${mealPlanGenerateLimit} lượt trong tháng này` : ''}
              . Thực đơn 7 ngày và danh sách đi chợ cần Premium.
            </InlineNotice>
          )}
          {entitlements?.hasPremium && mealPlanGenerateLimit && (
            <InlineNotice tone="success" title="Premium:">
              Bạn đã dùng {mealPlanGenerateUsed}/{mealPlanGenerateLimit} lượt tạo thực đơn trong tháng này.
            </InlineNotice>
          )}
          <form onSubmit={generatePlan}>
            <Input label="Tên thực đơn" value={formName} onChange={(event) => setFormName(event.target.value)} />
            <div>
              <label className="form-label">Thời lượng</label>
              <select className="np-select" value={formDuration} onChange={(event) => setFormDuration(Number(event.target.value) as 3 | 7)}>
                <option value={3}>3 ngày - gợi ý nhanh</option>
                <option value={7}>7 ngày - kế hoạch tuần {entitlements?.hasPremium ? '' : '(Premium)'}</option>
              </select>
            </div>
            <Input label="Ngày bắt đầu" type="date" min={todayInputValue} value={formStartDate} onChange={(event) => setFormStartDate(event.target.value)} />
            <Button type="submit" disabled={saving}>{saving ? 'Đang tạo...' : 'Tạo và kích hoạt'}</Button>
          </form>
        </Card>
      ) : selectedPlan && currentDay ? (
        <>
          {/* 1. Unified Plan Control Card & Selector */}
          <Card className="meal-plan-control-card">
            <div className="meal-plan-control-header">
              <div className="meal-plan-selector-wrapper">
                <label className="control-label">Kế hoạch đang xem</label>
                {plans.length > 0 && (
                  <select
                    className="np-select meal-plan-dropdown"
                    value={selectedPlan.id}
                    onChange={async (event) => {
                      setLoading(true);
                      setSelectedPlan(await apiClient.getMealPlanById(event.target.value));
                      setSelectedDay(1);
                      setLoading(false);
                    }}
                  >
                    {plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} {plan.status === 'active' ? ' (Đang dùng)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              
              <div className="meal-plan-status-actions">
                <Badge variant={selectedPlan.status === 'active' ? 'mint' : 'shade'} className="status-badge-lg">
                  {selectedPlan.status === 'active' ? 'Đang dùng' : 'Bản nháp'}
                </Badge>
                <div className="meal-plan-header-action-buttons">
                  {selectedPlan.status !== 'active' && (
                    <Button variant="aloe" size="sm" disabled={saving} onClick={() => activatePlan(selectedPlan.id)} className="btn-pill">
                      <CheckCircle size={14} /> Kích hoạt thực đơn
                    </Button>
                  )}
                  <Button variant="outline" size="sm" disabled={saving} onClick={() => generateShoppingList(selectedPlan)} className="btn-pill">
                    Tạo danh sách đi chợ
                  </Button>
                  <button 
                    type="button" 
                    className="icon-danger delete-plan-btn" 
                    disabled={saving} 
                    onClick={() => setConfirmAction({ type: 'plan', id: selectedPlan.id })}
                    title="Xóa thực đơn"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
            
            <div className="meal-plan-details-grid">
              <div className="detail-item">
                <span className="detail-label">Thời gian áp dụng</span>
                <strong className="detail-value">
                  {new Date(selectedPlan.startDate).toLocaleDateString('vi-VN')} - {new Date(selectedPlan.endDate).toLocaleDateString('vi-VN')}
                </strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">Thời lượng kế hoạch</span>
                <strong className="detail-value">{selectedPlan.durationDays} ngày</strong>
              </div>
              {selectedPlan.days?.length > 0 && (
                <div className="detail-item">
                  <span className="detail-label">Năng lượng trung bình</span>
                  <strong className="detail-value">
                    {formatNumber(
                      Math.round(selectedPlan.days.reduce((acc, curr) => acc + curr.totalCalories, 0) / selectedPlan.days.length)
                    )} kcal/ngày
                  </strong>
                </div>
              )}
            </div>
          </Card>

          {/* 2. Personalization Info Section */}
          {selectedPlan.personalization && (
            <div className="personalization-chips-wrapper">
              <span className="personalization-title">Quy tắc cá nhân hóa:</span>
              <div className="personalization-chips">
                {selectedPlan.personalization.appliedRules.map((rule) => (
                  <span key={rule} className="personalization-chip">
                    {personalizationLabels[rule] || rule}
                  </span>
                ))}
                {selectedPlan.personalization.appliedRules.length === 0 && (
                  <span className="personalization-chip">Cơ bản</span>
                )}
              </div>
            </div>
          )}

          {/* 3. Day Tabs */}
          <div className="meal-plan-day-tabs">
            {selectedPlan.days.map((day) => {
              const dateLabel = getDayDateLabel(selectedPlan.startDate, day.day);
              return (
                <button
                  key={day.day}
                  className={`day-tab-btn ${selectedDay === day.day ? 'is-active' : ''}`}
                  onClick={() => setSelectedDay(day.day)}
                >
                  <span className="day-name">Ngày {day.day}</span>
                  {dateLabel && <span className="day-date">{dateLabel}</span>}
                </button>
              );
            })}
          </div>

          {/* 4. Selected Day Summary */}
          <div className="selected-day-nutrition-summary">
            <div className="summary-date-info">
              <h3>{formatDayName(selectedPlan.startDate, selectedDay)}</h3>
              <span className="total-kcal">{formatNumber(currentDay.totalCalories)} kcal đề xuất</span>
            </div>
            <div className="summary-macros-grid">
              <div className="macro-item">
                <span className="macro-dot protein" />
                <span className="macro-label">Đạm</span>
                <strong className="macro-val">{currentDay.totalProteinG}g</strong>
              </div>
              <div className="macro-item">
                <span className="macro-dot carbs" />
                <span className="macro-label">Tinh bột</span>
                <strong className="macro-val">{currentDay.totalCarbsG}g</strong>
              </div>
              <div className="macro-item">
                <span className="macro-dot fat" />
                <span className="macro-label">Chất béo</span>
                <strong className="macro-val">{currentDay.totalFatG}g</strong>
              </div>
            </div>
          </div>

          {/* 5. Grouped Meal combo lists */}
          <section className="meal-plan-meals">
            {currentDay.meals.map((meal) => (
              <div key={meal.mealType} className="meal-plan-meal-block">
                <Card className="today-meal-combo-card">
                  <div className="meal-combo-header">
                    <div className="meal-combo-title-row">
                      <span className="meal-time">{mealTimes[meal.mealType] || 'Trong ngày'}</span>
                      <h2>{mealTypeLabels[meal.mealType] || meal.mealType}</h2>
                    </div>
                    <span className="meal-total-calories">{formatNumber(meal.totalCalories)} kcal</span>
                  </div>

                  <div className="meal-combo-dishes">
                    {meal.items.map((item, index) => {
                      const explanationText = item.explanation || (
                        item.dishCategory === 'vegetable' || item.dishCategory === 'soup'
                          ? 'Giúp bữa ăn cân bằng hơn, thêm chất xơ và giảm cảm giác nặng bụng.'
                          : item.dishCategory === 'main'
                          ? 'Bổ sung đạm chính cho bữa ăn, hỗ trợ no lâu và giữ năng lượng ổn định.'
                          : 'Khẩu phần đã được engine cân chỉnh theo mục tiêu và hồ sơ của bạn.'
                      );
                      
                      return (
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
                                  <button 
                                    type="button" 
                                    className="dish-title-btn" 
                                    onClick={() => viewRecipe(item)}
                                  >
                                    {item.dishName}
                                  </button>
                                  <Badge variant="shade">{dishCategoryLabels[item.dishCategory] || item.dishCategory}</Badge>
                                </div>
                                {explanationText && (
                                  <div className="dish-why-tag-inline">
                                    {explanationText}
                                  </div>
                                )}
                              </div>

                              <div className="dish-info-middle">
                                {editingPortionItemId === item.id ? (
                                  <div className="portion-editor-inline" onClick={(e) => e.stopPropagation()}>
                                    <select
                                      className="np-input portion-input-sm"
                                      value={portionMultiplier}
                                      onChange={(event) => setPortionMultiplier(Number(event.target.value))}
                                      aria-label="Chọn mức khẩu phần"
                                    >
                                      {portionMultiplierOptions.map((option) => (
                                        <option key={option} value={option}>
                                          {formatPortionMultiplierLabel(option)}
                                        </option>
                                      ))}
                                    </select>
                                    <span className="portion-unit">
                                      {servingGramNote({ ...item, portionSizeG: Math.round(getPortionBaseGrams(item) * portionMultiplier) })}
                                    </span>
                                    <button 
                                      type="button" 
                                      className="portion-save-btn" 
                                      onClick={() => savePortion(selectedPlan.id, item)}
                                      title="Lưu"
                                    >
                                      <Check size={14} />
                                    </button>
                                    <button 
                                      type="button" 
                                      className="portion-cancel-btn" 
                                      onClick={() => setEditingPortionItemId(null)}
                                      title="Hủy"
                                    >
                                      <X size={14} />
                                    </button>
                                  </div>
                                ) : (
                                  <button 
                                    type="button" 
                                    className="portion-display-btn" 
                                    onClick={() => { setEditingPortionItemId(item.id); setPortionMultiplier(getCurrentPortionMultiplier(item)); }}
                                    title="Sửa khẩu phần"
                                  >
                                    <span>{servingLabel(item)}</span>
                                    <span className="divider-dot">·</span>
                                    <span className="kcal-text">{formatNumber(item.calories)} kcal</span>
                                    <Edit2 size={11} className="edit-icon-subtle" />
                                  </button>
                                )}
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
                                  onClick={() => openSwap(selectedPlan.id, item)}
                                >
                                  Đổi món
                                </button>
                                <button 
                                  type="button" 
                                  className="dish-action-link danger" 
                                  onClick={() => setConfirmAction({ type: 'item', planId: selectedPlan.id, itemId: item.id })}
                                  title="Xóa món"
                                >
                                  Xóa
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            ))}
          </section>
        </>
      ) : (
        <div className="meal-plan-empty-centered">
          <Card className="meal-plan-empty-card">
            <div className="empty-icon-wrap">
              <Sparkles size={24} />
            </div>
            <h2>Bạn chưa có thực đơn</h2>
            <p className="empty-desc">
              Tạo kế hoạch ăn uống cá nhân hóa dựa trên chỉ số cơ thể, mục tiêu sức khỏe và sở thích dinh dưỡng của bạn.
            </p>
            
            <div className="entitlements-info-box">
              <div className="info-row">
                <span className="badge-free">Gói Miễn Phí</span>
                <span className="info-text">Tối đa 3 kế hoạch thử mỗi tháng (3 ngày/lượt).</span>
              </div>
              <div className="info-row">
                <span className="badge-premium">Gói Premium</span>
                <span className="info-text">Không giới hạn thực đơn 7 ngày và tự động tạo danh sách đi chợ tiện lợi.</span>
              </div>
            </div>

            <div className="empty-actions">
              <Button 
                type="button" 
                variant="primary" 
                onClick={() => setShowGenerateForm(true)} 
                className="btn-pill"
              >
                Tạo kế hoạch ngay
              </Button>
              <Link to="/pantry" style={{ textDecoration: 'none' }}>
                <Button type="button" variant="outline" className="btn-pill">
                  Có gì nấu nấy
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      )}

      {recipeContext && (
        <div className="np-modal-backdrop" onClick={() => setRecipeContext(null)}>
          <Card className="np-modal-card" onClick={(event) => event.stopPropagation()}>
            <button className="np-modal-close" onClick={() => setRecipeContext(null)}><X size={20} /></button>
            {recipeLoading ? <LoadingState message="Đang tải công thức..." /> : recipeData && (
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
                    <h2>{recipeData.name}</h2>
                    <div>
                      <Badge variant="shade">{dishCategoryLabels[recipeContext.dishCategory] || recipeContext.dishCategory}</Badge>
                      <Badge variant="mint">{difficultyLabels[recipeData.difficultyLevel] || recipeData.difficultyLevel}</Badge>
                    </div>
                  </div>
                </div>
                <InlineNotice title="Vì sao hợp:">{recipeContext.explanation || 'Món này được chọn theo mục tiêu và khẩu phần hiện tại.'}</InlineNotice>
                <div className="dish-detail__stats">
                  <span><strong>{servingLabel(recipeContext)}</strong> khẩu phần</span>
                  {servingGramNote(recipeContext) && <span>{servingGramNote(recipeContext)}</span>}
                  <span><strong>{formatNumber(recipeContext.calories)}</strong> kcal</span>
                </div>
                <div>
                  <Button variant="outline" size="sm" onClick={explainCurrentRecipeWithAi} disabled={aiLoading}>
                    {aiLoading ? 'AI đang giải thích...' : 'Giải thích bằng AI'}
                  </Button>
                </div>
                {aiExplanation && (
                  <InlineNotice tone="success" title="AI Coach:">
                    {aiExplanation}
                  </InlineNotice>
                )}
                <section>
                  <h3>Nguyên liệu</h3>
                  <div className="ingredient-list">
                    {recipeData.ingredients.map((ingredient) => (
                      <div key={ingredient.id} className="ingredient-row">
                        <span><strong>{ingredient.name}</strong>{ingredient.notes ? <small>{ingredient.notes}</small> : null}</span>
                        <span>{formatNumber(ingredient.quantity)} {ingredient.unit}</span>
                      </div>
                    ))}
                  </div>
                </section>
                <section>
                  <h3>Cách nấu</h3>
                  <div className="recipe-step-list">
                    {recipeData.steps.map((step) => (
                      <div key={step.id} className="recipe-step">
                        <span>{step.stepNumber}</span>
                        <p>{step.instruction}{step.durationMinutes > 0 ? <small>{step.durationMinutes} phút</small> : null}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </Card>
        </div>
      )}

      {swapItem && (
        <div className="np-modal-backdrop" onClick={() => setSwapItem(null)}>
          <Card className="np-modal-card" onClick={(event) => event.stopPropagation()}>
            <button className="np-modal-close" onClick={() => setSwapItem(null)}><X size={20} /></button>
            <h2 className="heading-sm">Đổi món cho {swapItem.item.dishName}</h2>
            <div style={{ marginTop: '12px' }}>
              <Button variant="outline" size="sm" onClick={loadAiSubstitutionAdvice} disabled={aiLoading}>
                <Sparkles size={14} />
                {aiLoading ? 'AI đang gợi ý...' : 'Gợi ý thay thế bằng AI'}
              </Button>
            </div>
            {aiSubstitutionAdvice && (
              <InlineNotice tone="success" title="AI Coach:">
                {aiSubstitutionAdvice.message}
              </InlineNotice>
            )}
            {aiSubstitutionAdvice?.candidates.length ? (
              <div className="ai-apply-list">
                {aiSubstitutionAdvice.candidates.map((candidate) => (
                  <Card key={candidate.dishId} className="ai-apply-card">
                    <div>
                      <strong>{candidate.dishName}</strong>
                      <p>{candidate.reason}</p>
                    </div>
                    <Button size="sm" variant="primary" disabled={saving} onClick={() => swapDish(candidate.dishId)}>
                      Dùng món này
                    </Button>
                  </Card>
                ))}
              </div>
            ) : null}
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

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.type === 'plan' ? 'Xóa thực đơn?' : 'Xóa món khỏi thực đơn?'}
        message={confirmAction?.type === 'plan' ? 'Thao tác này sẽ xóa thực đơn và các món bên trong.' : 'Bạn có thể thêm hoặc đổi món khác sau khi xóa.'}
        confirmLabel="Xóa"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setConfirmAction(null)}
      />
      <Toast toast={toast} onClose={() => setToast(null)} />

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

function addDays(dateValue: string, days: number) {
  const date = new Date(`${dateValue}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
}

function findOverlappingPlan(plans: MealPlanSummary[], startDate: string, durationDays: number) {
  const endDate = addDays(startDate, durationDays - 1);
  return plans.find(plan =>
    (plan.status === 'draft' || plan.status === 'active') &&
    plan.startDate <= endDate &&
    plan.endDate >= startDate
  );
}

function formatDateRange(startDate: string, endDate: string) {
  return `${formatInputDate(startDate)} - ${formatInputDate(endDate)}`;
}

function formatInputDate(dateValue: string) {
  return new Date(`${dateValue}T00:00:00`).toLocaleDateString('vi-VN');
}

function getPortionBaseGrams(item: MealPlanItem) {
  return item.displayServingGrams || item.portionSizeG || 1;
}

function getCurrentPortionMultiplier(item: MealPlanItem) {
  const base = getPortionBaseGrams(item);
  const rawMultiplier = item.portionSizeG / base;
  const nearest = portionMultiplierOptions.reduce((best, option) =>
    Math.abs(option - rawMultiplier) < Math.abs(best - rawMultiplier) ? option : best
  );
  return nearest;
}

function formatPortionMultiplierLabel(multiplier: number) {
  if (multiplier === 0.75) return 'Ít hơn';
  if (multiplier === 1) return 'Vừa đủ';
  if (multiplier === 1.25) return 'Nhiều hơn';
  if (multiplier === 1.5) return 'Rất nhiều';
  return `${multiplier} phần`;
}
