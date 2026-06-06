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
import { servingGramNote, servingLabel } from '../utils/servingDisplay';

/* ── Vietnamese UI strings (Unicode-escaped to avoid encoding issues) ── */
const T = {
  pageTitle:        'Th\u01B0 vi\u1EC7n m\u00F3n \u0103n',
  descWithCount:    (n: number) => `Kh\u00E1m ph\u00E1 ${n} m\u00F3n \u0103n Vi\u1EC7t Nam th\u01A1m ngon, \u0111\u1EA7y \u0111\u1EE7 dinh d\u01B0\u1EE1ng v\u00E0 d\u1EC5 d\u00E0ng chu\u1EA9n b\u1ECB t\u1EA1i nh\u00E0.`,
  descDefault:      'Kh\u00E1m ph\u00E1 th\u01B0 vi\u1EC7n m\u00F3n \u0103n Vi\u1EC7t, tra c\u1EE9u th\u00F4ng tin dinh d\u01B0\u1EE1ng v\u00E0 h\u01B0\u1EDBng d\u1EABn ch\u1EBF bi\u1EBFn ti\u1EC7n l\u1EE3i.',
  searchPlaceholder:'T\u00ECm m\u00F3n \u0103n: ph\u1EDF b\u00F2, c\u01A1m t\u1EA5m, canh chua...',
  loadError:        'Kh\u00F4ng th\u1EC3 t\u1EA3i danh s\u00E1ch m\u00F3n \u0103n.',
  recipeError:      'Kh\u00F4ng th\u1EC3 t\u1EA3i c\u00F4ng th\u1EE9c m\u00F3n \u0103n.',
  searching:        '\u0110ang t\u00ECm ki\u1EBFm m\u00F3n \u0103n...',
  noResult:         'Kh\u00F4ng t\u00ECm th\u1EA5y m\u00F3n \u0103n ph\u00F9 h\u1EE3p',
  noResultHint:     'Th\u1EED t\u00ECm ki\u1EBFm v\u1EDBi t\u1EEB kh\u00F3a kh\u00E1c, vi\u1EBFt kh\u00F4ng d\u1EA5u, ho\u1EB7c x\u00F3a b\u1EDBt b\u1ED9 l\u1ECDc \u0111\u1EC3 hi\u1EC3n th\u1ECB to\u00E0n b\u1ED9 danh m\u1EE5c m\u00F3n \u0103n.',
  clearFilter:      'X\u00F3a b\u1ED9 l\u1ECDc',
  dishAlt:          (name: string) => `\u1EA2nh m\u00F3n ${name}`,
  macroLine:        (p: string, c: string, f: string) => `\u0110\u1EA1m ${p}g \u00B7 Tinh b\u1ED9t ${c}g \u00B7 B\u00E9o ${f}g`,
  minute:           'ph\u00FAt',
  loadingRecipe:    '\u0110ang t\u1EA3i c\u00F4ng th\u1EE9c...',
  recipeEyebrow:    'C\u00D4NG TH\u1EE8C CHI TI\u1EBET',
  perServing:       'ph\u1EA7n',
  energy:           'N\u0103ng l\u01B0\u1EE3ng',
  protein:          '\u0110\u1EA1m',
  carbs:            'Tinh b\u1ED9t',
  fat:              'Ch\u1EA5t b\u00E9o',
  prep:             'Chu\u1EA9n b\u1ECB',
  cook:             'Ch\u1EBF bi\u1EBFn',
  totalTime:        'T\u1ED5ng th\u1EDDi gian',
  ingredients:      'Nguy\u00EAn li\u1EC7u c\u1EA7n c\u00F3',
  noIngredients:    'Ch\u01B0a c\u00F3 d\u1EEF li\u1EC7u nguy\u00EAn li\u1EC7u.',
  howToCook:        'C\u00E1ch ch\u1EBF bi\u1EBFn',
  noSteps:          'Ch\u01B0a c\u00F3 h\u01B0\u1EDBng d\u1EABn n\u1EA5u.',
  catAll:           'T\u1EA5t c\u1EA3',
  catBreakfast:     'M\u00F3n s\u00E1ng',
  catMain:          'M\u00F3n ch\u00EDnh',
  catStarch:        'Tinh b\u1ED9t',
  catSoup:          'Canh / s\u00FAp',
  catVegetable:     'Rau c\u1EE7',
  catSnack:         '\u0102n nh\u1EB9',
};

