import React, { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle, Loader2, Save, ShieldAlert, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ApiClientError, apiClient } from '../api/client';
import { NutritionTarget, UpsertProfileRequest, UserProfile } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { activityLevelLabels, goalLabels } from '../utils/labels';

type EditableProfile = {
  displayName: string;
  age: number;
  gender: string;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  activityLevel: string;
  goal: 'lose_weight' | 'maintain_weight' | 'gain_muscle';
  mealsPerDay: number;
  includeSnack: boolean;
  preferredCuisine: string;
  allergies: string[];
  dislikedIngredientsText: string;
  medicalConditions: string[];
  healthGoalTags: string[];
  lifestyleTags: string[];
  dietaryPreferenceTags: string[];
};

const defaultProfile: EditableProfile = {
  displayName: '',
  age: 25,
  gender: 'male',
  heightCm: 170,
  weightKg: 65,
  targetWeightKg: 62,
  activityLevel: 'moderate',
  goal: 'maintain_weight',
  mealsPerDay: 3,
  includeSnack: true,
  preferredCuisine: 'vietnamese',
  allergies: [],
  dislikedIngredientsText: '',
  medicalConditions: [],
  healthGoalTags: [],
  lifestyleTags: [],
  dietaryPreferenceTags: []
};

const allergyOptions = [
  { value: 'seafood', label: 'Hải sản' },
  { value: 'peanut', label: 'Đậu phộng' },
  { value: 'dairy', label: 'Sữa' },
  { value: 'egg', label: 'Trứng' },
  { value: 'gluten', label: 'Gluten' }
];

const medicalConditionOptions = [
  { value: 'diabetes', label: 'Tiểu đường' },
  { value: 'hypertension', label: 'Tăng huyết áp' },
  { value: 'gout', label: 'Gout' },
  { value: 'kidney_disease', label: 'Bệnh thận' }
];

const personalizationTagOptions = [
  { id: 'budget_friendly', field: 'healthGoalTags' as const, label: 'Ăn tiết kiệm', desc: 'Món chi phí hợp lý' },
  { id: 'quick', field: 'healthGoalTags' as const, label: 'Nấu nhanh', desc: 'Đơn giản, ít chế biến' },
  { id: 'light_dinner', field: 'healthGoalTags' as const, label: 'Bữa tối nhẹ', desc: 'Hạn chế nặng bụng' },
  { id: 'high_protein', field: 'healthGoalTags' as const, label: 'Giàu đạm', desc: 'No lâu, hỗ trợ cơ bắp' },
  { id: 'low_oil', field: 'dietaryPreferenceTags' as const, label: 'Ít dầu mỡ', desc: 'Hạn chế món chiên xào béo' },
  { id: 'spicy', field: 'dietaryPreferenceTags' as const, label: 'Không ăn cay', desc: 'Vị nhẹ nhàng, dễ ăn' },
  { id: 'home_cooking', field: 'lifestyleTags' as const, label: 'Cơm nhà Việt', desc: 'Mâm cơm thuần Việt ấm cúng' },
  { id: 'office_worker', field: 'lifestyleTags' as const, label: 'Dân văn phòng', desc: 'Dễ chuẩn bị & mang theo' },
  { id: 'student', field: 'lifestyleTags' as const, label: 'Sinh viên', desc: 'Nhanh gọn, tiết kiệm' },
  { id: 'gym', field: 'lifestyleTags' as const, label: 'Tập gym', desc: 'Ưu tiên cơ bắp & đa lượng' },
  { id: 'meal_prep', field: 'lifestyleTags' as const, label: 'Meal prep', desc: 'Nấu sẵn, bảo quản ăn dần' }
];

