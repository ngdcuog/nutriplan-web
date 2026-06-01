import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCcw, 
  Search, 
  Database, 
  AlertCircle, 
  ShieldAlert, 
  ArrowRight, 
  ListFilter
} from 'lucide-react';
import { apiClient } from '../api/client';
import { DishQaIssue, DishQaReport } from '../api/types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorState, LoadingState, PageHeader } from '../components/ui/FeedbackStates';

const severityLabels: Record<DishQaIssue['severity'], string> = {
  error: 'Lỗi',
  warning: 'Cảnh báo',
  info: 'Gợi ý'
};

const severityVariants: Record<DishQaIssue['severity'], 'danger' | 'warning' | 'shade'> = {
  error: 'danger',
  warning: 'warning',
  info: 'shade'
};

const categoryTranslations: Record<string, string> = {
  breakfast: 'Bữa sáng',
  main: 'Món chính',
  starch: 'Tinh bột',
  vegetable: 'Rau / Củ',
  soup: 'Canh / Súp',
  snack: 'Ăn nhẹ',
  side: 'Món phụ',
  dessert: 'Tráng miệng'
};

const issueTypeLabels: Record<string, string> = {
  missing_ingredients: 'Thiếu nguyên liệu',
  missing_recipe_steps: 'Thiếu công thức',
  missing_tags: 'Thiếu tag nhãn',
  missing_image: 'Thiếu hình ảnh',
  complete_meal_marked_as_main: 'Món combo gán sai nhóm chính',
  main_contains_starch: 'Món chính chứa tinh bột'
};

