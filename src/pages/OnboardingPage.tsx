import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { UpsertProfileRequest } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';

type Goal = 'lose_weight' | 'maintain_weight' | 'gain_muscle';
type ToggleField =
  | 'healthGoalTags'
  | 'lifestyleTags'
  | 'dietaryPreferenceTags'
  | 'allergies'
  | 'dislikedIngredients'
  | 'medicalConditions';

interface FlashcardOption {
  id: string;
  field: ToggleField;
  title: string;
  description: string;
}

const goalOptions: Array<{ value: Goal; title: string; description: string }> = [
  {
    value: 'lose_weight',
    title: 'Giảm cân',
    description: 'Tạo thực đơn vừa đủ năng lượng, bữa tối nhẹ và dễ duy trì.'
  },
  {
    value: 'maintain_weight',
    title: 'Giữ cân',
    description: 'Cân bằng dinh dưỡng, phù hợp nhịp sinh hoạt hằng ngày.'
  },
  {
    value: 'gain_muscle',
    title: 'Tăng cơ',
    description: 'Ưu tiên món giàu đạm và khẩu phần hợp với tập luyện.'
  }
];

const preferenceCards: FlashcardOption[] = [
  { id: 'budget_friendly', field: 'healthGoalTags', title: 'Ăn tiết kiệm', description: 'Ưu tiên món dễ mua, chi phí hợp lý.' },
  { id: 'quick', field: 'healthGoalTags', title: 'Nấu nhanh', description: 'Ưu tiên món đơn giản, ít thao tác.' },
  { id: 'light_dinner', field: 'healthGoalTags', title: 'Bữa tối nhẹ', description: 'Giảm cảm giác nặng bụng vào buổi tối.' },
  { id: 'high_protein', field: 'healthGoalTags', title: 'Giàu đạm', description: 'Phù hợp người tập luyện hoặc muốn no lâu.' },
  { id: 'low_oil', field: 'dietaryPreferenceTags', title: 'Ít dầu mỡ', description: 'Hạn chế món chiên và món quá béo.' },
  { id: 'home_cooking', field: 'lifestyleTags', title: 'Ăn cơm nhà', description: 'Hợp bữa cơm Việt quen thuộc.' },
  { id: 'office_worker', field: 'lifestyleTags', title: 'Dân văn phòng', description: 'Ưu tiên món dễ chuẩn bị và dễ mang theo.' },
  { id: 'student', field: 'lifestyleTags', title: 'Sinh viên', description: 'Đơn giản, tiết kiệm và dễ mua nguyên liệu.' },
  { id: 'gym', field: 'lifestyleTags', title: 'Tập gym', description: 'Ưu tiên protein và macro rõ ràng.' },
  { id: 'meal_prep', field: 'lifestyleTags', title: 'Meal prep', description: 'Hợp người muốn chuẩn bị trước vài bữa.' }
];

const avoidCards: FlashcardOption[] = [
  { id: 'seafood', field: 'allergies', title: 'Dị ứng hải sản', description: 'Tránh tôm, cua, mực và món liên quan.' },
  { id: 'peanut', field: 'allergies', title: 'Dị ứng đậu phộng', description: 'Hạn chế món có đậu phộng hoặc sốt liên quan.' },
  { id: 'dairy', field: 'allergies', title: 'Không dung nạp sữa', description: 'Tránh sữa và chế phẩm từ sữa.' },
  { id: 'egg', field: 'allergies', title: 'Dị ứng trứng', description: 'Không đề xuất món dùng trứng làm thành phần chính.' },
  { id: 'fish', field: 'dislikedIngredients', title: 'Không thích cá', description: 'Giảm ưu tiên các món cá.' },
  { id: 'beef', field: 'dislikedIngredients', title: 'Không thích thịt bò', description: 'Giảm ưu tiên món từ thịt bò.' },
  { id: 'spicy', field: 'dietaryPreferenceTags', title: 'Không ăn cay', description: 'Ưu tiên món vị nhẹ, dễ ăn.' },
  { id: 'diabetes', field: 'medicalConditions', title: 'Tiểu đường', description: 'Cần thận trọng với tinh bột và đường.' },
  { id: 'hypertension', field: 'medicalConditions', title: 'Huyết áp cao', description: 'Cần thận trọng với muối và món mặn.' },
  { id: 'gout', field: 'medicalConditions', title: 'Gout', description: 'Cần thận trọng với đạm purin cao.' }
];

const splitCommaText = (value: string) =>
  value
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);

const todayIso = () => new Date().toISOString().slice(0, 10);

