import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, ImageOff, ListOrdered, RefreshCcw, Search, Tags, Upload, Utensils, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { Dish, UpdateDishIngredientItemRequest, UpdateDishMetadataRequest, UpdateDishRecipeStepItemRequest } from '../api/types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorState, LoadingState, PageHeader } from '../components/ui/FeedbackStates';
import { Toast, ToastState } from '../components/ui/Toast';

type StatusFilter = 'all' | 'active' | 'inactive';

const dataQualityOptions = ['verified', 'estimated', 'user_generated'];
const pageSizeOptions = [20, 50, 100];
const categoryOptions = ['breakfast', 'starch', 'main', 'soup', 'vegetable', 'snack', 'drink', 'dessert', 'side'];

const categoryLabels: Record<string, string> = {
  breakfast: 'Món sáng',
  starch: 'Tinh bột',
  main: 'Món chính',
  soup: 'Canh/súp',
  vegetable: 'Rau củ',
  snack: 'Bữa phụ',
  drink: 'Đồ uống'
};

const qualityLabels: Record<string, string> = {
  verified: 'Đã kiểm chứng',
  estimated: 'Ước tính',
  user_generated: 'User tạo'
};

export const AdminDishesPage: React.FC = () => {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [quality, setQuality] = useState('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [missingImageOnly, setMissingImageOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [tagDraft, setTagDraft] = useState('');
  const [tagDish, setTagDish] = useState<Dish | null>(null);
  const [metadataDish, setMetadataDish] = useState<Dish | null>(null);
  const [metadataDraft, setMetadataDraft] = useState<UpdateDishMetadataRequest>({});
  const [ingredientsDish, setIngredientsDish] = useState<Dish | null>(null);
  const [ingredientsDraft, setIngredientsDraft] = useState('');
  const [stepsDish, setStepsDish] = useState<Dish | null>(null);
  const [stepsDraft, setStepsDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const loadDishes = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getDishes({
        search: debouncedSearch || undefined,
        category: category === 'all' ? undefined : category,
        dataQuality: quality === 'all' ? undefined : quality,
        isActive: status === 'all' ? undefined : status === 'active',
        missingImage: missingImageOnly || undefined,
        page,
        pageSize,
        activeOnly: false
      });
      setDishes(response.items);
      setTotalItems(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách món.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    void loadDishes();
  }, [category, debouncedSearch, missingImageOnly, page, pageSize, quality, status]);

  const categories = useMemo(() => categoryOptions, []);
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const pageStart = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const pageEnd = Math.min(page * pageSize, totalItems);
  const resetPage = () => setPage(1);

  const openTagEditor = (dish: Dish) => {
    setTagDish(dish);
    setTagDraft((dish.tags ?? []).join(', '));
  };

  const openMetadataEditor = (dish: Dish) => {
    setMetadataDish(dish);
    setMetadataDraft({
      dataQuality: dish.dataQuality,
      isActive: dish.isActive,
      isFeatured: dish.isFeatured,
      sourceName: dish.sourceName ?? '',
      sourceUrl: dish.sourceUrl ?? '',
      imageUrl: dish.imageUrl ?? '',
      displayServingLabel: dish.displayServingLabel ?? '',
      displayServingGrams: dish.displayServingGrams ?? undefined
    });
  };

  const openIngredientsEditor = (dish: Dish) => {
    setIngredientsDish(dish);
    setIngredientsDraft(JSON.stringify(
      (dish.ingredients ?? []).map((item) => ({
        ingredientId: item.ingredientId,
        ingredientName: item.name,
        category: item.category,
        quantity: item.quantity,
        unit: item.unit,
        gramsEquivalent: item.gramsEquivalent,
        isOptional: item.isOptional,
        notes: item.notes,
        sortOrder: item.sortOrder
      })),
      null,
      2
    ));
  };

  const openStepsEditor = (dish: Dish) => {
    setStepsDish(dish);
    setStepsDraft(JSON.stringify(
      (dish.recipeSteps ?? []).map((step) => ({
        stepNumber: step.stepNumber,
        instruction: step.instruction,
        durationMinutes: step.durationMinutes
      })),
      null,
      2
    ));
  };

  const replaceDish = (updated: Dish) => {
    setDishes((items) => items.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)));
  };

  const saveTags = async () => {
    if (!tagDish) return;
    const tags = tagDraft
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      setSaving(true);
      const updated = await apiClient.updateDishTags(tagDish.id, tags);
      replaceDish({ ...tagDish, ...updated, tags });
      setToast({ tone: 'success', message: 'Đã cập nhật tag món ăn.' });
      setTagDish(null);
    } catch (err) {
      setToast({ tone: 'error', message: err instanceof Error ? err.message : 'Không thể cập nhật tag.' });
    } finally {
      setSaving(false);
    }
  };

  const saveMetadata = async () => {
    if (!metadataDish) return;
    const payload: UpdateDishMetadataRequest = {
      dataQuality: metadataDraft.dataQuality,
      isActive: metadataDraft.isActive,
      isFeatured: metadataDraft.isFeatured,
      sourceName: metadataDraft.sourceName?.trim() || null,
      sourceUrl: metadataDraft.sourceUrl?.trim() || null,
      imageUrl: metadataDraft.imageUrl?.trim() || null,
      displayServingLabel: metadataDraft.displayServingLabel?.trim() || null,
      displayServingGrams: metadataDraft.displayServingGrams || null
    };

    try {
      setSaving(true);
      const updated = await apiClient.updateDishMetadata(metadataDish.id, payload);
      replaceDish({ ...metadataDish, ...updated, ...payload });
      setToast({ tone: 'success', message: 'Đã cập nhật metadata món ăn.' });
      setMetadataDish(null);
    } catch (err) {
      setToast({ tone: 'error', message: err instanceof Error ? err.message : 'Không thể cập nhật metadata.' });
    } finally {
      setSaving(false);
    }
  };

  const uploadDishImage = async (file: File | null | undefined) => {
    if (!metadataDish || !file) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setToast({ tone: 'error', message: 'Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setToast({ tone: 'error', message: 'Ảnh phải nhỏ hơn 5MB.' });
      return;
    }

    try {
      setUploadingImage(true);
      const updated = await apiClient.uploadDishImage(metadataDish.id, file);
      replaceDish({ ...metadataDish, ...updated });
      setMetadataDish((current) => current ? { ...current, ...updated } : current);
      setMetadataDraft((draft) => ({ ...draft, imageUrl: updated.imageUrl ?? '' }));
      setToast({ tone: 'success', message: 'Đã upload ảnh món ăn lên Cloudinary.' });
    } catch (err) {
      setToast({ tone: 'error', message: err instanceof Error ? err.message : 'Không thể upload ảnh món ăn.' });
    } finally {
      setUploadingImage(false);
    }
  };

  const saveIngredients = async () => {
    if (!ingredientsDish) return;

    let ingredients: UpdateDishIngredientItemRequest[];
    try {
      ingredients = JSON.parse(ingredientsDraft) as UpdateDishIngredientItemRequest[];
      if (!Array.isArray(ingredients)) throw new Error();
    } catch {
      setToast({ tone: 'error', message: 'JSON nguyên liệu chưa hợp lệ.' });
      return;
    }

    try {
      setSaving(true);
      const updated = await apiClient.updateDishIngredients(ingredientsDish.id, { ingredients });
      replaceDish({ ...ingredientsDish, ...updated });
      setToast({ tone: 'success', message: 'Đã cập nhật nguyên liệu.' });
      setIngredientsDish(null);
    } catch (err) {
      setToast({ tone: 'error', message: err instanceof Error ? err.message : 'Không thể cập nhật nguyên liệu.' });
    } finally {
      setSaving(false);
    }
  };

  const saveSteps = async () => {
    if (!stepsDish) return;

    let steps: UpdateDishRecipeStepItemRequest[];
    try {
      steps = JSON.parse(stepsDraft) as UpdateDishRecipeStepItemRequest[];
      if (!Array.isArray(steps)) throw new Error();
    } catch {
      setToast({ tone: 'error', message: 'JSON bước nấu chưa hợp lệ.' });
      return;
    }

    try {
      setSaving(true);
      const updated = await apiClient.updateDishRecipeSteps(stepsDish.id, { steps });
      replaceDish({ ...stepsDish, ...updated });
      setToast({ tone: 'success', message: 'Đã cập nhật công thức.' });
      setStepsDish(null);
    } catch (err) {
      setToast({ tone: 'error', message: err instanceof Error ? err.message : 'Không thể cập nhật công thức.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Đang tải catalog món ăn..." />;
  if (error) {
    return <ErrorState title="Không thể tải catalog" message={error} onRetry={loadDishes} />;
  }

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="ADMIN CONSOLE"
        title="Quản lý món ăn"
        description="Rà soát trạng thái, tag, ảnh, nguồn dữ liệu và chất lượng của từng món."
        actions={
          <>
            <Link className="btn btn-outline" to="/admin/data-quality">Báo cáo QA</Link>
            <Button type="button" variant="subtle" onClick={() => void loadDishes()}>
              <RefreshCcw size={16} />
              Tải lại
            </Button>
          </>
        }
      />

      <Card className="admin-panel">
        <div className="admin-toolbar">
          <label className="admin-search">
            <Search size={17} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên món, normalized name, tag..." />
          </label>
          <select value={category} onChange={(event) => { setCategory(event.target.value); resetPage(); }}>
            <option value="all">Tất cả category</option>
            {categories.map((item) => <option key={item} value={item}>{categoryLabels[item] ?? item}</option>)}
          </select>
          <select value={quality} onChange={(event) => { setQuality(event.target.value); resetPage(); }}>
            <option value="all">Tất cả chất lượng</option>
            {dataQualityOptions.map((item) => <option key={item} value={item}>{qualityLabels[item] ?? item}</option>)}
          </select>
          <select value={status} onChange={(event) => { setStatus(event.target.value as StatusFilter); resetPage(); }}>
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang bật</option>
            <option value="inactive">Đang tắt</option>
          </select>
          <label className="admin-checkbox">
            <input type="checkbox" checked={missingImageOnly} onChange={(event) => { setMissingImageOnly(event.target.checked); resetPage(); }} />
            Thiếu ảnh
          </label>
        </div>
      </Card>

      <Card className="admin-panel">
        <div className="admin-panel__header">
          <div>
            <h2>Catalog</h2>
            <p>Hiển thị {pageStart}-{pageEnd} trong {totalItems} món phù hợp bộ lọc.</p>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table admin-table--dense">
            <thead>
              <tr>
                <th>Món</th>
                <th>Category</th>
                <th>Dinh dưỡng</th>
                <th>Dữ liệu</th>
                <th>Tag</th>
                <th>Ảnh</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {dishes.map((dish) => (
                <tr key={dish.id}>
                  <td>
                    <strong>{dish.name}</strong>
                    <small>{dish.normalizedName}</small>
                  </td>
                  <td>
                    <Badge variant="shade">{categoryLabels[dish.category] ?? dish.category}</Badge>
                  </td>
                  <td>
                    <span>{Math.round(dish.caloriesPer100g)} kcal/100g</span>
                    <small>{dish.displayServingLabel || `${dish.servingSizeG}g/khẩu phần`}</small>
                    {dish.displayServingGrams ? <small>~{dish.displayServingGrams}g</small> : null}
                  </td>
                  <td>
                    <Badge variant={dish.isActive ? 'success' : 'danger'}>{dish.isActive ? 'Đang bật' : 'Đang tắt'}</Badge>
                    <small>{qualityLabels[dish.dataQuality] ?? dish.dataQuality}</small>
                  </td>
                  <td>
                    <div className="admin-tag-list">
                      {(dish.tags ?? []).slice(0, 4).map((tag) => <span key={tag}>{tag}</span>)}
                      {(dish.tags?.length ?? 0) > 4 && <span>+{(dish.tags?.length ?? 0) - 4}</span>}
                      {(dish.tags?.length ?? 0) === 0 && <small>Chưa có tag</small>}
                    </div>
                  </td>
                  <td>
                    {dish.imageUrl ? <Badge variant="success">Có ảnh</Badge> : <Badge variant="warning"><ImageOff size={13} /> Thiếu ảnh</Badge>}
                  </td>
                  <td>
                    <div className="admin-actions">
                      <Button type="button" variant="subtle" size="sm" onClick={() => openTagEditor(dish)}>
                        <Tags size={15} />
                        Tags
                      </Button>
                      <Button type="button" variant="subtle" size="sm" onClick={() => openIngredientsEditor(dish)}>
                        <Utensils size={15} />
                        Nguyên liệu
                      </Button>
                      <Button type="button" variant="subtle" size="sm" onClick={() => openStepsEditor(dish)}>
                        <ListOrdered size={15} />
                        Cách nấu
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => openMetadataEditor(dish)}>
                        <Edit3 size={15} />
                        Metadata
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {dishes.length === 0 && (
                <tr>
                  <td colSpan={7} className="admin-table__empty">Không có món phù hợp bộ lọc.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-pagination">
          <p>
            Hiển thị <strong>{pageStart}-{pageEnd}</strong> / <strong>{totalItems}</strong> món
          </p>
          <label>
            Số dòng
            <select
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value));
                setPage(1);
              }}
            >
              {pageSizeOptions.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <div className="admin-pagination__controls">
            <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>
              Trước
            </Button>
            <span>Trang {page} / {totalPages}</span>
            <Button type="button" variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>
              Sau
            </Button>
          </div>
        </div>
      </Card>

      {tagDish && (
        <div className="admin-modal-backdrop" role="presentation">
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="tag-modal-title">
            <div className="admin-modal__header">
              <div>
                <h2 id="tag-modal-title">Cập nhật tag</h2>
                <p>{tagDish.name}</p>
              </div>
              <button type="button" onClick={() => setTagDish(null)} aria-label="Đóng"><X size={18} /></button>
            </div>
            <label className="admin-field">
              <span>Tags, cách nhau bằng dấu phẩy</span>
              <textarea value={tagDraft} onChange={(event) => setTagDraft(event.target.value)} rows={4} placeholder="quick, budget_friendly, gym_friendly" />
            </label>
            <div className="admin-modal__actions">
              <Button type="button" variant="outline" onClick={() => setTagDish(null)}>Hủy</Button>
              <Button type="button" onClick={saveTags} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu tag'}</Button>
            </div>
          </div>
        </div>
      )}

      {metadataDish && (
        <div className="admin-modal-backdrop" role="presentation">
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="metadata-modal-title">
            <div className="admin-modal__header">
              <div>
                <h2 id="metadata-modal-title">Cập nhật metadata</h2>
                <p>{metadataDish.name}</p>
              </div>
              <button type="button" onClick={() => setMetadataDish(null)} aria-label="Đóng"><X size={18} /></button>
            </div>
            <div className="admin-form-grid">
              <label className="admin-field">
                <span>Data quality</span>
                <select value={metadataDraft.dataQuality ?? 'estimated'} onChange={(event) => setMetadataDraft((draft) => ({ ...draft, dataQuality: event.target.value }))}>
                  {dataQualityOptions.map((item) => <option key={item} value={item}>{qualityLabels[item] ?? item}</option>)}
                </select>
              </label>
              <label className="admin-field admin-check-field">
                <input type="checkbox" checked={metadataDraft.isActive ?? false} onChange={(event) => setMetadataDraft((draft) => ({ ...draft, isActive: event.target.checked }))} />
                <span>Món đang hoạt động</span>
              </label>
              <label className="admin-field admin-check-field">
                <input type="checkbox" checked={metadataDraft.isFeatured ?? false} onChange={(event) => setMetadataDraft((draft) => ({ ...draft, isFeatured: event.target.checked }))} />
                <span>Món nổi bật</span>
              </label>
            </div>
            <div className="admin-form-grid">
              <label className="admin-field">
                <span>Khẩu phần hiển thị</span>
                <input
                  value={metadataDraft.displayServingLabel ?? ''}
                  onChange={(event) => setMetadataDraft((draft) => ({ ...draft, displayServingLabel: event.target.value }))}
                  placeholder="Ví dụ: 1 bát nhỏ, 1 tô vừa, 1 phần"
                />
              </label>
              <label className="admin-field">
                <span>Gram tương đương</span>
                <input
                  type="number"
                  min={1}
                  value={metadataDraft.displayServingGrams ?? ''}
                  onChange={(event) => setMetadataDraft((draft) => ({
                    ...draft,
                    displayServingGrams: event.target.value ? Number(event.target.value) : undefined
                  }))}
                  placeholder="Ví dụ: 179"
                />
              </label>
            </div>
            <label className="admin-field">
              <span>Image URL</span>
              <input value={metadataDraft.imageUrl ?? ''} onChange={(event) => setMetadataDraft((draft) => ({ ...draft, imageUrl: event.target.value }))} placeholder="https://..." />
            </label>
            <div className="admin-image-upload">
              {metadataDraft.imageUrl ? (
                <img src={metadataDraft.imageUrl} alt={`Ảnh món ${metadataDish.name}`} />
              ) : (
                <div className="admin-image-upload__placeholder">
                  <ImageOff size={22} />
                  <span>Chưa có ảnh món ăn</span>
                </div>
              )}
              <div className="admin-image-upload__actions">
                <strong>Upload Cloudinary</strong>
                <p>Chọn ảnh JPG, PNG hoặc WebP. Hệ thống sẽ upload bảo mật qua backend và tự cập nhật Image URL.</p>
                <label className="btn btn-outline">
                  <Upload size={15} />
                  {uploadingImage ? 'Đang upload...' : 'Chọn ảnh'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingImage || saving}
                    hidden
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      void uploadDishImage(file);
                      event.currentTarget.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
            <label className="admin-field">
              <span>Nguồn dữ liệu</span>
              <input value={metadataDraft.sourceName ?? ''} onChange={(event) => setMetadataDraft((draft) => ({ ...draft, sourceName: event.target.value }))} placeholder="NutriPlan curated estimate" />
            </label>
            <label className="admin-field">
              <span>Source URL</span>
              <input value={metadataDraft.sourceUrl ?? ''} onChange={(event) => setMetadataDraft((draft) => ({ ...draft, sourceUrl: event.target.value }))} placeholder="https://..." />
            </label>
            <div className="admin-modal__actions">
              <Button type="button" variant="outline" onClick={() => setMetadataDish(null)}>Hủy</Button>
              <Button type="button" onClick={saveMetadata} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu metadata'}</Button>
            </div>
          </div>
        </div>
      )}

      {ingredientsDish && (
        <div className="admin-modal-backdrop" role="presentation">
          <div className="admin-modal admin-modal--wide" role="dialog" aria-modal="true" aria-labelledby="ingredients-modal-title">
            <div className="admin-modal__header">
              <div>
                <h2 id="ingredients-modal-title">Cập nhật nguyên liệu</h2>
                <p>{ingredientsDish.name}</p>
              </div>
              <button type="button" onClick={() => setIngredientsDish(null)} aria-label="Đóng"><X size={18} /></button>
            </div>
            <p className="admin-help-text">
              Dữ liệu dùng JSON array. Có thể giữ `ingredientId` để dùng nguyên liệu cũ, hoặc nhập `ingredientName` để tạo/tái sử dụng theo normalized name.
            </p>
            <label className="admin-field">
              <span>Ingredients JSON</span>
              <textarea className="admin-codearea" value={ingredientsDraft} onChange={(event) => setIngredientsDraft(event.target.value)} rows={16} />
            </label>
            <div className="admin-modal__actions">
              <Button type="button" variant="outline" onClick={() => setIngredientsDish(null)}>Hủy</Button>
              <Button type="button" onClick={saveIngredients} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu nguyên liệu'}</Button>
            </div>
          </div>
        </div>
      )}

      {stepsDish && (
        <div className="admin-modal-backdrop" role="presentation">
          <div className="admin-modal admin-modal--wide" role="dialog" aria-modal="true" aria-labelledby="steps-modal-title">
            <div className="admin-modal__header">
              <div>
                <h2 id="steps-modal-title">Cập nhật cách nấu</h2>
                <p>{stepsDish.name}</p>
              </div>
              <button type="button" onClick={() => setStepsDish(null)} aria-label="Đóng"><X size={18} /></button>
            </div>
            <p className="admin-help-text">
              Dữ liệu dùng JSON array gồm `stepNumber`, `instruction`, `durationMinutes`. Khi lưu, hệ thống thay toàn bộ bước nấu hiện tại.
            </p>
            <label className="admin-field">
              <span>Recipe steps JSON</span>
              <textarea className="admin-codearea" value={stepsDraft} onChange={(event) => setStepsDraft(event.target.value)} rows={14} />
            </label>
            <div className="admin-modal__actions">
              <Button type="button" variant="outline" onClick={() => setStepsDish(null)}>Hủy</Button>
              <Button type="button" onClick={saveSteps} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu cách nấu'}</Button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
