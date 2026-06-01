import React, { useEffect, useMemo, useState } from 'react';
import { Check, CheckCircle2, Crown, Loader2, ShieldAlert, Sparkles, X } from 'lucide-react';
import { apiClient } from '../api/client';
import { EntitlementsResponse, SubscriptionPlan } from '../api/types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorState, LoadingState } from '../components/ui/FeedbackStates';
import { Toast, ToastState } from '../components/ui/Toast';

const premiumFeatures = [
  'Tạo thực đơn cá nhân hóa trọn vẹn 7 ngày',
  'Lên đến 30 kế hoạch thực đơn mỗi tháng',
  'Tự động xuất danh sách đi chợ tuần chi tiết',
  'AI Coach 30 lượt/ngày (Free giới hạn 3 lượt)',
  'AI Today Summary & Gợi ý đổi món thông minh',
  'Lưu trữ không giới hạn thực đơn trong lịch sử'
];

export const PricingPage: React.FC = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [entitlements, setEntitlements] = useState<EntitlementsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [payingPlanCode, setPayingPlanCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const premiumPlans = useMemo(() => plans.filter((plan) => plan.code !== 'free'), [plans]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [planResponse, entitlementResponse] = await Promise.all([
        apiClient.getSubscriptionPlans(),
        apiClient.getMyEntitlements()
      ]);
      setPlans(planResponse);
      setEntitlements(entitlementResponse);
    } catch (err: any) {
      setError(err?.message || 'Không thể tải thông tin gói dịch vụ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const startPayment = async (planCode: string) => {
    setPayingPlanCode(planCode);
    try {
      const result = await apiClient.createPayosPayment(planCode);
      window.location.href = result.checkoutUrl;
    } catch (err: any) {
      setToast({ tone: 'error', message: err?.message || 'Không thể kết nối cổng payOS. Vui lòng thử lại sau.' });
      setPayingPlanCode(null);
    }
  };

  if (loading) return <LoadingState message="Đang tải thông tin Premium..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const hasPremium = Boolean(entitlements?.hasPremium);

  return (
    <div className="pricing-page" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Page Header */}
      <div className="np-page-header">
        <div>
          <div className="np-page-header__eyebrow">Tài khoản nâng cấp</div>
          <h1>NutriPlan Premium</h1>
          <p>
            Mở khóa khả năng lập kế hoạch ăn uống trọn vẹn 7 ngày, tự động xuất danh sách đi chợ và trò chuyện không giới hạn hạn ngạch cùng Trợ lý dinh dưỡng AI Coach.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            <span className="np-badge np-badge-mint" style={{ fontSize: 11 }}>Thanh toán thật qua payOS</span>
            <span className="np-badge np-badge-shade" style={{ fontSize: 11 }}>Không tự động gia hạn trừ tiền</span>
            <span className="np-badge np-badge-shade" style={{ fontSize: 11 }}>Môi trường demo & MVP</span>
          </div>
        </div>
      </div>

      {/* Current Subscription Status */}
      {hasPremium ? (
        <Card className="pricing-current" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <span>Trạng thái tài khoản hiện tại</span>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Crown size={22} style={{ color: 'var(--sage-primary)' }} />
              NutriPlan Premium
            </strong>
            {entitlements?.activeSubscription?.expiresAt ? (
              <p style={{ margin: 0, marginTop: 6, fontSize: 13.5 }}>
                Hạn dùng đến ngày: <strong>{new Date(entitlements.activeSubscription.expiresAt).toLocaleDateString('vi-VN')}</strong> (Giao dịch an toàn qua payOS)
              </p>
            ) : (
              <p style={{ margin: 0, marginTop: 6, fontSize: 13.5 }}>Tài khoản Premium của bạn đang hoạt động đầy đủ quyền lợi.</p>
            )}
          </div>
          <Badge variant="mint">
            ĐANG HOẠT ĐỘNG
          </Badge>
        </Card>
      ) : (
        <Card className="pricing-current" style={{ flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <span>Trạng thái tài khoản hiện tại</span>
              <strong>Gói Miễn phí (Free Member)</strong>
              <p style={{ margin: 0, marginTop: 4 }}>Bạn đang trải nghiệm NutriPlan ở mức cơ bản. Xem các giới hạn sử dụng dưới đây:</p>
            </div>
            <Badge variant="shade">
              FREE MEMBER
            </Badge>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10, width: '100%', borderTop: '1px solid var(--hairline-light)', paddingTop: 14 }}>
            <div style={{ fontSize: 13, color: 'var(--shade-50)' }}>
              • 3 lượt tạo thực đơn 3 ngày / tháng
            </div>
            <div style={{ fontSize: 13, color: 'var(--shade-50)' }}>
              • Không tạo thực đơn 7 ngày liên tục
            </div>
            <div style={{ fontSize: 13, color: 'var(--shade-50)' }}>
              • Không tự động xuất danh sách đi chợ
            </div>
            <div style={{ fontSize: 13, color: 'var(--shade-50)' }}>
              • Hạn mức AI Coach giới hạn 3 câu/ngày
            </div>
          </div>
        </Card>
      )}

      {/* Pricing Cards Grid */}
      <div className="pricing-grid">
        {/* Free Plan Card */}
        <Card className="pricing-card">
          <div className="pricing-card__header">
            <span className="np-badge np-badge-shade" style={{ width: 'fit-content', fontSize: 11 }}>Free</span>
            <h2>0 VND <span style={{ fontSize: 14, fontWeight: 550, color: 'var(--shade-50)' }}>/ vĩnh viễn</span></h2>
            <p>Phù hợp cho cá nhân muốn trải nghiệm thử các tính năng cốt lõi của ứng dụng.</p>
          </div>
          <ul>
            <li><CheckCircle2 size={16} /> 3 lượt tạo thực đơn 3 ngày mỗi tháng</li>
            <li><CheckCircle2 size={16} /> Xem toàn bộ danh mục món ăn & công thức</li>
            <li><CheckCircle2 size={16} /> Hồ sơ sinh học sức khỏe cơ bản</li>
            <li><CheckCircle2 size={16} /> Trò chuyện AI Coach 3 câu/ngày</li>
          </ul>
          <Button
            variant="outline"
            disabled
            style={{ width: '100%', height: 42, borderRadius: 'var(--radius-pill)', fontWeight: 600 }}
          >
            {hasPremium ? 'Đã nâng cấp' : 'Gói hiện tại'}
          </Button>
        </Card>

        {/* Premium Plans Cards */}
        {premiumPlans.map((plan) => {
          const isMonthly = plan.code === 'premium_monthly';
          return (
            <Card key={plan.code} className={`pricing-card ${isMonthly ? 'is-recommended' : ''}`}>
              {isMonthly && (
                <div className="pricing-card__badge-top">Phổ biến nhất</div>
              )}
              {!isMonthly && (
                <div className="pricing-card__badge-top" style={{ background: 'var(--sage-primary)' }}>Tiết kiệm 32%</div>
              )}
              <div className="pricing-card__header">
                <span className="np-badge np-badge-mint" style={{ width: 'fit-content', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                  <Crown size={12} /> Premium
                </span>
                <h2>
                  {plan.price.toLocaleString('vi-VN')} {plan.currency}
                  <span style={{ fontSize: 14, fontWeight: 550, color: 'var(--shade-50)' }}> / {plan.durationDays >= 365 ? 'năm' : 'tháng'}</span>
                </h2>
                <p>{plan.durationDays >= 365 ? 'Gói năm tiết kiệm, lý tưởng cho kỷ luật dài hạn.' : 'Gói tháng linh hoạt, thích hợp cho người mới.'}</p>
              </div>
              <ul>
                {premiumFeatures.map((feature) => (
                  <li key={feature}><CheckCircle2 size={16} /> {feature}</li>
                ))}
              </ul>
              <Button
                variant="primary"
                disabled={hasPremium || payingPlanCode === plan.code}
                onClick={() => startPayment(plan.code)}
                style={{ width: '100%', height: 42, borderRadius: 'var(--radius-pill)', display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}
              >
                {payingPlanCode === plan.code ? (
                  <Loader2 size={16} className="spin" />
                ) : (
                  <Sparkles size={16} />
                )}
                {payingPlanCode === plan.code
                  ? 'Đang kết nối cổng payOS...'
                  : hasPremium
                  ? 'Đã có Premium'
                  : 'Nâng cấp bằng payOS'}
              </Button>
            </Card>
          );
        })}
      </div>

      {/* payOS Reassurance Panel */}
      <div className="pricing-reassurance">
        <ShieldAlert size={20} style={{ color: 'var(--sage-primary)' }} />
        <div>
          <strong style={{ fontSize: 14, display: 'block', color: 'var(--ink)', marginBottom: 2 }}>Thanh toán VietQR payOS an toàn & bảo mật</strong>
          <p className="micro" style={{ color: 'var(--shade-60)', margin: 0, lineHeight: '19px' }}>
            NutriPlan sử dụng cổng thanh toán payOS hỗ trợ VietQR và chuyển khoản nhanh 24/7 của tất cả các ngân hàng Việt Nam. Hóa đơn Premium sẽ được tự động kích hoạt trên tài khoản của bạn ngay sau khi giao dịch chuyển khoản thành công từ 10 - 30 giây.
          </p>
        </div>
      </div>

      {/* Feature comparison table */}
      <div className="pricing-comparison-wrap">
        <h2>So sánh quyền lợi chi tiết</h2>
        
        {/* Desktop Table (hidden on mobile via CSS) */}
        <table className="pricing-comparison-table">
          <thead>
            <tr>
              <th>Tính năng chính</th>
              <th style={{ textAlign: 'center' }}>Gói Free</th>
              <th style={{ textAlign: 'center' }}>Gói Premium</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Tạo thực đơn 3 ngày</td>
              <td style={{ textAlign: 'center' }}><Check size={16} style={{ color: 'var(--sage-primary)', margin: 'auto' }} /></td>
              <td style={{ textAlign: 'center' }}>Không giới hạn</td>
            </tr>
            <tr>
              <td>Tạo thực đơn 7 ngày</td>
              <td style={{ textAlign: 'center' }}><X size={16} style={{ color: '#ef4444', margin: 'auto' }} /></td>
              <td style={{ textAlign: 'center' }}>Không giới hạn</td>
            </tr>
            <tr>
              <td>Xuất danh sách đi chợ tuần</td>
              <td style={{ textAlign: 'center' }}><X size={16} style={{ color: '#ef4444', margin: 'auto' }} /></td>
              <td style={{ textAlign: 'center' }}><Check size={16} style={{ color: 'var(--sage-primary)', margin: 'auto' }} /> Có tự động</td>
            </tr>
            <tr>
              <td>Hạn mức trợ lý AI Coach</td>
              <td style={{ textAlign: 'center' }}>3 câu hỏi / ngày</td>
              <td style={{ textAlign: 'center' }}>30 câu hỏi / ngày</td>
            </tr>
            <tr>
              <td>Gợi ý món ăn từ nguyên liệu sẵn có</td>
              <td style={{ textAlign: 'center' }}>Có (Cơ bản)</td>
              <td style={{ textAlign: 'center' }}>Ưu tiên món phù hợp nhất</td>
            </tr>
            <tr>
              <td>Lịch sử kế hoạch ăn uống</td>
              <td style={{ textAlign: 'center' }}>Chỉ lưu kế hoạch gần nhất</td>
              <td style={{ textAlign: 'center' }}>Lưu trữ trọn vẹn</td>
            </tr>
          </tbody>
        </table>

        {/* Mobile Stacked View (hidden on desktop via CSS) */}
        <div className="pricing-comparison-mobile">
          <div className="pricing-comparison-mobile-card">
            <h3>Quyền lợi Gói Free</h3>
            <div className="pricing-comparison-mobile-row"><span>Tạo thực đơn 3 ngày</span><strong>3 lượt/tháng</strong></div>
            <div className="pricing-comparison-mobile-row"><span>Tạo thực đơn 7 ngày</span><strong>Không hỗ trợ</strong></div>
            <div className="pricing-comparison-mobile-row"><span>Danh sách đi chợ tuần</span><strong>Không hỗ trợ</strong></div>
            <div className="pricing-comparison-mobile-row"><span>AI Coach</span><strong>3 câu/ngày</strong></div>
            <div className="pricing-comparison-mobile-row"><span>Gợi ý món nấu nấy</span><strong>Cơ bản</strong></div>
            <div className="pricing-comparison-mobile-row"><span>Lịch sử ăn uống</span><strong>Kế hoạch gần nhất</strong></div>
          </div>
          
          <div className="pricing-comparison-mobile-card" style={{ borderColor: 'var(--sage-primary)' }}>
            <h3 style={{ color: 'var(--sage-dark)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Crown size={14} /> Quyền lợi Gói Premium
            </h3>
            <div className="pricing-comparison-mobile-row"><span>Tạo thực đơn 3 ngày</span><strong>Không giới hạn</strong></div>
            <div className="pricing-comparison-mobile-row"><span>Tạo thực đơn 7 ngày</span><strong>Không giới hạn</strong></div>
            <div className="pricing-comparison-mobile-row"><span>Danh sách đi chợ tuần</span><strong>Có tự động</strong></div>
            <div className="pricing-comparison-mobile-row"><span>AI Coach</span><strong>30 câu/ngày</strong></div>
            <div className="pricing-comparison-mobile-row"><span>Gợi ý món nấu nấy</span><strong>Ưu tiên tốt sức khỏe</strong></div>
            <div className="pricing-comparison-mobile-row"><span>Lịch sử ăn uống</span><strong>Lưu trữ trọn vẹn</strong></div>
          </div>
        </div>
      </div>

      {/* Value Proposition */}
      <div className="pricing-value-section">
        <div className="pricing-value-intro">
          <h2>Gói Premium phù hợp với ai?</h2>
          <p>
            NutriPlan Premium được thiết kế nhằm hỗ trợ những cá nhân thực sự muốn kỷ luật, nghiêm túc kiểm soát chỉ số sức khỏe của bản thân hoặc tối ưu hóa nhịp sinh hoạt ăn uống bận rộn hằng ngày.
          </p>
        </div>
        <div className="pricing-value-list">
          <div className="pricing-value-item">
            <strong>Kế hoạch bền bỉ cả tuần</strong>
            <p>Thích hợp nếu bạn muốn lên trước thực đơn và yên tâm đi chợ cho cả 7 ngày, không cần băn khoăn hàng ngày.</p>
          </div>
          <div className="pricing-value-item">
            <strong>Người bận rộn nấu nướng</strong>
            <p>AI tự động bóc tách khối lượng nguyên liệu mua sắm chuẩn chỉ giúp bạn đi siêu thị cực nhanh, tránh mua dư thừa lãng phí.</p>
          </div>
          <div className="pricing-value-item">
            <strong>Cần trợ lý AI Coach bám sát</strong>
            <p>Quota 30 câu hỏi đủ để bạn hỏi AI Coach mọi kiến thức đa lượng, kcal, hỏi đổi món ăn thay thế an toàn liên tục.</p>
          </div>
          <div className="pricing-value-item">
            <strong>Mục tiêu vóc dáng bền bỉ</strong>
            <p>Theo dõi chỉ số macros khoa học và kiểm soát năng lượng chặt chẽ để đạt mục tiêu vóc dáng nhanh chóng hơn.</p>
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="pricing-faq-section">
        <h2>Câu hỏi thường gặp</h2>
        <div className="pricing-faq-grid">
          <div className="pricing-faq-card">
            <h3>Thanh toán xong tài khoản Premium có tự kích hoạt ngay không?</h3>
            <p>Có, hệ thống liên kết API của payOS sẽ tự động nhận diện giao dịch chuyển khoản thành công và nâng cấp tài khoản của bạn ngay lập tức (thường trong vòng 10-30 giây).</p>
          </div>
          <div className="pricing-faq-card">
            <h3>Nếu tôi đang có thực đơn dài hơn ngày hết hạn thì sao?</h3>
            <p>Bạn vẫn sẽ xem được toàn bộ dữ liệu lịch sử và thực đơn đã tạo trong quá khứ. Tuy nhiên, việc tạo mới thực đơn 7 ngày hoặc xuất danh sách đi chợ mới sẽ bị giới hạn cho đến khi gia hạn gói.</p>
          </div>
          <div className="pricing-faq-card">
            <h3>Tài khoản Miễn phí có dùng được AI Coach không?</h3>
            <p>Có, tài khoản Free được cấp 3 câu hỏi trải nghiệm mỗi ngày. Lượt hỏi sẽ tự động reset về 3 sau 00:00 hằng ngày.</p>
          </div>
          <div className="pricing-faq-card">
            <h3>Tôi có thể hủy gia hạn gói Premium khi hết hạn không?</h3>
            <p>Có, NutriPlan hoàn toàn không tự động trừ tiền trong thẻ của bạn. Khi gói Premium hết hạn, tài khoản của bạn sẽ tự động quay về trạng thái Free trừ khi bạn chủ động gia hạn thủ công lần nữa.</p>
          </div>
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