const categories = [
  { value: '', label: T.catAll },
  { value: 'breakfast', label: T.catBreakfast },
  { value: 'main', label: T.catMain },
  { value: 'starch', label: T.catStarch },
  { value: 'soup', label: T.catSoup },
  { value: 'vegetable', label: T.catVegetable },
  { value: 'snack', label: T.catSnack }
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
      setError(err?.message || T.loadError);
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
      setToast({ tone: 'error', message: err?.message || T.recipeError });
    } finally {
      setRecipeLoading(false);
    }
  };

  const selectedDish = dishes.find((d) => d.id === selectedDishId);

  return (
    <div className="dishes-page">
      <PageHeader
        title={T.pageTitle}
        description={
          dishes.length > 0
            ? T.descWithCount(dishes.length)
            : T.descDefault
        }
      />

      <div className="dishes-toolbar">
        <div className="dishes-search">
          <Search size={16} />
          <input
            type="text"
            className="np-input"
            placeholder={T.searchPlaceholder}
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
        <LoadingState message={T.searching} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDishes} />
      ) : dishes.length === 0 ? (
        <Card className="dishes-empty">
          <BookOpen size={36} className="empty-book-icon" />
          <h3>{T.noResult}</h3>
          <p>{T.noResultHint}</p>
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
              {T.clearFilter}
            </Button>
          )}
        </Card>
      ) : (
        <div className="dishes-grid">
          {dishes.map((dish) => {
            const servingGrams = dish.displayServingGrams || dish.servingSizeG || 100;
            const servingCalories = Math.round((dish.caloriesPer100g * servingGrams) / 100);
            const servingProtein = ((dish.proteinPer100g * servingGrams) / 100).toFixed(1);
            const servingCarbs = ((dish.carbsPer100g * servingGrams) / 100).toFixed(1);
            const servingFat = ((dish.fatPer100g * servingGrams) / 100).toFixed(1);

            return (
            <Card key={dish.id} interactive className="dish-card" onClick={() => openRecipe(dish.id)}>
              <div className="dish-card__image">
                {dish.imageUrl ? (
                  <img className="dish-card__photo" src={dish.imageUrl} alt={T.dishAlt(dish.name)} loading="lazy" />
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
                  <span>{servingLabel(dish)}</span>
                  <strong>{servingCalories} kcal</strong>
                  <small>{T.macroLine(servingProtein, servingCarbs, servingFat)}</small>
                </div>
                <div className="dish-card__meta">
                  <span>
                    <Clock size={12} /> {dish.prepTimeMinutes + dish.cookTimeMinutes} {T.minute}
                  </span>
                  <span>
                    <Award size={12} /> {difficultyLabels[dish.difficultyLevel]}
                  </span>
                </div>
              </div>
            </Card>
            );
          })}
        </div>
      )}

      {selectedDishId && (
        <div className="np-modal-backdrop" onClick={() => setSelectedDishId(null)}>
          <Card className="np-modal-card" onClick={(event) => event.stopPropagation()}>
            <button className="np-modal-close" onClick={() => setSelectedDishId(null)}>
              <X size={20} />
            </button>
            {recipeLoading ? (
              <LoadingState message={T.loadingRecipe} />
            ) : recipeData ? (
              <div className="dish-detail">
                {selectedDish?.imageUrl ? (
                  <div className="dish-detail__image">
                    <img src={selectedDish.imageUrl} alt={T.dishAlt(selectedDish.name)} />
                  </div>
                ) : null}
                <div className="dish-detail__header">
                  <div>
                    <span className="eyebrow-cap">{T.recipeEyebrow}</span>
                    <h2>{recipeData.name}</h2>
                    <div style={{ marginTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <Badge variant="mint">{difficultyLabels[recipeData.difficultyLevel]}</Badge>
                      <Badge variant="shade">{servingLabel(recipeData)}{' / '}{T.perServing}</Badge>
                      {servingGramNote(recipeData) ? <Badge variant="shade">{servingGramNote(recipeData)}</Badge> : null}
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
                      <span style={{ fontSize: '11px', color: 'var(--shade-50)', fontWeight: 600 }}>{T.energy}</span>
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
                      <span style={{ fontSize: '11px', color: 'var(--shade-50)', fontWeight: 600 }}>{T.protein}</span>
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
                      <span style={{ fontSize: '11px', color: 'var(--shade-50)', fontWeight: 600 }}>{T.carbs}</span>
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
                      <span style={{ fontSize: '11px', color: 'var(--shade-50)', fontWeight: 600 }}>{T.fat}</span>
                      <strong style={{ fontSize: '15px' }}>{selectedDish.fatPer100g}g</strong>
                    </span>
                  </div>
                )}

                <div className="dish-detail__stats" style={{ borderTop: '1px dashed var(--hairline-light)', paddingTop: '12px' }}>
                  <span>
                    <Clock size={14} /> {T.prep} {recipeData.prepTimeMinutes} {T.minute}
                  </span>
                  <span>
                    <Clock size={14} /> {T.cook} {recipeData.cookTimeMinutes} {T.minute}
                  </span>
                  <span>
                    {T.totalTime}{': '}{(recipeData.prepTimeMinutes || 0) + (recipeData.cookTimeMinutes || 0)} {T.minute}
                  </span>
                </div>

                <section>
                  <h3>{T.ingredients}</h3>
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
                      <p className="dish-empty-note">{T.noIngredients}</p>
                    )}
                  </div>
                </section>

                <section>
                  <h3>{T.howToCook}</h3>
                  <div className="recipe-step-list">
                    {recipeData.steps.length > 0 ? (
                      recipeData.steps.map((step, idx) => (
                        <div key={step.id} className="recipe-step">
                          <span>{idx + 1}</span>
                          <p>
                            {step.instruction}
                            {step.durationMinutes > 0 ? <small>{step.durationMinutes} {T.minute}</small> : null}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="dish-empty-note">{T.noSteps}</p>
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
