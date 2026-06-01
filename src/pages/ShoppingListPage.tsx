import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Check, CheckCircle2, Edit2, List, Plus, ShoppingCart, Tag, Trash2, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { MealPlan, ShoppingItem, ShoppingList } from '../api/types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ErrorState, LoadingState, PageHeader } from '../components/ui/FeedbackStates';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Toast, ToastState } from '../components/ui/Toast';
import { formatAmount, formatDate } from '../utils/format';
import { ingredientCategoryLabels, mealTypeLabels } from '../utils/labels';

type ViewMode = 'byCategory' | 'flatWeek' | 'byDay';
type Scope = 'all' | 'today' | '3days';

export const ShoppingListPage: React.FC = () => {
  const [activeList, setActiveList] = useState<ShoppingList | null>(null);
  const [activePlan, setActivePlan] = useState<MealPlan | null>(null);
  const [filterScope, setFilterScope] = useState<Scope>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('byCategory');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmComplete, setConfirmComplete] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [addName, setAddName] = useState('');
  const [addCategory, setAddCategory] = useState('meat_fish');
  const [addAmount, setAddAmount] = useState(100);
  const [addUnit, setAddUnit] = useState('g');
  const [addNotes, setAddNotes] = useState('');

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAmount, setEditAmount] = useState(0);
  const [editUnit, setEditUnit] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const categoryOptions = Object.keys(ingredientCategoryLabels).map((key) => ({
    value: key,
    label: ingredientCategoryLabels[key]
  }));

  const loadActiveList = async () => {
    setLoading(true);
    setError(null);
    try {
      const lists = await apiClient.getShoppingLists({ status: 'active' });
      if (lists.items.length === 0) {
        setActiveList(null);
        setActivePlan(null);
        return;
      }

      const fullList = await apiClient.getShoppingListById(lists.items[0].id);
      setActiveList(fullList);

      try {
        setActivePlan(await apiClient.getMealPlanById(fullList.mealPlanId));
      } catch {
        setActivePlan(null);
      }
    } catch (err: any) {
      setError(err?.message || 'Không thể tải danh sách đi chợ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActiveList();
  }, []);

  const todayDay = useMemo(() => {
    if (!activePlan) return 1;
    const today = new Date(new Date().toISOString().split('T')[0]);
    const start = new Date(activePlan.startDate.split('T')[0]);
    const diffDays = Math.floor((today.getTime() - start.getTime()) / 86400000);
    if (diffDays >= 0 && diffDays < activePlan.durationDays) return diffDays + 1;
    return 1;
  }, [activePlan]);

  const matchesScope = (item: ShoppingItem) => {
    if (filterScope === 'all') return true;
    if (!item.sources || item.sources.length === 0) return true;
    if (filterScope === 'today') return item.sources.some((source) => source.day === todayDay);
    return item.sources.some((source) => source.day >= todayDay && source.day <= todayDay + 2);
  };

  const getDisplayAmount = (item: ShoppingItem) => {
    if (filterScope === 'all' || !item.sources || item.sources.length === 0) return item.totalAmount;
    const sources = item.sources.filter((source) => {
      if (filterScope === 'today') return source.day === todayDay;
      return source.day >= todayDay && source.day <= todayDay + 2;
    });
    return sources.reduce((sum, source) => sum + source.amount, 0);
  };

  const filteredItems = (activeList?.week.items || []).filter(matchesScope);
  const checkedCount = filteredItems.filter((item) => item.isChecked).length;
  const progressPercent = filteredItems.length ? Math.round((checkedCount / filteredItems.length) * 100) : 0;

  const toggleChecked = async (item: ShoppingItem) => {
    if (!activeList) return;
    try {
      setActiveList(await apiClient.updateShoppingItemChecked(activeList.id, item.id, !item.isChecked));
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể cập nhật trạng thái.' });
    }
  };

  const addItem = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeList || !addName.trim()) return;
    try {
      setActiveList(await apiClient.addShoppingItem(activeList.id, {
        name: addName.trim(),
        category: addCategory,
        totalAmount: Number(addAmount),
        unit: addUnit.trim(),
        notes: addNotes.trim() || undefined
      }));
      setShowAddForm(false);
      setAddName('');
      setAddNotes('');
      setToast({ tone: 'success', message: 'Đã thêm nguyên liệu.' });
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể thêm nguyên liệu.' });
    }
  };

  const startEdit = (item: ShoppingItem) => {
    setEditingItemId(item.id);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditAmount(item.totalAmount);
    setEditUnit(item.unit);
    setEditNotes(item.notes || '');
  };

  const saveEdit = async (itemId: string) => {
    if (!activeList || !editName.trim()) return;
    try {
      setActiveList(await apiClient.updateShoppingItem(activeList.id, itemId, {
        name: editName.trim(),
        category: editCategory,
        totalAmount: Number(editAmount),
        unit: editUnit.trim(),
        notes: editNotes.trim() || null
      }));
      setEditingItemId(null);
      setToast({ tone: 'success', message: 'Đã cập nhật nguyên liệu.' });
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể cập nhật nguyên liệu.' });
    }
  };

  const deleteItem = async () => {
    if (!activeList || !confirmDeleteId) return;
    try {
      setActiveList(await apiClient.deleteShoppingItem(activeList.id, confirmDeleteId));
      setConfirmDeleteId(null);
      setToast({ tone: 'success', message: 'Đã xóa nguyên liệu.' });
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể xóa nguyên liệu.' });
    }
  };

  const completeList = async () => {
    if (!activeList) return;
    try {
      await apiClient.completeShoppingList(activeList.id);
      setConfirmComplete(false);
      setToast({ tone: 'success', message: 'Đã hoàn thành danh sách đi chợ.' });
      await loadActiveList();
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể hoàn thành danh sách.' });
    }
  };

  if (loading) return <LoadingState message="Đang tải danh sách đi chợ..." />;
  if (error) return <ErrorState message={error} onRetry={loadActiveList} />;

  const renderItem = (item: ShoppingItem) => {
    const isEditing = editingItemId === item.id;
    return (
      <Card key={item.id} className={`shopping-item ${item.isChecked ? 'is-checked' : ''}`}>
        {isEditing ? (
          <div className="shopping-item__edit">
            <input className="np-input" value={editName} onChange={(event) => setEditName(event.target.value)} />
            <select className="np-select" value={editCategory} onChange={(event) => setEditCategory(event.target.value)}>
              {categoryOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <input className="np-input" type="number" value={editAmount} onChange={(event) => setEditAmount(Number(event.target.value))} />
            <input className="np-input" value={editUnit} onChange={(event) => setEditUnit(event.target.value)} />
            <input className="np-input shopping-item__note-input" value={editNotes} onChange={(event) => setEditNotes(event.target.value)} placeholder="Ghi chú" />
            <button onClick={() => saveEdit(item.id)}><Check size={16} /></button>
            <button onClick={() => setEditingItemId(null)}><X size={16} /></button>
          </div>
        ) : (
          <>
            <label className="shopping-item__main">
              <input type="checkbox" checked={item.isChecked} onChange={() => toggleChecked(item)} />
              <span>
                <strong>{item.name}</strong>
                {item.notes && <small>{item.notes}</small>}
                {item.sources && item.sources.length > 0 && (
                  <em>{item.sources.slice(0, 2).map((source) => `Ngày ${source.day} - ${source.dishName}`).join(' · ')}{item.sources.length > 2 ? ` · +${item.sources.length - 2} món` : ''}</em>
                )}
              </span>
            </label>
            <div className="shopping-item__actions">
              <strong>{formatAmount(getDisplayAmount(item), item.unit)}</strong>
              <button onClick={() => startEdit(item)} title="Sửa"><Edit2 size={14} /></button>
              <button onClick={() => setConfirmDeleteId(item.id)} title="Xóa"><Trash2 size={14} /></button>
            </div>
          </>
        )}
      </Card>
    );
  };

  return (
    <div className="shopping-page">
      <PageHeader
        eyebrow="Secondary Flow"
        title="Nguyên liệu cần chuẩn bị"
        description="Danh sách đi chợ là công cụ phụ từ thực đơn. Dùng để xem nhanh cần mua gì, không bắt buộc phải tick từng món."
        actions={activeList && (
          <>
            <Link to="/today"><Button variant="subtle" size="sm">Về Hôm nay</Button></Link>
            <Button variant="outline" size="sm" onClick={() => setConfirmComplete(true)}>
              <CheckCircle2 size={16} /> Đánh dấu đã chuẩn bị xong
            </Button>
          </>
        )}
      />

      {activeList ? (
        <>
          <Card className="shopping-progress">
            <div>
              <h2>{activeList.name}</h2>
              <p>Tạo ngày {formatDate(activeList.generatedAt)}</p>
            </div>
            <div>
              <strong>{progressPercent}%</strong>
              <span>{checkedCount} / {filteredItems.length} nguyên liệu</span>
            </div>
            <i><b style={{ width: `${progressPercent}%` }} /></i>
          </Card>

          <div className="shopping-controls">
            <div className="shopping-tabs">
              <button className={viewMode === 'byCategory' ? 'is-active' : ''} onClick={() => setViewMode('byCategory')}><Tag size={14} /> Theo nhóm</button>
              <button className={viewMode === 'flatWeek' ? 'is-active' : ''} onClick={() => setViewMode('flatWeek')}><List size={14} /> Danh sách nhanh</button>
              <button className={viewMode === 'byDay' ? 'is-active' : ''} onClick={() => setViewMode('byDay')}><Calendar size={14} /> Theo ngày</button>
            </div>
            <select className="np-select" value={filterScope} onChange={(event) => setFilterScope(event.target.value as Scope)}>
              <option value="all">Toàn bộ kế hoạch</option>
              <option value="today">Chỉ hôm nay - ngày {todayDay}</option>
              <option value="3days">3 ngày kế tiếp</option>
            </select>
            <Button variant="subtle" size="sm" onClick={() => setShowAddForm((value) => !value)}><Plus size={14} /> Thêm nguyên liệu</Button>
          </div>

          {showAddForm && (
            <Card className="shopping-add-form">
              <h2>Thêm nguyên liệu ngoài</h2>
              <form onSubmit={addItem}>
                <Input label="Tên nguyên liệu" required value={addName} onChange={(event) => setAddName(event.target.value)} />
                <Select label="Nhóm hàng" options={categoryOptions} value={addCategory} onChange={(event) => setAddCategory(event.target.value)} />
                <Input label="Số lượng" type="number" min={1} required value={addAmount} onChange={(event) => setAddAmount(Number(event.target.value))} />
                <Input label="Đơn vị" required value={addUnit} onChange={(event) => setAddUnit(event.target.value)} />
                <Input label="Ghi chú" value={addNotes} onChange={(event) => setAddNotes(event.target.value)} />
                <Button type="submit">Thêm vào danh sách</Button>
              </form>
            </Card>
          )}

          {viewMode === 'byCategory' && (
            <div className="shopping-groups">
              {activeList.byCategory
                .map((group) => ({ ...group, items: group.items.filter(matchesScope) }))
                .filter((group) => group.items.length > 0)
                .map((group) => (
                  <section key={group.category}>
                    <h2>{ingredientCategoryLabels[group.category] || group.category} ({group.items.length})</h2>
                    <div>{group.items.map(renderItem)}</div>
                  </section>
                ))}
            </div>
          )}

          {viewMode === 'flatWeek' && (
            <div className="shopping-groups">
              <section>
                <h2>Danh sách nhanh ({filteredItems.length})</h2>
                <div>{filteredItems.map(renderItem)}</div>
              </section>
            </div>
          )}

          {viewMode === 'byDay' && (
            <div className="shopping-day-groups">
              {activeList.byDay
                .filter((day) => filterScope === 'all' || (filterScope === 'today' ? day.day === todayDay : day.day >= todayDay && day.day <= todayDay + 2))
                .map((day) => (
                  <Card key={day.day} className="shopping-day-card">
                    <h2>Ngày {day.day}</h2>
                    {day.meals.map((meal) => (
                      <div key={meal.mealType}>
                        <h3>{mealTypeLabels[meal.mealType] || meal.mealType}</h3>
                        {meal.categories.map((categoryGroup) => (
                          <div key={categoryGroup.category}>
                            <span>{ingredientCategoryLabels[categoryGroup.category] || categoryGroup.category}</span>
                            {categoryGroup.items.map((item) => (
                              <p key={item.id}><b>{item.name}</b><strong>{formatAmount(item.totalAmount, item.unit)}</strong></p>
                            ))}
                          </div>
                        ))}
                      </div>
                    ))}
                  </Card>
                ))}
            </div>
          )}
        </>
      ) : (
        <Card className="shopping-empty">
          <ShoppingCart size={46} strokeWidth={1.5} />
          <h2>Chưa có danh sách nguyên liệu</h2>
          <p>Tạo hoặc kích hoạt thực đơn trước. Khi cần chuẩn bị đồ, bạn có thể tạo danh sách từ thực đơn đó.</p>
          <Link to="/today"><Button>Về màn Hôm nay</Button></Link>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Xóa nguyên liệu?"
        message="Nguyên liệu này sẽ được xóa khỏi danh sách đi chợ hiện tại."
        confirmLabel="Xóa"
        danger
        onConfirm={deleteItem}
        onCancel={() => setConfirmDeleteId(null)}
      />
      <ConfirmDialog
        open={confirmComplete}
        title="Hoàn thành danh sách?"
        message="Danh sách sẽ được chuyển sang trạng thái hoàn thành."
        confirmLabel="Hoàn thành"
        onConfirm={completeList}
        onCancel={() => setConfirmComplete(false)}
      />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
