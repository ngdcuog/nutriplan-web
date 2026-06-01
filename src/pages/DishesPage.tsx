import React, { useEffect, useState } from 'react';
import { Award, BookOpen, Clock, Search, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { Dish, DishRecipeResponse } from '../api/types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DishImagePlaceholder } from '../components/ui/DishImagePlaceholder';
import { ErrorState, LoadingState, PageHeader } from '../components/ui/FeedbackStates';
import { Toast, ToastState } from '../components/ui/Toast';
import { dishCategoryLabels, difficultyLabels } from '../utils/labels';
import { formatNumber } from '../utils/format';

const categories = [
  { value: '', label: 'Tất cả' },
  { value: 'breakfast', label: 'Món sáng' },
  { value: 'main', label: 'Món chính' },
  { value: 'starch', label: 'Tinh bột' },
  { value: 'soup', label: 'Canh / súp' },
  { value: 'vegetable', label: 'Rau củ' },
  { value: 'snack', label: 'Ăn nhẹ' }
];

export const DishesPage: React.FC = () => {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [selectedDishId, setSelectedDishId] = useState<string | null>(null);
  const [recipeData, setRecipeData] = useState<DishRecipeResponse | null>(null);
  const [recipeLoading, setRecipeLoading] = useState(false);

  const fetchDishes = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.getDishes({
        search: search.trim() || undefined,
        category: category || undefined,
        pageSize: 40
      });
      setDishes(response.items);
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách món ăn.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = window.setTimeout(fetchDishes, 300);
    return () => window.clearTimeout(timeout);
  }, [search, category]);

  const openRecipe = async (dishId: string) => {
    setSelectedDishId(dishId);
    setRecipeData(null);
    setRecipeLoading(true);
    try {
      setRecipeData(await apiClient.getDishRecipe(dishId));
    } catch (err: any) {
      setSelectedDishId(null);
      setToast({ tone: 'error', message: err?.message || 'Không thể tải công thức món ăn.' });
    } finally {
      setRecipeLoading(false);
    }
  };

  const selectedDish = dishes.find((d) => d.id === selectedDishId);

  return (
    <div className="dishes-page">
      <PageHeader
        title="Thư viện món ăn"
        description={
          dishes.length > 0
            ? `Khám phá ${dishes.length} món ăn Việt Nam thơm ngon, đầy đủ dinh dưỡng và dễ dàng chuẩn bị tại nhà.`
            : 'Khám phá thư viện món ăn Việt, tra cứu thông tin dinh dưỡng và hướng dẫn chế biến tiện lợi.'
        }
      />

      <div className="dishes-toolbar">
        <div className="dishes-search">
          <Search size={16} />
          <input
            type="text"
            className="np-input"
            placeholder="Tìm món ăn: phở bò, cơm tấm, canh chua..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="dishes-category-tabs">
          {categories.map((item) => (
            <button
              key={item.value}
              className={category === item.value ? 'is-active' : ''}
              onClick={() => setCategory(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState message="Đang tìm kiếm món ăn..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDishes} />
      ) : dishes.length === 0 ? (
        <Card className="dishes-empty">
          <BookOpen size={36} className="empty-book-icon" />
          <h3>Không tìm thấy món ăn phù hợp</h3>
          <p>
            Thử tìm kiếm với từ khóa khác, viết không dấu, hoặc xóa bớt bộ lọc để hiển thị toàn bộ danh mục món ăn.
          </p>
          {(search || category) && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearch('');
                setCategory('');
              }}
              className="btn-pill btn-sm"
              style={{ marginTop: '6px' }}
            >
              Xóa bộ lọc
            </Button>
          )}
        </Card>
      ) : (
        <div className="dishes-grid">
          {dishes.map((dish) => (
            <Card key={dish.id} interactive className="dish-card" onClick={() => openRecipe(dish.id)}>
              <div className="dish-card__image">
                {dish.imageUrl ? (
                  <img className="dish-card__photo" src={dish.imageUrl} alt={`Ảnh món ${dish.name}`} loading="lazy" />
                ) : (
                  <DishImagePlaceholder category={dish.category} />
                )}
                <Badge variant="shade">{dishCategoryLabels[dish.category] || dish.category}</Badge>
              </div>
              <div className="dish-card__body">
                <div>
                  <h2>{dish.name}</h2>
                  {dish.description && <p>{dish.description}</p>}
                </div>
                <div className="dish-card__macro">
                  <span>Dinh dưỡng / 100g</span>
                  <strong>{dish.caloriesPer100g} kcal</strong>
                  <small>
                    Đạm {dish.proteinPer100g}g · Tinh bột {dish.carbsPer100g}g · Béo {dish.fatPer100g}g
                  </small>
                </div>
                <div className="dish-card__meta">
                  <span>
                    <Clock size={12} /> {dish.prepTimeMinutes + dish.cookTimeMinutes} phút
                  </span>
                  <span>
                    <Award size={12} /> {difficultyLabels[dish.difficultyLevel]}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {selectedDishId && (
        <div className="np-modal-backdrop" onClick={() => setSelectedDishId(null)}>
          <Card className="np-modal-card" onClick={(event) => event.stopPropagation()}>
            <button className="np-modal-close" onClick={() => setSelectedDishId(null)}>
              <X size={20} />
            </button>
            {recipeLoading ? (
              <LoadingState message="Đang tải công thức..." />
            ) : recipeData ? (
              <div className="dish-detail">
                {selectedDish?.imageUrl ? (
                  <div className="dish-detail__image">
                    <img src={selectedDish.imageUrl} alt={`Ảnh món ${selectedDish.name}`} />
                  </div>
                ) : null}
                <div className="dish-detail__header">
                  <div>
                    <span className="eyebrow-cap">CÔNG THỨC CHI TIẾT</span>
                    <h2>{recipeData.name}</h2>
                    <div style={{ marginTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <Badge variant="mint">{difficultyLabels[recipeData.difficultyLevel]}</Badge>
                      <Badge variant="shade">{recipeData.servingSizeG}g / phần</Badge>
                    </div>
                  </div>
                </div>

                {selectedDish && (
                  <div
                    className="dish-detail__stats"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: '10px',
                      margin: '14px 0'
                    }}
                  >
                    <span
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        background: 'var(--canvas-cream)',
                        padding: '10px',
                        borderRadius: 'var(--radius-md)'
                      }}
                    >
                      <span style={{ fontSize: '11px', color: 'var(--shade-50)', fontWeight: 600 }}>Năng lượng</span>
                      <strong style={{ fontSize: '15px', color: 'var(--sage-primary)' }}>
                        {selectedDish.caloriesPer100g} <small style={{ fontSize: '10px', fontWeight: 500 }}>kcal</small>
                      </strong>
                    </span>
                    <span
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        background: 'var(--canvas-cream)',
                        padding: '10px',
                        borderRadius: 'var(--radius-md)'
                      }}
                    >
                      <span style={{ fontSize: '11px', color: 'var(--shade-50)', fontWeight: 600 }}>Đạm</span>
                      <strong style={{ fontSize: '15px' }}>{selectedDish.proteinPer100g}g</strong>
                    </span>
                    <span
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        background: 'var(--canvas-cream)',
                        padding: '10px',
                        borderRadius: 'var(--radius-md)'
                      }}
                    >
                      <span style={{ fontSize: '11px', color: 'var(--shade-50)', fontWeight: 600 }}>Tinh bột</span>
                      <strong style={{ fontSize: '15px' }}>{selectedDish.carbsPer100g}g</strong>
                    </span>
                    <span
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        background: 'var(--canvas-cream)',
                        padding: '10px',
                        borderRadius: 'var(--radius-md)'
                      }}
                    >
                      <span style={{ fontSize: '11px', color: 'var(--shade-50)', fontWeight: 600 }}>Chất béo</span>
                      <strong style={{ fontSize: '15px' }}>{selectedDish.fatPer100g}g</strong>
                    </span>
                  </div>
                )}

                <div className="dish-detail__stats" style={{ borderTop: '1px dashed var(--hairline-light)', paddingTop: '12px' }}>
                  <span>
                    <Clock size={14} /> Chuẩn bị {recipeData.prepTimeMinutes} phút
                  </span>
                  <span>
                    <Clock size={14} /> Chế biến {recipeData.cookTimeMinutes} phút
                  </span>
                  <span>
                    Tổng thời gian: {(recipeData.prepTimeMinutes || 0) + (recipeData.cookTimeMinutes || 0)} phút
                  </span>
                </div>

                <section>
                  <h3>Nguyên liệu cần có</h3>
                  <div className="ingredient-list">
                    {recipeData.ingredients.length > 0 ? (
                      recipeData.ingredients.map((ingredient) => (
                        <div key={ingredient.id} className="ingredient-row">
                          <span>
                            <strong>{ingredient.name}</strong>
                            {ingredient.notes ? <small>{ingredient.notes}</small> : null}
                          </span>
                          <span>
                            {formatNumber(ingredient.quantity)} {ingredient.unit}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="dish-empty-note">Chưa có dữ liệu nguyên liệu.</p>
                    )}
                  </div>
                </section>

                <section>
                  <h3>Cách chế biến</h3>
                  <div className="recipe-step-list">
                    {recipeData.steps.length > 0 ? (
                      recipeData.steps.map((step, idx) => (
                        <div key={step.id} className="recipe-step">
                          <span>{idx + 1}</span>
                          <p>
                            {step.instruction}
                            {step.durationMinutes > 0 ? <small>{step.durationMinutes} phút</small> : null}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="dish-empty-note">Chưa có hướng dẫn nấu.</p>
                    )}
                  </div>
                </section>
              </div>
            ) : null}
          </Card>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