export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, refreshMe } = useAuth();
  const [step, setStep] = useState(1);
  const [goal, setGoal] = useState<Goal>('lose_weight');
  const [targetWeightKg, setTargetWeightKg] = useState<number | ''>('');
  const [gender, setGender] = useState('male');
  const [age, setAge] = useState(25);
  const [heightCm, setHeightCm] = useState(170);
  const [weightKg, setWeightKg] = useState(65);
  const [activityLevel, setActivityLevel] = useState('moderate');
  const [mealsPerDay, setMealsPerDay] = useState(3);
  const [includeSnack, setIncludeSnack] = useState(true);
  const [healthGoalTags, setHealthGoalTags] = useState<string[]>([]);
  const [lifestyleTags, setLifestyleTags] = useState<string[]>([]);
  const [dietaryPreferenceTags, setDietaryPreferenceTags] = useState<string[]>([]);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [dislikedIngredients, setDislikedIngredients] = useState<string[]>([]);
  const [medicalConditions, setMedicalConditions] = useState<string[]>([]);
  const [customAvoid, setCustomAvoid] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalSteps = 6;
  const progress = `${Math.round((step / totalSteps) * 100)}%`;

  const selectedMap = useMemo<Record<ToggleField, string[]>>(() => ({
    healthGoalTags,
    lifestyleTags,
    dietaryPreferenceTags,
    allergies,
    dislikedIngredients,
    medicalConditions
  }), [healthGoalTags, lifestyleTags, dietaryPreferenceTags, allergies, dislikedIngredients, medicalConditions]);

  const setFieldValues = (field: ToggleField, values: string[]) => {
    const uniqueValues = Array.from(new Set(values));
    if (field === 'healthGoalTags') setHealthGoalTags(uniqueValues);
    if (field === 'lifestyleTags') setLifestyleTags(uniqueValues);
    if (field === 'dietaryPreferenceTags') setDietaryPreferenceTags(uniqueValues);
    if (field === 'allergies') setAllergies(uniqueValues);
    if (field === 'dislikedIngredients') setDislikedIngredients(uniqueValues);
    if (field === 'medicalConditions') setMedicalConditions(uniqueValues);
  };

  const toggleValue = (field: ToggleField, value: string) => {
    const current = selectedMap[field];
    setFieldValues(
      field,
      current.includes(value) ? current.filter(item => item !== value) : [...current, value]
    );
  };

  const canContinue = () => {
    if (step === 2) return age >= 13 && heightCm > 0 && weightKg > 0;
    return true;
  };

  const goNext = () => {
    setError(null);
    if (!canContinue()) {
      setError('Vui lòng nhập đủ thông tin bắt buộc trước khi tiếp tục.');
      return;
    }
    setStep(current => Math.min(totalSteps, current + 1));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);

    const request: UpsertProfileRequest = {
      displayName: user?.fullName || undefined,
      goal,
      targetWeightKg: targetWeightKg === '' ? undefined : Number(targetWeightKg),
      gender,
      age,
      heightCm,
      weightKg,
      activityLevel,
      mealsPerDay,
      includeSnack,
      preferredCuisine: 'vietnamese',
      allergies,
      dislikedIngredients: [...dislikedIngredients, ...splitCommaText(customAvoid)],
      medicalConditions,
      healthGoalTags,
      lifestyleTags,
      dietaryPreferenceTags
    };

    try {
      await apiClient.completeOnboarding(request);
      await apiClient.generateMealPlanFromProfile({
        name: 'Kế hoạch 3 ngày đầu tiên',
        durationDays: 3,
        startDate: todayIso(),
        activate: true
      });
      await refreshMe();
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể hoàn tất onboarding lúc này.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderFlashcards = (items: FlashcardOption[]) => (
    <div className="flashcard-grid">
      {items.map(item => {
        const selected = selectedMap[item.field].includes(item.id);
        return (
          <button
            key={`${item.field}-${item.id}`}
            type="button"
            className={`flashcard-option ${selected ? 'is-selected' : ''}`}
            onClick={() => toggleValue(item.field, item.id)}
          >
            <span className="flashcard-option__check">{selected && <Check size={15} />}</span>
            <strong>{item.title}</strong>
            <span>{item.description}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <main className="auth-page">
      <Card className="onboarding-card onboarding-card--wide">
        <div className="onboarding-progress">
          <div>
            <span className="caption">Bước {step} / {totalSteps}</span>
            <h1 className="heading-lg">Thiết lập NutriPlan của bạn</h1>
          </div>
          <div className="onboarding-progress__track">
            <span style={{ width: progress }} />
          </div>
        </div>

        {error && <div className="auth-error">{error}</div>}

        {step === 1 && (
          <section className="onboarding-section">
            <p className="caption">Chọn mục tiêu chính để NutriPlan tính calories và ưu tiên món phù hợp.</p>
            <div className="flashcard-grid">
              {goalOptions.map(option => (
                <button
                  key={option.value}
                  type="button"
                  className={`flashcard-option ${goal === option.value ? 'is-selected' : ''}`}
                  onClick={() => setGoal(option.value)}
                >
                  <span className="flashcard-option__check">{goal === option.value && <Check size={15} />}</span>
                  <strong>{option.title}</strong>
                  <span>{option.description}</span>
                </button>
              ))}
            </div>
            <Input
              label="Cân nặng mục tiêu (kg, không bắt buộc)"
              type="number"
              min={20}
              max={250}
              value={targetWeightKg}
              onChange={event => setTargetWeightKg(event.target.value === '' ? '' : Number(event.target.value))}
            />
          </section>
        )}

        {step === 2 && (
          <section className="onboarding-section">
            <p className="caption">Các thông tin này giúp tính TDEE và khẩu phần. Đây là phần nên nhập chính xác.</p>
            <div className="onboarding-grid">
              <Select
                label="Giới tính"
                value={gender}
                onChange={event => setGender(event.target.value)}
                options={[
                  { value: 'male', label: 'Nam' },
                  { value: 'female', label: 'Nữ' },
                  { value: 'other', label: 'Khác' }
                ]}
              />
              <Input label="Tuổi" type="number" min={13} max={100} value={age} onChange={event => setAge(Number(event.target.value))} />
              <Input label="Chiều cao (cm)" type="number" min={120} max={230} value={heightCm} onChange={event => setHeightCm(Number(event.target.value))} />
              <Input label="Cân nặng hiện tại (kg)" type="number" min={30} max={250} value={weightKg} onChange={event => setWeightKg(Number(event.target.value))} />
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="onboarding-section">
            <p className="caption">Chọn nhịp sinh hoạt để bữa ăn đầu tiên không bị quá xa thực tế.</p>
            <div className="onboarding-grid">
              <Select
                label="Mức vận động"
                value={activityLevel}
                onChange={event => setActivityLevel(event.target.value)}
                options={[
                  { value: 'sedentary', label: 'Ít vận động' },
                  { value: 'light', label: 'Vận động nhẹ' },
                  { value: 'moderate', label: 'Vận động vừa' },
                  { value: 'active', label: 'Vận động nhiều' },
                  { value: 'very_active', label: 'Rất năng động' }
                ]}
              />
              <Select
                label="Số bữa chính mỗi ngày"
                value={String(mealsPerDay)}
                onChange={event => setMealsPerDay(Number(event.target.value))}
                options={[
                  { value: '2', label: '2 bữa' },
                  { value: '3', label: '3 bữa' },
                  { value: '4', label: '4 bữa nhỏ' }
                ]}
              />
            </div>
            <label className="checkbox-card">
              <input
                type="checkbox"
                checked={includeSnack}
                onChange={event => setIncludeSnack(event.target.checked)}
              />
              <span>
                <strong>Thêm bữa phụ</strong>
                <small>Phù hợp nếu bạn dễ đói giữa buổi hoặc đang tập luyện.</small>
              </span>
            </label>
          </section>
        )}

        {step === 4 && (
          <section className="onboarding-section">
            <p className="caption">Chọn nhanh những điều giống bạn. Có thể bỏ qua nếu chưa chắc.</p>
            {renderFlashcards(preferenceCards)}
          </section>
        )}

        {step === 5 && (
          <section className="onboarding-section">
            <p className="caption">Các lựa chọn này giúp app tránh món không phù hợp. Với bệnh nền, NutriPlan chỉ hỗ trợ tham khảo.</p>
            {renderFlashcards(avoidCards)}
            <Input
              label="Nguyên liệu hoặc món muốn tránh thêm"
              placeholder="Ví dụ: gan, lòng, rau mùi"
              value={customAvoid}
              onChange={event => setCustomAvoid(event.target.value)}
            />
          </section>
        )}

        {step === 6 && (
          <section className="onboarding-section">
            <p className="caption">NutriPlan sẽ lưu hồ sơ, tạo kế hoạch 3 ngày đầu tiên và đưa bạn về màn Hôm nay.</p>
            <div className="onboarding-review">
              <div><span>Mục tiêu</span><strong>{goalOptions.find(item => item.value === goal)?.title}</strong></div>
              <div><span>Thông tin cơ bản</span><strong>{age} tuổi, {heightCm} cm, {weightKg} kg</strong></div>
              <div><span>Bữa ăn</span><strong>{mealsPerDay} bữa/ngày{includeSnack ? ' + bữa phụ' : ''}</strong></div>
              <div><span>Ưu tiên đã chọn</span><strong>{healthGoalTags.length + lifestyleTags.length + dietaryPreferenceTags.length} thẻ</strong></div>
              <div><span>Cần tránh</span><strong>{allergies.length + dislikedIngredients.length + medicalConditions.length + splitCommaText(customAvoid).length} mục</strong></div>
            </div>
          </section>
        )}

        <div className="onboarding-actions">
          <Button
            type="button"
            variant="subtle"
            disabled={step === 1 || submitting}
            onClick={() => setStep(current => Math.max(1, current - 1))}
          >
            <ChevronLeft size={16} />
            Quay lại
          </Button>
          {step < totalSteps ? (
            <Button type="button" onClick={goNext}>
              Tiếp tục
            </Button>
          ) : (
            <Button type="button" onClick={handleSubmit} disabled={submitting}>
              {submitting ? <Loader2 size={16} className="spin" /> : null}
              Hoàn tất và tạo kế hoạch
            </Button>
          )}
        </div>
      </Card>
    </main>
  );
};