const activityOptions = [
  { value: 'sedentary', label: 'Ít vận động (làm việc văn phòng, ít đi lại)' },
  { value: 'light', label: 'Vận động nhẹ (đi bộ nhẹ nhàng, tập thể dục 1-2 buổi/tuần)' },
  { value: 'lightly_active', label: 'Vận động nhẹ (đi bộ nhẹ nhàng, tập thể dục 1-2 buổi/tuần)' },
  { value: 'moderate', label: 'Vận động vừa (tập luyện năng động 3-5 buổi/tuần)' },
  { value: 'moderately_active', label: 'Vận động vừa (tập luyện năng động 3-5 buổi/tuần)' },
  { value: 'active', label: 'Vận động nhiều (tập luyện nặng 6-7 buổi/tuần)' },
  { value: 'very_active', label: 'Rất năng động (lao động chân tay nặng hoặc vận động viên)' }
];

const goalOptions = [
  { value: 'lose_weight', label: 'Giảm cân (Tạo thâm hụt calo an toàn)' },
  { value: 'maintain_weight', label: 'Duy trì cân nặng (Duy trì năng lượng cân bằng)' },
  { value: 'gain_muscle', label: 'Tăng cơ (Ưu tiên đạm và thặng dư calo nhẹ)' }
];

const preferredCuisineOptions = [
  { value: 'vietnamese', label: 'Mâm cơm Việt Nam truyền thống' },
  { value: 'western', label: 'Ẩm thực Tây Âu hiện đại' },
  { value: 'asian', label: 'Ẩm thực Châu Á tổng hợp (Hàn, Nhật, Thái...)' }
];

const toEditableProfile = (profile: UserProfile): EditableProfile => ({
  displayName: profile.displayName || '',
  age: profile.age || defaultProfile.age,
  gender: profile.gender || defaultProfile.gender,
  heightCm: Number(profile.heightCm || defaultProfile.heightCm),
  weightKg: Number(profile.weightKg || defaultProfile.weightKg),
  targetWeightKg: Number(profile.targetWeightKg || defaultProfile.targetWeightKg),
  activityLevel: profile.activityLevel || defaultProfile.activityLevel,
  goal: profile.goal || defaultProfile.goal,
  mealsPerDay: profile.mealsPerDay || defaultProfile.mealsPerDay,
  includeSnack: profile.includeSnack,
  preferredCuisine: profile.preferredCuisine || defaultProfile.preferredCuisine,
  allergies: profile.allergies || [],
  dislikedIngredientsText: (profile.dislikedIngredients || []).join(', '),
  medicalConditions: profile.medicalConditions || [],
  healthGoalTags: profile.healthGoalTags || [],
  lifestyleTags: profile.lifestyleTags || [],
  dietaryPreferenceTags: profile.dietaryPreferenceTags || []
});

const splitCommaText = (value: string) =>
  value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);

const getBmiInfo = (bmi: number) => {
  if (bmi < 18.5) return { text: 'Thiếu cân', color: '#b45309' };
  if (bmi < 23) return { text: 'Bình thường', color: '#15803d' };
  if (bmi < 25) return { text: 'Thừa cân', color: '#b45309' };
  return { text: 'Béo phì', color: '#b91c1c' };
};

const deleteAccountErrorMessage = (error: unknown) => {
  if (error instanceof ApiClientError) {
    if (error.code === 'invalid_confirmation') {
      return 'Vui lòng gõ DELETE để xác nhận xóa tài khoản.';
    }

    if (error.code === 'password_required') {
      return 'Vui lòng nhập mật khẩu hiện tại để xóa tài khoản email.';
    }

    if (error.code === 'invalid_password') {
      return 'Mật khẩu hiện tại không đúng. Vui lòng kiểm tra lại.';
    }

    return error.message;
  }

  return 'Không thể xóa tài khoản. Vui lòng thử lại.';
};

