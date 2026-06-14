import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  CalendarDays, 
  ChefHat, 
  MessageSquare, 
  BookOpen, 
  ShieldAlert, 
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export const LandingPage: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate('/today', { replace: true });
    }
  }, [isAuthenticated, loading, navigate]);

  if (loading || isAuthenticated) {
    return null;
  }

  return (
    <div className="lp-container">
      {/* 1. Header Nav */}
      <header className="lp-header">
        <div className="lp-header__wrap">
          <div className="lp-header__brand">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ color: 'var(--sage-primary)' }}>
              <path d="M12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17.5 22 22 17.5 22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M12 22C12 22 15 15 12 12C9 9 12 2 12 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M12 12C12 12 18 10 20 12C22 14 20 17 18 17C16 17 12 12 12 12Z" fill="var(--aloe-10)" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span className="lp-header__logo-text">NutriPlan</span>
          </div>

          <nav className="lp-header__nav" aria-label="Điều hướng trang chủ">
            <a href="#tinh-nang">Tính năng</a>
            <a href="#cach-hoat-dong">Cách hoạt động</a>
            <a href="#goi-dich-vu">Gói dịch vụ</a>
          </nav>

          <div className="lp-header__actions">
            <Link to="/auth/login" className="lp-header__login-link">Đăng nhập</Link>
            <Link to="/auth/register">
              <Button size="sm" variant="primary" style={{ borderRadius: 'var(--radius-pill)', fontWeight: 600 }}>
                Bắt đầu miễn phí
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="lp-hero">
        <div className="lp-hero__wrap">
          <div className="lp-hero__content">
            <span className="lp-hero__eyebrow">Ăn uống dễ hơn mỗi ngày</span>
            <h1 className="lp-hero__title">
              Thực đơn cá nhân hóa cho mục tiêu và nhịp sống của bạn.
            </h1>
            <p className="lp-hero__subtitle">
              NutriPlan giúp bạn tạo thực đơn món Việt khoa học theo chỉ số cơ thể, đổi món linh hoạt theo sở thích, tận dụng nguyên liệu sẵn có trong tủ lạnh và trò chuyện cùng Trợ lý dinh dưỡng AI Coach.
            </p>
            
            <div className="lp-hero__ctas">
              <Link to="/auth/register">
                <Button size="lg" variant="primary" style={{ borderRadius: 'var(--radius-pill)', paddingInline: 28, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  Bắt đầu miễn phí <ArrowRight size={18} />
                </Button>
              </Link>
              <Link to="/auth/login">
                <Button size="lg" variant="outline" style={{ borderRadius: 'var(--radius-pill)', paddingInline: 24, fontWeight: 600 }}>
                  Đăng nhập
                </Button>
              </Link>
            </div>

            <div className="lp-hero__trust">
              <span>✓ Miễn phí để bắt đầu</span>
              <span>•</span>
              <span>✓ Không cần thẻ thanh toán</span>
              <span>•</span>
              <span>✓ Bảo mật dữ liệu</span>
            </div>
          </div>

          <div className="lp-hero__image-wrapper">
            <img 
              src="/images/landing/hero.png" 
              alt="Bữa ăn lành mạnh chuẩn Việt Nam cùng NutriPlan" 
              className="lp-hero__img"
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* 3. Problem Section */}
      <section className="lp-problems">
        <div className="lp-section-header">
          <span className="lp-section-eyebrow">Khó khăn thường gặp</span>
          <h2>Bữa ăn lành mạnh không nên là một bài toán khó</h2>
          <p>Có phải bạn cũng đang gặp những băn khoăn này mỗi ngày?</p>
        </div>

        <div className="lp-problems-grid">
          <Card className="lp-problem-card">
            <div className="lp-problem-card__badge">1</div>
            <h3>"Hôm nay ăn gì?"</h3>
            <p>Mất hàng giờ suy nghĩ mỗi ngày nhưng cuối cùng lại chọn đại một món ăn nhanh nhiều dầu mỡ vì quá mệt mỏi.</p>
          </Card>

          <Card className="lp-problem-card">
            <div className="lp-problem-card__badge">2</div>
            <h3>Khó tự tính toán khẩu phần</h3>
            <p>Muốn tăng cơ hoặc giảm cân lành mạnh nhưng không thể tự cân đo đong đếm calories, carb, protein và fat phù hợp.</p>
          </Card>

          <Card className="lp-problem-card">
            <div className="lp-problem-card__badge">3</div>
            <h3>Lãng phí thực phẩm trong tủ lạnh</h3>
            <p>Mua rau củ, thịt cá tích trữ đầy tủ nhưng cuối tuần lại phải vứt bỏ vì không biết kết hợp chúng nấu món gì ngon.</p>
          </Card>

          <Card className="lp-problem-card">
            <div className="lp-problem-card__badge">4</div>
            <h3>Thực đơn ăn kiêng quá lạ lẫm</h3>
            <p>Hầu hết công thức trên mạng sử dụng nguyên liệu Tây Âu đắt đỏ, khó ăn, không phù hợp khẩu vị cơm nhà Việt Nam.</p>
          </Card>
        </div>
      </section>

      {/* 4. Core Features Section */}
      <section id="tinh-nang" className="lp-features">
        <div className="lp-section-header">
          <span className="lp-section-eyebrow">Giải pháp NutriPlan</span>
          <h2>Tính năng thiết kế riêng cho người Việt</h2>
          <p>Mọi công cụ bạn cần để xây dựng lối sống ăn uống lành mạnh, kỷ luật và tiết kiệm thời gian.</p>
        </div>

        <div className="lp-features-grid">
          <div className="lp-feature-item">
            <div className="lp-feature-item__icon"><CalendarDays size={20} /></div>
            <h3>Thực đơn cá nhân hóa món Việt</h3>
            <p>Tự động thiết lập kế hoạch ăn uống 3 ngày hoặc 7 ngày khớp 100% với chỉ số cơ thể, TDEE, và mục tiêu vóc dáng của bạn.</p>
          </div>

          <div className="lp-feature-item">
            <div className="lp-feature-item__icon"><ChefHat size={20} /></div>
            <h3>"Có gì nấu nấy" thông minh</h3>
            <p>Tích vào danh sách nguyên liệu còn dư trong tủ lạnh của bạn, AI sẽ tự động lọc và gợi ý các món ăn Việt Nam thơm ngon tối ưu nhất.</p>
          </div>

          <div className="lp-feature-item">
            <div className="lp-feature-item__icon"><BookOpen size={20} /></div>
            <h3>Đổi món linh hoạt theo bữa</h3>
            <p>Không thích một món ăn? Chỉ cần 1 cú click để đổi sang các món lành mạnh tương đương cùng lượng dinh dưỡng và calories.</p>
          </div>

          <div className="lp-feature-item">
            <div className="lp-feature-item__icon"><MessageSquare size={20} /></div>
            <h3>Trợ lý dinh dưỡng AI Coach</h3>
            <p>Giải đáp nhanh calories nguyên liệu, phân tích biểu đồ macros hôm nay, đề xuất các món thay thế tốt sức khỏe 24/7.</p>
          </div>
        </div>
      </section>

      {/* 5. How It Works Section */}
      <section id="cach-hoat-dong" className="lp-steps">
        <div className="lp-section-header">
          <span className="lp-section-eyebrow">Vận hành đơn giản</span>
          <h2>Chỉ 4 bước để bắt đầu kỷ luật ăn uống</h2>
          <p>NutriPlan đơn giản hóa tối đa quy trình để bạn tập trung vào việc nấu và thưởng thức.</p>
        </div>

        <div className="lp-steps-grid">
          <div className="lp-step-card">
            <span className="lp-step-card__num">01</span>
            <h4>Tạo hồ sơ sinh học</h4>
            <p>Nhập tuổi, chiều cao, cân nặng, mục tiêu sức khỏe và các hạn chế dị ứng hay bệnh lý nền.</p>
          </div>

          <div className="lp-step-card">
            <span className="lp-step-card__num">02</span>
            <h4>Nhận thực đơn khuyến nghị</h4>
            <p>Hệ thống tự động thiết kế calories mục tiêu và phân bổ macros (Protein, Carb, Fat) chính xác.</p>
          </div>

          <div className="lp-step-card">
            <span className="lp-step-card__num">03</span>
            <h4>Điều chỉnh & Đổi món</h4>
            <p>Tự do đổi món, tích hợp nguyên liệu sẵn có trong tủ lạnh để thực đơn luôn hợp khẩu vị và tiện lợi nhất.</p>
          </div>

          <div className="lp-step-card">
            <span className="lp-step-card__num">04</span>
            <h4>Tự động xuất danh sách đi chợ</h4>
            <p>Premium tự tổng hợp toàn bộ khối lượng thực phẩm cần mua theo tuần, bóc tách gọn gàng theo quầy siêu thị.</p>
          </div>
        </div>
      </section>

      {/* 6. Product Preview Dashboard Mockup */}
      <section className="lp-preview">
        <div className="lp-section-header">
          <span className="lp-section-eyebrow">Trải nghiệm thực tế</span>
          <h2>Giao diện trực quan, dễ dàng theo dõi</h2>
          <p>Bảng điều khiển trực quan giúp bạn nắm giữ hoàn toàn chế độ dinh dưỡng cá nhân.</p>
        </div>

        {/* Live CSS Dashboard Mockup */}
        <div className="lp-mockup">
          <div className="lp-mockup__header">
            <div className="lp-mockup__dots">
              <span /><span /><span />
            </div>
            <div className="lp-mockup__address">app.nutriplan.vn/today</div>
          </div>

          <div className="lp-mockup__body">
            {/* Left Col - Meal planner list preview */}
            <div className="lp-mockup__meals">
              <div className="lp-mockup__meals-header">
                <div>
                  <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Thực đơn của bạn hôm nay</h4>
                  <span style={{ fontSize: 11, color: 'var(--shade-50)' }}>Ngày 1 trong Kế hoạch Dinh dưỡng</span>
                </div>
                <span className="np-badge np-badge-mint" style={{ fontSize: 10 }}>KỶ LUẬT</span>
              </div>

              <div className="lp-mockup__meal-row">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input type="checkbox" defaultChecked disabled style={{ accentColor: 'var(--sage-primary)' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: 13 }}>Bữa sáng: Phở gà ta truyền thống</strong>
                    <small style={{ color: 'var(--shade-50)', fontSize: 11 }}>1 tô vừa • 420 kcal</small>
                  </div>
                </div>
                <span className="np-badge np-badge-shade" style={{ fontSize: 9 }}>Món nước</span>
              </div>

              <div className="lp-mockup__meal-row">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input type="checkbox" defaultChecked disabled style={{ accentColor: 'var(--sage-primary)' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: 13 }}>Bữa trưa: Cơm sườn nướng mật ong + Canh bí đao</strong>
                    <small style={{ color: 'var(--shade-50)', fontSize: 11 }}>1 phần • 650 kcal • Giàu Protein</small>
                  </div>
                </div>
                <span className="np-badge np-badge-mint" style={{ fontSize: 9 }}>Ăn cơm</span>
              </div>

              <div className="lp-mockup__meal-row">
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input type="checkbox" disabled />
                  <div>
                    <strong style={{ display: 'block', fontSize: 13 }}>Bữa tối: Cá quả kho tộ + Rau muống luộc</strong>
                    <small style={{ color: 'var(--shade-50)', fontSize: 11 }}>1 phần • 480 kcal • Ít béo</small>
                  </div>
                </div>
                <span className="np-badge np-badge-mint" style={{ fontSize: 9 }}>Ít béo</span>
              </div>
            </div>

            {/* Right Col - Progress index indicator preview */}
            <div className="lp-mockup__metrics">
              <h4 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700 }}>Chỉ số dinh dưỡng Hôm nay</h4>
              
              <div className="lp-mockup__metric-card" style={{ background: '#fcfdfd', border: '1px solid var(--hairline-light)', padding: 12, borderRadius: 6, marginBottom: 12 }}>
                <span style={{ fontSize: 11, color: 'var(--shade-50)', textTransform: 'uppercase', display: 'block', fontWeight: 600 }}>Năng lượng mục tiêu</span>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, margin: '4px 0' }}>
                  <strong style={{ fontSize: 22, fontWeight: 800 }}>1.550</strong>
                  <small style={{ color: 'var(--shade-50)', fontSize: 11 }}>/ 1.750 kcal</small>
                </div>
                <div style={{ height: 6, background: 'var(--canvas-cream)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: '85%', height: '100%', background: 'var(--sage-primary)' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                <div style={{ textAlign: 'center', background: 'var(--canvas-cream)', padding: 8, borderRadius: 6 }}>
                  <span style={{ fontSize: 10, color: 'var(--shade-50)', display: 'block' }}>ĐẠM (P)</span>
                  <strong style={{ fontSize: 12.5 }}>98g / 110g</strong>
                </div>
                <div style={{ textAlign: 'center', background: 'var(--canvas-cream)', padding: 8, borderRadius: 6 }}>
                  <span style={{ fontSize: 10, color: 'var(--shade-50)', display: 'block' }}>CARB (C)</span>
                  <strong style={{ fontSize: 12.5 }}>165g / 185g</strong>
                </div>
                <div style={{ textAlign: 'center', background: 'var(--canvas-cream)', padding: 8, borderRadius: 6 }}>
                  <span style={{ fontSize: 10, color: 'var(--shade-50)', display: 'block' }}>BÉO (F)</span>
                  <strong style={{ fontSize: 12.5 }}>48g / 55g</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Pricing Preview Section */}
      <section id="goi-dich-vu" className="lp-pricing">
        <div className="lp-section-header">
          <span className="lp-section-eyebrow">Tối ưu chi phí</span>
          <h2>Chọn gói dịch vụ phù hợp với bạn</h2>
          <p>Trải nghiệm miễn phí các tính năng cốt lõi hoặc mở khóa sức mạnh tối đa cùng Premium.</p>
        </div>

        <div className="lp-pricing-grid">
          <Card className="lp-pricing-card">
            <span className="np-badge np-badge-shade" style={{ width: 'fit-content', fontSize: 11 }}>Gói miễn phí</span>
            <h3>0 VND / vĩnh viễn</h3>
            <p className="micro" style={{ color: 'var(--shade-50)', margin: '8px 0 16px' }}>Thích hợp cho cá nhân làm quen, bắt đầu trải nghiệm thử phương pháp.</p>
            <ul>
              <li><CheckCircle2 size={15} style={{ color: 'var(--sage-primary)' }} /> Lên thực đơn 3 ngày (3 lượt/tháng)</li>
              <li><CheckCircle2 size={15} style={{ color: 'var(--sage-primary)' }} /> Xem chi tiết công thức nấu món Việt</li>
              <li><CheckCircle2 size={15} style={{ color: 'var(--sage-primary)' }} /> Trợ lý AI Coach (3 câu hỏi/ngày)</li>
            </ul>
            <Link to="/auth/register" style={{ marginTop: 'auto' }}>
              <Button variant="outline" style={{ width: '100%', borderRadius: 'var(--radius-pill)', fontWeight: 600 }}>
                Đăng ký miễn phí
              </Button>
            </Link>
          </Card>

          <Card className="lp-pricing-card lp-pricing-card--premium">
            <div className="lp-pricing-card__badge-top">Đề xuất nhiều nhất</div>
            <span className="np-badge np-badge-mint" style={{ width: 'fit-content', fontSize: 11 }}>NutriPlan Premium</span>
            <h3>Chỉ từ 45.000 VND / tháng</h3>
            <p className="micro" style={{ color: 'var(--shade-55)', margin: '8px 0 16px' }}>Mở khóa toàn bộ giới hạn và tối ưu tuyệt đối cho người bận rộn.</p>
            <ul>
              <li><CheckCircle2 size={15} style={{ color: 'var(--sage-primary)' }} /> Lên thực đơn 7 ngày trọn vẹn (không giới hạn)</li>
              <li><CheckCircle2 size={15} style={{ color: 'var(--sage-primary)' }} /> Tự động xuất danh sách đi chợ tuần</li>
              <li><CheckCircle2 size={15} style={{ color: 'var(--sage-primary)' }} /> Hạn mức AI Coach cao vượt trội (30 câu/ngày)</li>
              <li><CheckCircle2 size={15} style={{ color: 'var(--sage-primary)' }} /> Gợi ý đổi món nâng cao & Phân tích TDEE sâu</li>
            </ul>
            <Link to="/pricing" style={{ marginTop: 'auto' }}>
              <Button variant="primary" style={{ width: '100%', borderRadius: 'var(--radius-pill)', fontWeight: 700 }}>
                Xem chi tiết các Gói Premium
              </Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* 8. Safety & Disclaimer Section */}
      <section className="lp-disclaimer">
        <div className="lp-disclaimer__wrap">
          <ShieldAlert size={20} style={{ color: '#b45309', flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Khuyến cáo Y tế & Miễn trừ trách nhiệm</strong>
            <p>
              Mọi phân tích chỉ số kcal, đề xuất đa lượng (macros) và gợi ý thực đơn của NutriPlan dựa theo các thuật toán khuyến nghị dinh dưỡng tổng quan, mang tính chất học tập và tham khảo hành vi tốt sức khỏe. Ứng dụng không thay thế cho các lời khuyên chẩn đoán y khoa, phác đồ điều trị y tế chuyên sâu từ bác sĩ chuyên môn, đặc biệt đối với người dùng có bệnh lý nền, trẻ em hoặc phụ nữ mang thai.
            </p>
          </div>
        </div>
      </section>

      {/* 9. Final CTA */}
      <section className="lp-final-cta">
        <div className="lp-final-cta__wrap">
          <h2>Sẵn sàng để bữa ăn hằng ngày bớt rối hơn?</h2>
          <p>
            Hãy để NutriPlan gánh vác bài toán đau đầu mang tên "Hôm nay ăn gì". Cá nhân hóa dinh dưỡng khoa học chưa bao giờ dễ dàng đến thế.
          </p>
          <div className="lp-final-cta__actions">
            <Link to="/auth/register">
              <Button size="lg" variant="primary" style={{ borderRadius: 'var(--radius-pill)', paddingInline: 32, fontWeight: 700 }}>
                Tạo tài khoản miễn phí
              </Button>
            </Link>
            <Link to="/auth/login" className="lp-final-cta__secondary">
              Tôi đã có tài khoản
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-footer">
        <div className="lp-footer__wrap">
          <span style={{ fontSize: 13.5, color: 'var(--shade-50)' }}>© 2026 NutriPlan. MVP Health Platform. Toàn bộ nội dung Việt hóa.</span>
          <div className="lp-footer__links">
            <a href="#tinh-nang">Tính năng</a>
            <a href="#cach-hoat-dong">Cách hoạt động</a>
            <a href="/pricing">Bảng giá</a>
            <a href="/privacy-policy">Quyền riêng tư</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