export const AdminDataQualityPage: React.FC = () => {
  const [report, setReport] = useState<DishQaReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState<'all' | DishQaIssue['severity']>('all');
  const [category, setCategory] = useState('all');

  const loadReport = async () => {
    try {
      setLoading(true);
      setError(null);
      setReport(await apiClient.getDishQaReport());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải báo cáo dữ liệu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, []);

  const categories = useMemo(() => {
    if (!report) return [];
    return [...new Set(report.categorySummary.map((item) => item.category))].sort();
  }, [report]);

  const filteredIssues = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (report?.issues ?? []).filter((issue) => {
      const translatedCode = (issueTypeLabels[issue.code] || issue.code).toLowerCase();
      const matchesSearch =
        !query ||
        issue.dishName.toLowerCase().includes(query) ||
        issue.normalizedName.toLowerCase().includes(query) ||
        issue.code.toLowerCase().includes(query) ||
        issue.message.toLowerCase().includes(query) ||
        translatedCode.includes(query);
      const matchesSeverity = severity === 'all' || issue.severity === severity;
      const matchesCategory = category === 'all' || issue.category === category;
      return matchesSearch && matchesSeverity && matchesCategory;
    });
  }, [category, report, search, severity]);

  const severityCounts = useMemo(() => {
    const issues = report?.issues ?? [];
    return {
      error: issues.filter((item) => item.severity === 'error').length,
      warning: issues.filter((item) => item.severity === 'warning').length,
      info: issues.filter((item) => item.severity === 'info').length
    };
  }, [report]);

  const dishesWithIssues = useMemo(() => {
    return new Set((report?.issues ?? []).map((i) => i.dishId)).size;
  }, [report]);

  const healthScore = useMemo(() => {
    if (!report || !report.totalDishes) return 100;
    return Math.max(0, Math.round(((report.totalDishes - dishesWithIssues) / report.totalDishes) * 100));
  }, [report, dishesWithIssues]);

  if (loading) return <LoadingState message="Đang tải báo cáo chất lượng dữ liệu..." />;
  if (error || !report) {
    return (
      <ErrorState
        title="Không thể tải báo cáo admin"
        message={error ?? 'API chưa trả dữ liệu báo cáo.'}
        onRetry={loadReport}
      />
    );
  }

  return (
    <div className="admin-page">
      {/* Admin Page Header */}
      <PageHeader
        eyebrow="ADMIN CONSOLE"
        title="Chất lượng dữ liệu món ăn"
        description="Theo dõi món thiếu nguyên liệu, công thức, tag hoặc ảnh trước khi dùng cho Meal Plan Engine."
        actions={
          <>
            <Link className="btn btn-outline" to="/admin/dishes" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
              Quản lý món
            </Link>
            <Button type="button" variant="subtle" onClick={loadReport} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
              <RefreshCcw size={15} />
              Tải lại
            </Button>
          </>
        }
      />

      {/* Operational Stat Cards Grid */}
      <div className="admin-stat-grid">
        <Card className="admin-stat-card admin-stat-card--dishes">
          <div className="admin-stat-card__icon">
            <Database size={20} />
          </div>
          <div className="admin-stat-card__content">
            <span>Tổng món ăn</span>
            <strong>{report.totalDishes}</strong>
            <small>{report.activeDishes} món đang hoạt động</small>
          </div>
        </Card>
        
        <Card className="admin-stat-card admin-stat-card--issues">
          <div className="admin-stat-card__icon">
            <ShieldAlert size={20} />
          </div>
          <div className="admin-stat-card__content">
            <span>Tổng vấn đề QA</span>
            <strong>{report.totalIssues}</strong>
            <small>Cần rà soát theo ưu tiên</small>
          </div>
        </Card>
        
        <Card className="admin-stat-card admin-stat-card--error">
          <div className="admin-stat-card__icon">
            <AlertCircle size={20} />
          </div>
          <div className="admin-stat-card__content">
            <span>Lỗi dữ liệu</span>
            <strong>{severityCounts.error}</strong>
            <small>Yêu cầu sửa chữa khẩn cấp</small>
          </div>
        </Card>
        
        <Card className="admin-stat-card admin-stat-card--warning">
          <div className="admin-stat-card__icon">
            <AlertTriangle size={20} />
          </div>
          <div className="admin-stat-card__content">
            <span>Cảnh báo</span>
            <strong>{severityCounts.warning}</strong>
            <small>Thiếu tag hoặc hình ảnh món</small>
          </div>
        </Card>
      </div>

      {/* Data Health Score Summary Panel */}
      <div className="admin-health-panel">
        <div className="admin-health-panel__info">
          <h3>Mức sẵn sàng dữ liệu (Data Readiness Index)</h3>
          <p>Tỷ lệ các món ăn hoàn toàn sạch lỗi QA trên tổng số {report.totalDishes} món ăn trong danh mục.</p>
        </div>
        <div className="admin-health-panel__score">
          <div className="admin-health-bar">
            <div 
              className={`admin-health-bar-fill ${
                healthScore >= 90 ? 'is-healthy' : healthScore >= 70 ? 'is-warning' : 'is-critical'
              }`}
              style={{ width: `${healthScore}%` }}
            />
          </div>
          <strong style={{ fontSize: 16, color: 'var(--ink)', whiteSpace: 'nowrap' }}>{healthScore}% Sẵn sàng</strong>
          <Badge variant={healthScore >= 90 ? 'success' : healthScore >= 70 ? 'warning' : 'danger'}>
            {healthScore >= 90 ? 'Ổn định' : healthScore >= 70 ? 'Cần rà soát' : 'Chưa tối ưu'}
          </Badge>
        </div>
      </div>

      {/* Category Overview Panel */}
      <Card className="admin-panel">
        <div className="admin-panel__header">
          <div>
            <h2>Tổng quan theo nhóm món</h2>
            <p>Giúp phát hiện danh mục món ăn nào còn yếu hoặc thiếu sót dữ liệu.</p>
          </div>
          {report.totalIssues === 0 ? (
            <Badge variant="success"><CheckCircle2 size={14} /> Dữ liệu sạch</Badge>
          ) : (
            <Badge variant="warning"><AlertTriangle size={14} /> Cần rà soát</Badge>
          )}
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Category (Nhóm)</th>
                <th>Tổng số món</th>
                <th>Thiếu nguyên liệu</th>
                <th>Thiếu công thức</th>
                <th>Thiếu tag nhãn</th>
                <th>Thiếu hình ảnh</th>
              </tr>
            </thead>
            <tbody>
              {report.categorySummary.map((item) => (
                <tr key={item.category}>
                  <td>
                    <strong>{categoryTranslations[item.category] || item.category}</strong>
                    <small style={{ display: 'block', fontSize: 11, color: 'var(--shade-40)', textTransform: 'none', fontWeight: 400 }}>{item.category}</small>
                  </td>
                  <td><strong>{item.total}</strong></td>
                  <td>
                    <span className={item.missingIngredients > 0 ? 'admin-qa-value admin-qa-value--critical' : 'admin-qa-value admin-qa-value--healthy'}>
                      {item.missingIngredients > 0 ? `+${item.missingIngredients}` : '—'}
                    </span>
                  </td>
                  <td>
                    <span className={item.missingRecipeSteps > 0 ? 'admin-qa-value admin-qa-value--critical' : 'admin-qa-value admin-qa-value--healthy'}>
                      {item.missingRecipeSteps > 0 ? `+${item.missingRecipeSteps}` : '—'}
                    </span>
                  </td>
                  <td>
                    <span className={item.missingTags > 0 ? 'admin-qa-value admin-qa-value--warning' : 'admin-qa-value admin-qa-value--healthy'}>
                      {item.missingTags > 0 ? `+${item.missingTags}` : '—'}
                    </span>
                  </td>
                  <td>
                    <span className={item.missingImage > 0 ? 'admin-qa-value admin-qa-value--warning' : 'admin-qa-value admin-qa-value--healthy'}>
                      {item.missingImage > 0 ? `+${item.missingImage}` : '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Priority Issues Queue Panel */}
      <Card className="admin-panel">
        <div className="admin-panel__header">
          <div>
            <h2>Danh sách cần xử lý</h2>
            <p>Sử dụng bộ lọc để khoanh vùng và xử lý dữ liệu lỗi trước khi ứng dụng cho động cơ Meal Plan.</p>
          </div>
          <Badge variant="shade">{filteredIssues.length} mục cần xử lý</Badge>
        </div>

        {/* Toolbar & Filters */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
          {/* Quick Actions Filter Strip */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="micro" style={{ color: 'var(--shade-50)', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <ListFilter size={13} /> Lọc nhanh theo lỗi:
            </span>
            <button
              type="button"
              onClick={() => { setSearch('missing_image'); setSeverity('all'); setCategory('all'); }}
              className={`btn btn-xs ${search === 'missing_image' ? 'btn-primary' : 'btn-outline'}`}
              style={{ borderRadius: 'var(--radius-pill)', fontSize: 12 }}
            >
              Thiếu hình ảnh
            </button>
            <button
              type="button"
              onClick={() => { setSearch('missing_recipe_steps'); setSeverity('all'); setCategory('all'); }}
              className={`btn btn-xs ${search === 'missing_recipe_steps' ? 'btn-primary' : 'btn-outline'}`}
              style={{ borderRadius: 'var(--radius-pill)', fontSize: 12 }}
            >
              Thiếu công thức
            </button>
            <button
              type="button"
              onClick={() => { setSearch('missing_ingredients'); setSeverity('all'); setCategory('all'); }}
              className={`btn btn-xs ${search === 'missing_ingredients' ? 'btn-primary' : 'btn-outline'}`}
              style={{ borderRadius: 'var(--radius-pill)', fontSize: 12 }}
            >
              Thiếu nguyên liệu
            </button>
            {(search || severity !== 'all' || category !== 'all') && (
              <button
                type="button"
                onClick={() => { setSearch(''); setSeverity('all'); setCategory('all'); }}
                className="btn btn-xs btn-subtle"
                style={{ borderRadius: 'var(--radius-pill)', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 2 }}
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>

          {/* Standard Filters */}
          <div className="admin-toolbar">
            <label className="admin-search">
              <Search size={16} />
              <input 
                value={search} 
                onChange={(event) => setSearch(event.target.value)} 
                placeholder="Tìm món, mã lỗi, nội dung..." 
                style={{ fontSize: 13.5 }}
              />
            </label>
            <select value={severity} onChange={(event) => setSeverity(event.target.value as 'all' | DishQaIssue['severity'])} style={{ fontSize: 13.5 }}>
              <option value="all">Tất cả mức độ</option>
              <option value="error">Mức độ: Lỗi</option>
              <option value="warning">Mức độ: Cảnh báo</option>
              <option value="info">Mức độ: Gợi ý</option>
            </select>
            <select value={category} onChange={(event) => setCategory(event.target.value)} style={{ fontSize: 13.5 }}>
              <option value="all">Tất cả category</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {categoryTranslations[item] || item} ({item})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Priority Table Queue */}
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên món ăn</th>
                <th>Category</th>
                <th>Mức độ</th>
                <th>Mã vấn đề</th>
                <th>Mô tả chi tiết QA</th>
                <th style={{ textAlign: 'right' }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {filteredIssues.map((issue) => (
                <tr key={`${issue.dishId}-${issue.code}-${issue.message}`} style={{ verticalAlign: 'middle' }}>
                  <td>
                    <strong>{issue.dishName}</strong>
                    <small>{issue.normalizedName}</small>
                  </td>
                  <td>
                    <span style={{ fontSize: 13 }}>{categoryTranslations[issue.category] || issue.category}</span>
                    <small style={{ fontSize: 10.5, color: 'var(--shade-45)' }}>{issue.category}</small>
                  </td>
                  <td>
                    <Badge variant={severityVariants[issue.severity]}>{severityLabels[issue.severity]}</Badge>
                  </td>
                  <td>
                    <code style={{ fontSize: 11.5 }}>{issue.code}</code>
                  </td>
                  <td style={{ fontSize: 13.5, color: 'var(--shade-70)', maxWidth: 360, lineHeight: 1.45 }}>
                    <div style={{ fontWeight: 550, color: 'var(--ink)', marginBottom: 2 }}>
                      {issueTypeLabels[issue.code] || issue.code}
                    </div>
                    {issue.message}
                  </td>
                  <td style={{ textAlign: 'right', verticalAlign: 'middle' }}>
                    <Link 
                      className="btn btn-xs btn-outline" 
                      to={`/admin/dishes?edit=${issue.dishId}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, borderRadius: 'var(--radius-pill)', fontWeight: 600, padding: '4px 10px', fontSize: 12 }}
                    >
                      Sửa món <ArrowRight size={12} />
                    </Link>
                  </td>
                </tr>
              ))}
              {filteredIssues.length === 0 && (
                <tr>
                  <td colSpan={6} className="admin-table__empty" style={{ padding: 40, textAlign: 'center', color: 'var(--shade-50)' }}>
                    Không có vấn đề phù hợp bộ lọc. Dữ liệu đang đạt trạng thái ổn định!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