export const HealthProfilePage: React.FC = () => {
  const { deleteAccount, refreshMe } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<EditableProfile>(defaultProfile);
  const [serverProfile, setServerProfile] = useState<UserProfile | null>(null);
  const [nutritionTarget, setNutritionTarget] = useState<NutritionTarget | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    apiClient.getMyProfile()
      .then(data => {
        if (!mounted) return;
        setServerProfile(data);
        setProfile(toEditableProfile(data));

        if (data.onboardingCompleted) {
          apiClient.getNutritionTarget()
            .then(target => {
              if (mounted) setNutritionTarget(target);
            })
            .catch(() => {
              if (mounted) setNutritionTarget(null);
            });
        }
      })
      .catch(err => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Không thể tải hồ sơ sức khỏe.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const bmi = useMemo(() => {
    const heightM = profile.heightCm / 100;
    return heightM > 0 ? Number((profile.weightKg / (heightM * heightM)).toFixed(1)) : 0;
  }, [profile.heightCm, profile.weightKg]);

  const bmiInfo = getBmiInfo(bmi);

  const bmiPercent = useMemo(() => {
    if (!bmi) return 0;
    const minBmi = 15;
    const maxBmi = 35;
    const percentage = ((bmi - minBmi) / (maxBmi - minBmi)) * 100;
    return Math.min(Math.max(percentage, 0), 100);
  }, [bmi]);

  const handleChange = <K extends keyof EditableProfile>(key: K, value: EditableProfile[K]) => {
    setProfile(prev => ({ ...prev, [key]: value }));
  };

  const handleArrayChange = (key: 'allergies' | 'medicalConditions', value: string, checked: boolean) => {
    setProfile(prev => {
      const current = new Set(prev[key]);
      if (checked) current.add(value);
      else current.delete(value);
      return { ...prev, [key]: Array.from(current) };
    });
  };

  const handleTagToggle = (field: 'healthGoalTags' | 'lifestyleTags' | 'dietaryPreferenceTags', tagId: string) => {
    setProfile(prev => {
      const current = prev[field] || [];
      const updated = current.includes(tagId)
        ? current.filter(t => t !== tagId)
        : [...current, tagId];
      return { ...prev, [field]: updated };
    });
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSavedSuccess(false);

    const request: UpsertProfileRequest = {
      displayName: profile.displayName.trim(),
      age: profile.age,
      gender: profile.gender,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      targetWeightKg: profile.targetWeightKg,
      activityLevel: profile.activityLevel,
      goal: profile.goal,
      mealsPerDay: profile.mealsPerDay,
      includeSnack: profile.includeSnack,
      preferredCuisine: profile.preferredCuisine,
      allergies: profile.allergies,
      dislikedIngredients: splitCommaText(profile.dislikedIngredientsText),
      medicalConditions: profile.medicalConditions,
      healthGoalTags: profile.healthGoalTags,
      lifestyleTags: profile.lifestyleTags,
      dietaryPreferenceTags: profile.dietaryPreferenceTags
    };

    try {
      const updated = await apiClient.updateMyProfile(request);
      setServerProfile(updated);
      setProfile(toEditableProfile(updated));
      setNutritionTarget(await apiClient.getNutritionTarget());
      setSavedSuccess(true);
      await refreshMe();
      window.setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu hồ sơ sức khỏe.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteAccountError(null);

    if (deleteConfirmation.trim() !== 'DELETE') {
      setDeleteAccountError('Vui lòng gõ DELETE để xác nhận xóa tài khoản.');
      return;
    }

    setDeletingAccount(true);
    try {
      await deleteAccount({
        currentPassword: deletePassword.trim() || undefined,
        confirmationText: deleteConfirmation.trim()
      });
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteAccountError(deleteAccountErrorMessage(err));
    } finally {
      setDeletingAccount(false);
    }
  };

  if (loading) {
    return (
      <div className="np-feedback-state" style={{ minHeight: 'calc(100vh - 160px)' }}>
        <div className="np-feedback-state__icon-wrapper is-loading">
          <Loader2 size={24} className="np-feedback-state__spin" />
        </div>
        <div className="np-feedback-state__content">
          <h2>Đang tải hồ sơ sức khỏe</h2>
          <p>Hệ thống đang đồng bộ dữ liệu sinh học và mục tiêu dinh dưỡng từ tài khoản...</p>
        </div>
      </div>
    );
  }

  const isCompleted = serverProfile?.onboardingCompleted;

  return (
    <div className="health-profile-page">
      {/* Page Header */}
      <div className="np-page-header">
        <div>
          <div className="np-page-header__eyebrow">Tài khoản cá nhân</div>
          <h1>Hồ sơ sức khỏe</h1>
          <p>
            Cung cấp các số đo sinh học và thói quen ăn uống giúp NutriPlan tính toán chính xác nhu cầu năng lượng, tỷ lệ đa lượng và cá nhân hóa thực đơn AI phù hợp nhất với thể trạng của bạn.
          </p>
        </div>
        <div className="np-page-header__actions">
          <span className={`np-badge ${isCompleted ? 'np-badge-success' : 'np-badge-warning'}`} style={{ padding: '6px 14px', fontSize: 12 }}>
            {isCompleted ? 'Đã hoàn tất hồ sơ' : 'Chưa hoàn tất thiết lập'}
          </span>
          <Button
            type="submit"
            form="health-profile-form"
            variant="primary"
            disabled={saving}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 22px' }}
          >
            {saving ? <Loader2 size={16} className="spin" /> : <Save size={16} />}
            {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
          </Button>
        </div>
      </div>

      {/* medical disclaimer notice */}
      <div className="np-inline-notice np-inline-notice--warning" style={{ gap: 12, padding: 16 }}>
        <ShieldAlert size={22} style={{ flexShrink: 0, marginTop: 2, color: '#b45309' }} />
        <div>
          <strong style={{ fontSize: 14, display: 'block', marginBottom: 2 }}>Tuyên bố miễn trừ trách nhiệm y tế</strong>
          <p className="micro" style={{ color: 'var(--shade-60)', margin: 0, lineHeight: '19px' }}>
            Thông tin bệnh lý nền chỉ được sử dụng nhằm mục đích định hướng và tinh chỉnh thực đơn ở mức độ sản phẩm hỗ trợ dinh dưỡng sinh hoạt. NutriPlan không cung cấp chẩn đoán hay điều trị y khoa thay thế bác sĩ chuyên khoa hoặc các chế độ ăn bệnh lý nghiêm ngặt.
          </p>
        </div>
      </div>

      {error && (
        <div className="np-inline-notice np-inline-notice--danger" style={{ padding: 14, fontSize: 13.5 }}>
          {error}
        </div>
      )}

      {savedSuccess && (
        <div className="np-inline-notice np-inline-notice--success" style={{ padding: 14, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle size={16} style={{ color: '#16a34a' }} />
          Đã lưu thành công hồ sơ sức khỏe và cập nhật chỉ số dinh dưỡng mới.
        </div>
      )}

      {/* Main Grid Layout */}
      <div className="health-profile-layout">
        {/* Left Column: Forms */}
        <div className="profile-form-column">
          <form id="health-profile-form" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Section 1: Basic Info */}
            <Card variant="default" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <h3 className="profile-section-title">1. Thông tin cơ bản</h3>
                <p className="profile-section-desc">Các chỉ số sinh học nền tảng để NutriPlan tính toán tốc độ trao đổi chất cơ bản (BMR).</p>
              </div>

              <Input
                label="Họ và tên người dùng"
                type="text"
                required
                value={profile.displayName}
                onChange={event => handleChange('displayName', event.target.value)}
                placeholder="Ví dụ: Nguyễn Văn A"
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="np-input-suffix-wrapper">
                  <Input
                    label="Tuổi"
                    type="number"
                    min={13}
                    max={100}
                    required
                    value={profile.age}
                    onChange={event => handleChange('age', Number(event.target.value))}
                  />
                  <span className="np-input-suffix">tuổi</span>
                </div>

                <Select
                  label="Giới tính sinh học"
                  value={profile.gender}
                  onChange={event => handleChange('gender', event.target.value)}
                  options={[
                    { value: 'male', label: 'Nam' },
                    { value: 'female', label: 'Nữ' },
                    { value: 'other', label: 'Khác' }
                  ]}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="np-input-suffix-wrapper">
                  <Input
                    label="Chiều cao"
                    type="number"
                    min={80}
                    max={250}
                    required
                    value={profile.heightCm}
                    onChange={event => handleChange('heightCm', Number(event.target.value))}
                  />
                  <span className="np-input-suffix">cm</span>
                </div>

                <div className="np-input-suffix-wrapper">
                  <Input
                    label="Cân nặng hiện tại"
                    type="number"
                    min={25}
                    max={300}
                    required
                    value={profile.weightKg}
                    onChange={event => handleChange('weightKg', Number(event.target.value))}
                  />
                  <span className="np-input-suffix">kg</span>
                </div>
              </div>
            </Card>

            {/* Section 2: Goals & Activity */}
            <Card variant="default" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <h3 className="profile-section-title">2. Mục tiêu & Vận động</h3>
                <p className="profile-section-desc">Mức độ hoạt động và mục tiêu cân nặng giúp xác định tổng năng lượng tiêu hao (TDEE).</p>
              </div>

              <Select
                label="Tần suất hoạt động thể chất"
                value={profile.activityLevel}
                onChange={event => handleChange('activityLevel', event.target.value)}
                options={activityOptions}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'end' }}>
                <Select
                  label="Mục tiêu cốt lõi"
                  value={profile.goal}
                  onChange={event => handleChange('goal', event.target.value as EditableProfile['goal'])}
                  options={goalOptions}
                />

                <div className="np-input-suffix-wrapper">
                  <Input
                    label="Cân nặng mục tiêu"
                    type="number"
                    min={25}
                    max={300}
                    required
                    value={profile.targetWeightKg}
                    onChange={event => handleChange('targetWeightKg', Number(event.target.value))}
                  />
                  <span className="np-input-suffix">kg</span>
                </div>
              </div>
            </Card>

            {/* Section 3: Eating Habits */}
            <Card variant="default" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <h3 className="profile-section-title">3. Thói quen ăn uống</h3>
                <p className="profile-section-desc">Thiết lập tần suất phân bổ bữa ăn và trường phái ẩm thực yêu thích.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <Select
                  label="Số bữa ăn chính mỗi ngày"
                  value={String(profile.mealsPerDay)}
                  onChange={event => handleChange('mealsPerDay', Number(event.target.value))}
                  options={[
                    { value: '2', label: '2 bữa chính' },
                    { value: '3', label: '3 bữa chính (Sáng, Trưa, Tối)' },
                    { value: '4', label: '4 bữa nhỏ gọn' },
                    { value: '5', label: '5 bữa nhỏ (Thích hợp tăng cân)' }
                  ]}
                />

                <Select
                  label="Trường phái ẩm thực ưu tiên"
                  value={profile.preferredCuisine}
                  onChange={event => handleChange('preferredCuisine', event.target.value)}
                  options={preferredCuisineOptions}
                />
              </div>

              <label className="profile-checkbox-item" style={{ marginTop: 6, display: 'flex', padding: '12px 14px' }}>
                <input
                  type="checkbox"
                  checked={profile.includeSnack}
                  onChange={event => handleChange('includeSnack', event.target.checked)}
                  style={{ marginTop: 2 }}
                />
                <span style={{ marginLeft: 8 }}>
                  <strong style={{ fontSize: 13.5, display: 'block', color: 'var(--ink)' }}>Có thêm bữa phụ khi tạo thực đơn (Snacks)</strong>
                  <span style={{ fontSize: 11.5, color: 'var(--shade-50)', display: 'block', marginTop: 2, fontWeight: 400, lineHeight: 1.4 }}>
                    Đề xuất thêm 1 bữa nhẹ giữa buổi (hoa quả, hạt, sữa chua) hỗ trợ ổn định đường huyết và tránh đói quá mức.
                  </span>
                </span>
              </label>
            </Card>

            {/* Section 4: Personalization Tags */}
            <Card variant="default" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <h3 className="profile-section-title">4. Tùy chọn cá nhân hóa</h3>
                <p className="profile-section-desc">Các tùy chọn lối sống giúp AI ưu tiên sắp xếp các món ăn thực tế và dễ duy trì.</p>
              </div>

              <div className="profile-tag-grid">
                {personalizationTagOptions.map(tag => {
                  const selected = (profile[tag.field] || []).includes(tag.id);
                  return (
                    <div
                      key={tag.id}
                      className={`profile-tag-chip ${selected ? 'is-selected' : ''}`}
                      onClick={() => handleTagToggle(tag.field, tag.id)}
                    >
                      <span className="profile-tag-chip__indicator">
                        {selected && <Check size={11} strokeWidth={3.5} />}
                      </span>
                      <strong>{tag.label}</strong>
                      <span>{tag.desc}</span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Section 5: Restrictions & Allergies */}
            <Card variant="default" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <h3 className="profile-section-title">5. Hạn chế & Dị ứng thực phẩm</h3>
                <p className="profile-section-desc">Khai báo chế độ kiêng khem và dị ứng để AI lọc bỏ các nguyên liệu không phù hợp.</p>
              </div>

              <div>
                <label className="form-label" style={{ marginBottom: 6, display: 'block', color: 'var(--shade-60)', fontSize: 12 }}>Dị ứng thực phẩm</label>
                <div className="profile-checkbox-grid">
                  {allergyOptions.map(option => {
                    const checked = profile.allergies.includes(option.value);
                    return (
                      <label key={option.value} className={`profile-checkbox-item ${checked ? 'is-checked' : ''}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={event => handleArrayChange('allergies', option.value, event.target.checked)}
                        />
                        <span>{option.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="form-label" style={{ marginBottom: 6, display: 'block', color: 'var(--shade-60)', fontSize: 12 }}>Tình trạng sức khỏe / Bệnh nền cần lưu ý</label>
                <div className="profile-checkbox-grid">
                  {medicalConditionOptions.map(option => {
                    const checked = profile.medicalConditions.includes(option.value);
                    return (
                      <label key={option.value} className={`profile-checkbox-item ${checked ? 'is-checked' : ''}`}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={event => handleArrayChange('medicalConditions', option.value, event.target.checked)}
                        />
                        <span>{option.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <Input
                label="Nguyên liệu không thích ăn (Disliked foods)"
                type="text"
                value={profile.dislikedIngredientsText}
                onChange={event => handleChange('dislikedIngredientsText', event.target.value)}
                placeholder="Ví dụ: hành tây, tỏi, rau mùi, mướp đắng (các từ cách nhau bằng dấu phẩy)"
              />
            </Card>

            {/* Bottom Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
              <Button type="submit" variant="primary" disabled={saving} style={{ minWidth: 180, height: 42, padding: '10px 24px' }}>
                {saving ? <Loader2 size={16} className="spin" style={{ marginRight: 8 }} /> : null}
                {saving ? 'Đang lưu hồ sơ...' : 'Lưu hồ sơ sức khỏe'}
              </Button>
            </div>
          </form>
        </div>

        {/* Right Column: Summaries */}
        <div className="profile-summary-column">
          {/* Card 1: BMI Indicator */}
          <Card variant="default" style={{ padding: 24 }}>
            <h3 className="heading-sm" style={{ fontWeight: 650, marginBottom: 14 }}>Chỉ số thể hình (BMI)</h3>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span style={{ fontSize: 38, fontWeight: 330, letterSpacing: '-0.5px' }}>{bmi || '--'}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: bmiInfo.color }}>
                {bmi ? bmiInfo.text : 'Chưa đủ dữ liệu sinh học'}
              </span>
            </div>

            {bmi > 0 ? (
              <div className="bmi-gauge-container">
                <div className="bmi-gauge-bar">
                  <div className="bmi-gauge-pointer" style={{ left: `${bmiPercent}%` }} />
                </div>
                <div className="bmi-gauge-labels">
                  <span>Thiếu cân (18.5)</span>
                  <span>Bình thường (23)</span>
                  <span>Thừa cân (25)</span>
                  <span>Béo phì</span>
                </div>
              </div>
            ) : null}

            <p className="caption" style={{ color: 'var(--shade-50)', lineHeight: '18px', marginTop: 16, borderTop: '1px solid var(--hairline-light)', paddingTop: 14, marginBottom: 0 }}>
              BMI (Body Mass Index) là thước đo phổ thông. NutriPlan sẽ kết hợp thêm lượng cơ mỡ lý thuyết từ mục tiêu và thói quen tập luyện để AI tinh chỉnh tỷ lệ dinh dưỡng phù hợp nhất.
            </p>
          </Card>

          {/* Card 2: Personalization Targets */}
          <Card variant="default" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 className="heading-sm" style={{ fontWeight: 650, marginBottom: 0 }}>Mục tiêu dinh dưỡng</h3>

            <div style={{ borderBottom: '1px solid var(--hairline-light)', paddingBottom: 14 }}>
              <div className="caption" style={{ color: 'var(--shade-50)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Calories mục tiêu đề xuất</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--sage-dark)', letterSpacing: '-0.5px' }}>
                {nutritionTarget ? `${nutritionTarget.targetCalories.toLocaleString('vi-VN')} kcal` : 'Sẽ tính lại sau khi lưu'}
              </div>
              <span className="micro" style={{ color: 'var(--shade-50)', marginTop: 2, display: 'block', lineHeight: 1.4 }}>
                Năng lượng nạp vào mỗi ngày được tối ưu hóa cho mục tiêu <strong>{goalLabels[profile.goal]}</strong>.
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, borderBottom: '1px solid var(--hairline-light)', paddingBottom: 14 }}>
              <div>
                <div className="caption" style={{ color: 'var(--shade-50)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>TDEE ước tính</div>
                <div style={{ fontSize: 16, fontWeight: 650, color: 'var(--ink)' }}>
                  {nutritionTarget?.tdee ? `${nutritionTarget.tdee.toLocaleString('vi-VN')} kcal` : (serverProfile?.tdee ? `${serverProfile.tdee.toLocaleString('vi-VN')} kcal` : '-- kcal')}
                </div>
              </div>
              <div>
                <div className="caption" style={{ color: 'var(--shade-50)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Mức vận động</div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={activityLevelLabels[profile.activityLevel]}>
                  {activityLevelLabels[profile.activityLevel] || '--'}
                </div>
              </div>
            </div>

            {nutritionTarget && (
              <div style={{ borderBottom: '1px solid var(--hairline-light)', paddingBottom: 14 }}>
                <div className="caption" style={{ color: 'var(--shade-50)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Tỷ lệ đa lượng lý tưởng (Macro)</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, textAlign: 'center' }}>
                  <div style={{ background: '#fbfdfb', border: '1px solid var(--hairline-light)', padding: '6px 4px', borderRadius: 'var(--radius-sm)' }}>
                    <div className="micro" style={{ color: 'var(--shade-50)', fontWeight: 550, fontSize: 11 }}>Đạm (Pro)</div>
                    <strong style={{ fontSize: 14, color: 'var(--ink)', display: 'block', marginTop: 2 }}>{nutritionTarget.targetProteinG}g</strong>
                  </div>
                  <div style={{ background: '#fbfdfb', border: '1px solid var(--hairline-light)', padding: '6px 4px', borderRadius: 'var(--radius-sm)' }}>
                    <div className="micro" style={{ color: 'var(--shade-50)', fontWeight: 550, fontSize: 11 }}>Tinh bột (Carb)</div>
                    <strong style={{ fontSize: 14, color: 'var(--ink)', display: 'block', marginTop: 2 }}>{nutritionTarget.targetCarbsG}g</strong>
                  </div>
                  <div style={{ background: '#fbfdfb', border: '1px solid var(--hairline-light)', padding: '6px 4px', borderRadius: 'var(--radius-sm)' }}>
                    <div className="micro" style={{ color: 'var(--shade-50)', fontWeight: 550, fontSize: 11 }}>Béo (Fat)</div>
                    <strong style={{ fontSize: 14, color: 'var(--ink)', display: 'block', marginTop: 2 }}>{nutritionTarget.targetFatG}g</strong>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, color: 'var(--shade-50)' }}>
              <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: 2, color: 'var(--shade-40)' }} />
              <p className="micro" style={{ lineHeight: '16px', margin: 0 }}>
                Các thông số này đóng vai trò làm khung xương kỹ thuật để thuật toán thiết lập kế hoạch dinh dưỡng tuần.
              </p>
            </div>
          </Card>

          {/* Card 3: Trust Information Panel */}
          <Card variant="default" style={{ padding: 20, background: '#f8faf8', border: '1px dashed rgba(22, 163, 74, 0.22)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h4 className="micro" style={{ fontWeight: 700, color: 'var(--sage-dark)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Cá nhân hóa an toàn cùng AI</h4>
            <p className="micro" style={{ color: 'var(--shade-60)', margin: 0, lineHeight: '17px' }}>
              NutriPlan cam kết bảo mật tuyệt đối các chỉ số sức khỏe của bạn. Dữ liệu bệnh lý nền và thói quen ăn uống chỉ làm dữ liệu đầu vào cục bộ giúp AI đề xuất món chính xác, lọc dị ứng và cải thiện bối cảnh trò chuyện của trợ lý AI Coach.
            </p>
          </Card>
        </div>
      </div>

      <Card
        variant="default"
        style={{
          padding: 24,
          borderColor: '#fecaca',
          background: '#fffafa',
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 8,
              background: '#fee2e2',
              color: '#b91c1c',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0
            }}
          >
            <Trash2 size={20} />
          </div>
          <div>
            <h3 className="profile-section-title" style={{ color: '#991b1b' }}>Xóa tài khoản</h3>
            <p className="profile-section-desc" style={{ marginBottom: 0 }}>
              Thao tác này sẽ xóa tài khoản NutriPlan và dữ liệu liên quan như hồ sơ sức khỏe, thực đơn, danh sách đi chợ và lịch sử AI Coach. Hành động này không thể hoàn tác.
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <Input
            label="Mật khẩu hiện tại nếu đăng nhập bằng email"
            type="password"
            value={deletePassword}
            onChange={event => {
              setDeletePassword(event.target.value);
              setDeleteAccountError(null);
            }}
            placeholder="Bỏ trống nếu tài khoản Google"
          />
          <Input
            label="Gõ DELETE để xác nhận"
            type="text"
            value={deleteConfirmation}
            onChange={event => {
              setDeleteConfirmation(event.target.value);
              setDeleteAccountError(null);
            }}
            placeholder="DELETE"
          />
        </div>

        {deleteAccountError && (
          <div className="np-inline-notice np-inline-notice--danger" style={{ padding: 12, fontSize: 13.5 }}>
            {deleteAccountError}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            type="button"
            variant="subtle"
            disabled={deletingAccount}
            onClick={handleDeleteAccount}
            style={{ color: '#b91c1c', display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            {deletingAccount ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
            {deletingAccount ? 'Đang xóa tài khoản...' : 'Xóa tài khoản vĩnh viễn'}
          </Button>
        </div>
      </Card>
    </div>
  );
};
