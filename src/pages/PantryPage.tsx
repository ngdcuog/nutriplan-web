import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, ChefHat, Clock, Plus, Search, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { DishRecipeResponse, Ingredient, MealPlan, MealPlanItem, PantryDishSuggestion, UserProfile } from '../api/types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { InlineNotice, LoadingState, PageHeader } from '../components/ui/FeedbackStates';
import { Select } from '../components/ui/Select';
import { Toast, ToastState } from '../components/ui/Toast';
import { dishCategoryLabels, goalLabels, mealTypeLabels } from '../utils/labels';
import { formatNumber } from '../utils/format';

const defaultIngredientExamples = ['trứng', 'đậu hũ', 'rau muống', 'ức gà', 'cà chua', 'khoai lang'];

const difficultyLabels: Record<string, string> = {
  easy: 'Dễ nấu',
  medium: 'Trung bình',
  hard: 'Phức tạp'
};

export const PantryPage: React.FC = () => {
  const [inputValue, setInputValue] = useState('');
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [ingredientSuggestions, setIngredientSuggestions] = useState<Ingredient[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activePlan, setActivePlan] = useState<MealPlan | null>(null);
  const [selectedMealType, setSelectedMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('dinner');
  const [targetCalories, setTargetCalories] = useState<number | undefined>();
  const [suggestions, setSuggestions] = useState<PantryDishSuggestion[]>([]);
  const [selectedSuggestion, setSelectedSuggestion] = useState<PantryDishSuggestion | null>(null);
  const [selectedMealPlanItemId, setSelectedMealPlanItemId] = useState('');
  const [recipe, setRecipe] = useState<DishRecipeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    const loadContext = async () => {
      const [profileResult, plansResult] = await Promise.allSettled([
        apiClient.getMyProfile(),
        apiClient.getMealPlans({ status: 'active', pageSize: 1 })
      ]);

      if (profileResult.status === 'fulfilled') setProfile(profileResult.value);
      if (plansResult.status === 'fulfilled' && plansResult.value.items.length > 0) {
        const plan = await apiClient.getMealPlanById(plansResult.value.items[0].id);
        setActivePlan(plan);
        const todayItem = pickDefaultTodayItem(plan, selectedMealType);
        if (todayItem) {
          setSelectedMealPlanItemId(todayItem.id);
          setTargetCalories(Math.round(todayItem.calories));
        }
      }
    };

    loadContext();
  }, []);

  useEffect(() => {
    const keyword = inputValue.trim();
    if (keyword.length < 1) {
      setIngredientSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const response = await apiClient.getIngredients({ search: keyword, pageSize: 8 });
        if (!cancelled) {
          setIngredientSuggestions(response.items.filter(item => !ingredients.includes(item.name)));
        }
      } catch {
        if (!cancelled) setIngredientSuggestions([]);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [inputValue, ingredients]);

  useEffect(() => {
    if (!activePlan) return;
    const selectedItem = activePlan.days
      .flatMap(day => day.items)
      .find(item => item.id === selectedMealPlanItemId);
    if (selectedItem) {
      setSelectedMealType(selectedItem.mealType);
      setTargetCalories(Math.round(selectedItem.calories));
    }
  }, [activePlan, selectedMealPlanItemId]);

  const mealPlanOptions = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.days.flatMap(day =>
      day.items.map(item => ({
        value: item.id,
        label: `Ngày ${day.day} - ${mealTypeLabels[item.mealType] || item.mealType}: ${item.dishName}`
      }))
    );
  }, [activePlan]);

  const addIngredient = (rawValue?: string) => {
    const values = (rawValue || inputValue)
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);

    if (values.length === 0) return;
    setIngredients(current => Array.from(new Set([...current, ...values])));
    setInputValue('');
    setIngredientSuggestions([]);
  };

  const removeIngredient = (ingredient: string) => {
    setIngredients(current => current.filter(item => item !== ingredient));
  };

  const suggestDishes = async () => {
    if (ingredients.length === 0) {
      setToast({ tone: 'info', message: 'Hãy chọn ít nhất một nguyên liệu bạn đang có.' });
      return;
    }

    setLoading(true);
    setSelectedSuggestion(null);
    setRecipe(null);

    try {
      const response = await apiClient.suggestPantryDishes({
        ingredients,
        mealType: selectedMealType,
        targetCalories,
        goal: profile?.goal,
        maxResults: 10
      });
      setSuggestions(response.items);
      if (response.items.length === 0) {
        setToast({ tone: 'info', message: 'Chưa tìm được món phù hợp. Hãy thử chọn nguyên liệu phổ biến hơn.' });
      }
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể gợi ý món từ nguyên liệu hiện tại.' });
    } finally {
      setLoading(false);
    }
  };

  const openRecipe = async (suggestion: PantryDishSuggestion) => {
    setSelectedSuggestion(suggestion);
    setRecipe(null);
    try {
      setRecipe(await apiClient.getDishRecipe(suggestion.dishId));
    } catch {
      setRecipe(null);
    }
  };

  const replaceMealPlanItem = async (suggestion = selectedSuggestion) => {
    if (!activePlan || !suggestion || !selectedMealPlanItemId) return;
    setReplacing(true);
    try {
      const nextPlan = await apiClient.updateMealPlanItem(activePlan.id, selectedMealPlanItemId, {
        dishId: suggestion.dishId,
        portionSizeG: suggestion.servingSizeG,
        notes: `Đổi từ Có gì nấu nấy: dùng nguyên liệu ${ingredients.join(', ')}`
      });
      setActivePlan(nextPlan);
      setSelectedSuggestion(suggestion);
      setToast({ tone: 'success', message: `Đã thay món bằng ${suggestion.name}.` });
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể thay món trong thực đơn.' });
    } finally {
      setReplacing(false);
    }
  };

  const getMatchScoreBadge = (score: number) => {
    if (score >= 85) return <Badge variant="success">Rất phù hợp</Badge>;
    if (score >= 50) return <Badge variant="mint">Phù hợp</Badge>;
    return <Badge variant="shade">Cần thêm nguyên liệu</Badge>;
  };

  return (
    <div className="pantry-page">
      <PageHeader
        title="Có gì nấu nấy"
        description="Chọn nguyên liệu đang có, NutriPlan gợi ý món Việt phù hợp mục tiêu và có thể thay vào thực đơn hôm nay."
      />

      <div className="pantry-layout">
        <Card className="pantry-builder">
          <div className="pantry-builder__header">
            <div className="pantry-builder__icon"><ChefHat size={20} /></div>
            <div>
              <h2>Nguyên liệu sẵn có</h2>
              <p>Tìm và nhập nhanh các nguyên liệu hiện có trong bếp của bạn.</p>
            </div>
          </div>

          <form
            className="pantry-input-row"
            onSubmit={(event) => {
              event.preventDefault();
              addIngredient();
            }}
          >
            <div className="pantry-autocomplete">
              <input
                className="np-input"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                placeholder="Ví dụ: trứng, đậu hũ, rau muống, ức gà..."
              />
              {ingredientSuggestions.length > 0 && (
                <div className="pantry-autocomplete__menu">
                  {ingredientSuggestions.map(ingredient => (
                    <button
                      key={ingredient.id}
                      type="button"
                      onClick={() => addIngredient(ingredient.name)}
                    >
                      <strong>{ingredient.name}</strong>
                      <span>{ingredient.category} · {ingredient.defaultUnit}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Button type="submit" variant="outline" className="add-ingredient-btn"><Plus size={16} /> Thêm</Button>
          </form>

          {/* Tag Chips Area */}
          <div className="pantry-chip-row">
            {ingredients.map(ingredient => (
              <button key={ingredient} type="button" className="pantry-chip" onClick={() => removeIngredient(ingredient)} title="Click để xóa">
                {ingredient}
                <X size={12} className="remove-chip-icon" />
              </button>
            ))}
          </div>

          {/* Quick Onboarding / Example Chips */}
          <div className="pantry-examples-wrapper">
            <span className="examples-title">Gợi ý nhanh từ nhà bếp:</span>
            <div className="pantry-chip-row examples-list">
              {defaultIngredientExamples.map(example => {
                const isSelected = ingredients.includes(example);
                return (
                  <button
                    key={example}
                    type="button"
                    className={`pantry-chip pantry-chip--ghost ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      if (isSelected) {
                        removeIngredient(example);
                      } else {
                        addIngredient(example);
                      }
                    }}
                  >
                    {isSelected ? '✓ ' : '+ '} {example}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Segmented Controls for Meal Types */}
          <div className="pantry-meal-type-selector">
            <span className="selector-label">Gợi ý cho bữa ăn</span>
            <div className="meal-type-buttons">
              {[
                { value: 'breakfast', label: 'Bữa sáng' },
                { value: 'lunch', label: 'Bữa trưa' },
                { value: 'dinner', label: 'Bữa tối' },
                { value: 'snack', label: 'Bữa phụ' }
              ].map(option => (
                <button
                  key={option.value}
                  type="button"
                  className={`meal-type-btn ${selectedMealType === option.value ? 'is-active' : ''}`}
                  onClick={() => setSelectedMealType(option.value as typeof selectedMealType)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pantry-calories-input-wrapper">
            <label className="np-field">
              <span className="form-label-secondary">Mức Calories mong muốn (kcal)</span>
              <input
                className="np-input target-calories-input"
                type="number"
                min={0}
                value={targetCalories ?? ''}
                onChange={(event) => setTargetCalories(event.target.value ? Number(event.target.value) : undefined)}
                placeholder="Tự động cân chỉnh theo bữa ăn"
              />
            </label>
          </div>

          <div className="pantry-action-cta">
            <Button type="button" onClick={suggestDishes} disabled={loading || ingredients.length === 0} className="w-full search-suggest-btn">
              <Search size={16} /> {loading ? 'Đang tìm món...' : 'Tìm món phù hợp'}
            </Button>
          </div>

          <InlineNotice tone="info" title="Có gì nấu nấy:">
            Tính năng giúp bạn tìm món ăn phù hợp với nguyên liệu đang có trong nhà bếp để chế biến nhanh và tiết kiệm chi phí.
          </InlineNotice>
        </Card>

        {/* Cohesive Meal Plan Connector Card */}
        <Card className="pantry-context-card">
          <h2>Áp dụng vào thực đơn</h2>
          {activePlan ? (
            <div className="context-card-content">
              <p className="active-plan-info">Kế hoạch hiện tại: <strong>{activePlan.name}</strong></p>
              <Select
                label="Bữa ăn muốn thay thế"
                value={selectedMealPlanItemId}
                onChange={(event) => setSelectedMealPlanItemId(event.target.value)}
                options={mealPlanOptions}
              />
              <p className="pantry-context-card__hint">
                Chọn một món bạn muốn thay đổi trong thực đơn tuần, sau đó nhấn "Thay vào bữa" ở món gợi ý bên dưới.
              </p>
            </div>
          ) : (
            <div className="context-card-empty">
              <p>Bạn chưa kích hoạt thực đơn tuần nào.</p>
              <p className="pantry-context-card__hint">
                Hãy xem món gợi ý và cách nấu để chuẩn bị bữa ăn, hoặc sang trang <Link to="/meal-plan" className="inline-link">Thực đơn</Link> để thiết lập kế hoạch dinh dưỡng.
              </p>
            </div>
          )}
          {profile && (
            <div className="pantry-profile-summary">
              <span>Mục tiêu thể hình hiện tại:</span>
              <strong>{goalLabels[profile.goal] || profile.goal}</strong>
            </div>
          )}
        </Card>
      </div>

      <section className="pantry-results">
        <h2 className="section-title-compact">Kết quả gợi ý</h2>
        {suggestions.length === 0 ? (
          <div className="pantry-empty-suggestions-card">
            <ChefHat size={32} className="empty-hat-icon" />
            <h3>Bắt đầu tìm kiếm món ăn</h3>
            <p>
              Nhập các nguyên liệu bạn đang có ở bếp (ví dụ: trứng, rau muống, thịt gà) để NutriPlan đề xuất các món ăn Việt tiện lợi, bổ dưỡng và giảm thiểu nguyên liệu cần mua thêm.
            </p>
          </div>
        ) : (
          <div className="pantry-suggestion-grid">
            {suggestions.map(suggestion => (
              <Card key={suggestion.dishId} className="pantry-suggestion-card">
                <div className="pantry-suggestion-card__top">
                  <div className="card-title-badge-block">
                    <div className="badge-row">
                      <Badge variant="shade">{dishCategoryLabels[suggestion.category] || suggestion.category}</Badge>
                      {getMatchScoreBadge(suggestion.matchScore)}
                    </div>
                    <h3>
                      <button type="button" className="dish-title-btn" onClick={() => openRecipe(suggestion)}>
                        {suggestion.name}
                      </button>
                    </h3>
                    <p className="suggestion-reason">{suggestion.reason}</p>
                  </div>
                </div>

                <div className="pantry-macro-row">
                  <span className="macro-kcal"><strong>{formatNumber(suggestion.calories)}</strong> kcal</span>
                  <span>Đạm {formatNumber(suggestion.proteinG)}g</span>
                  <span>Carbs {formatNumber(suggestion.carbsG)}g</span>
                  <span>Béo {formatNumber(suggestion.fatG)}g</span>
                </div>

                {/* Match / Missing ingredients chips list */}
                <div className="dish-ingredients-summary">
                  <div className="ingredient-group">
                    <span className="group-label text-success">Đã có ({suggestion.matchedIngredients.length}):</span>
                    <div className="ingredient-chips-mini">
                      {suggestion.matchedIngredients.map(ing => (
                        <span key={ing} className="mini-chip matched">{ing}</span>
                      ))}
                      {suggestion.matchedIngredients.length === 0 && <span className="no-ingredients-text">Không có</span>}
                    </div>
                  </div>
                  <div className="ingredient-group">
                    <span className="group-label text-warning">Cần thêm ({suggestion.missingIngredients.length}):</span>
                    <div className="ingredient-chips-mini">
                      {suggestion.missingIngredients.map(ing => (
                        <span key={ing} className="mini-chip missing">{ing}</span>
                      ))}
                      {suggestion.missingIngredients.length === 0 && <span className="no-ingredients-text">Đầy đủ</span>}
                    </div>
                  </div>
                </div>

                <div className="pantry-card-meta">
                  <span className="meta-item"><Clock size={12} /> {(suggestion.prepTimeMinutes || 0) + (suggestion.cookTimeMinutes || 0)} phút</span>
                  <span className="meta-item">{suggestion.difficultyLevel ? (difficultyLabels[suggestion.difficultyLevel] || suggestion.difficultyLevel) : ''}</span>
                  <span className="meta-item">Độ khít: {suggestion.matchedCount}/{suggestion.totalIngredientCount}</span>
                </div>

                <div className="pantry-card-actions">
                  <Button type="button" variant="outline" size="sm" onClick={() => openRecipe(suggestion)} className="btn-pill btn-sm">
                    Xem công thức
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="btn-pill btn-sm"
                    onClick={() => {
                      setSelectedSuggestion(suggestion);
                      replaceMealPlanItem(suggestion);
                    }}
                    disabled={!activePlan || !selectedMealPlanItemId || replacing}
                  >
                    <ArrowRightLeft size={13} /> Thay vào bữa
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Overlay Modal for Recipe Preview */}
      {selectedSuggestion && (
        <div className="np-modal-backdrop" onClick={() => setSelectedSuggestion(null)}>
          <Card className="np-modal-card" onClick={(event) => event.stopPropagation()}>
            <button className="np-modal-close" onClick={() => setSelectedSuggestion(null)}><X size={20} /></button>
            <div className="dish-detail">
              <div className="dish-detail__header">
                <div>
                  <span className="eyebrow-cap">CÔNG THỨC CHI TIẾT</span>
                  <h2>{selectedSuggestion.name}</h2>
                  <p className="dish-desc">{selectedSuggestion.description || selectedSuggestion.reason}</p>
                  <div style={{ marginTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <Badge variant="shade">{dishCategoryLabels[selectedSuggestion.category] || selectedSuggestion.category}</Badge>
                    <span className="match-tag-badge">{selectedSuggestion.matchScore}% phù hợp</span>
                  </div>
                </div>
              </div>

              <div className="dish-detail__stats">
                <span><strong>{formatNumber(selectedSuggestion.calories)}</strong> kcal</span>
                <span><strong>{selectedSuggestion.servingSizeG || 250}g</strong> khẩu phần</span>
                <span><Clock size={14} /> {(selectedSuggestion.prepTimeMinutes || 0) + (selectedSuggestion.cookTimeMinutes || 0)} phút</span>
              </div>

              {recipe ? (
                <>
                  <section>
                    <h3>Nguyên liệu cần chuẩn bị</h3>
                    <div className="ingredient-list">
                      {recipe.ingredients.map(ingredient => {
                        const hasIt = ingredients.some(ing => 
                          ingredient.name.toLowerCase().includes(ing.toLowerCase()) || 
                          ing.toLowerCase().includes(ingredient.name.toLowerCase())
                        );
                        return (
                          <div key={ingredient.id} className={`ingredient-row ${hasIt ? 'has-ingredient' : 'missing-ingredient'}`}>
                            <span>
                              <strong>{ingredient.name}</strong>
                              {hasIt ? <span className="mini-chip matched" style={{ marginLeft: 6 }}>Sẵn có</span> : null}
                            </span>
                            <span>{ingredient.quantity} {ingredient.unit}</span>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section>
                    <h3>Các bước nấu đơn giản</h3>
                    <div className="recipe-step-list">
                      {recipe.steps.map((step, idx) => (
                        <div key={step.id} className="recipe-step">
                          <span>{idx + 1}</span>
                          <p>{step.instruction}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              ) : (
                <LoadingState message="Đang tải công thức chi tiết..." />
              )}
            </div>
          </Card>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

function pickDefaultTodayItem(plan: MealPlan, mealType: MealPlanItem['mealType']): MealPlanItem | null {
  const today = new Date();
  const start = new Date(`${plan.startDate}T00:00:00`);
  const diffDays = Math.floor((today.getTime() - start.getTime()) / 86_400_000) + 1;
  const dayNumber = Math.min(Math.max(diffDays, 1), plan.durationDays);
  const day = plan.days.find(item => item.day === dayNumber) || plan.days[0];
  return day?.items.find(item => item.mealType === mealType) || day?.items[0] || null;}
