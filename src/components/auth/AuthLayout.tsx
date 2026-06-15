import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChefHat, Mail, ShieldCheck, Sparkles, Utensils } from 'lucide-react';
import { Card } from '../ui/Card';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  eyebrow?: string;
  children: React.ReactNode;
}

const BrandMark = () => (
  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17.5 22 22 17.5 22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M12 22C12 22 15 15 12 12C9 9 12 2 12 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 12C12 12 18 10 20 12C22 14 20 17 18 17C16 17 12 12 12 12Z" fill="var(--aloe-10)" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const benefits = [
  { icon: Sparkles, label: 'Cá nhân hóa theo mục tiêu sức khỏe' },
  { icon: Utensils, label: 'Gợi ý món Việt dễ nấu mỗi ngày' },
  { icon: ShieldCheck, label: 'Bảo vệ tài khoản bằng xác minh email' }
];

export const AuthLayout: React.FC<AuthLayoutProps> = ({ title, subtitle, eyebrow = 'NutriPlan', children }) => {
  return (
    <main className="auth-page auth-page--split">
      <section className="auth-brand-panel" aria-label="Giới thiệu NutriPlan">
        <div className="auth-brand-panel__top">
          <Link to="/" className="auth-brand-logo" aria-label="Về trang chủ NutriPlan">
            <BrandMark />
            <span>NutriPlan</span>
          </Link>
          <span className="auth-brand-pill">Meal plan cá nhân</span>
        </div>

        <div className="auth-brand-copy">
          <p className="eyebrow-cap">Ăn uống dễ hơn</p>
          <h2>Thực đơn phù hợp mục tiêu, thói quen và nhịp sống của bạn.</h2>
          <p>
            NutriPlan giúp bạn bắt đầu nhanh với thực đơn 3 ngày, món Việt quen thuộc, AI Coach và Premium khi cần nhiều quyền hơn.
          </p>
        </div>

        <div className="auth-benefit-list">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <div key={benefit.label} className="auth-benefit-item">
                <Icon size={18} />
                <span>{benefit.label}</span>
              </div>
            );
          })}
        </div>

        <div className="auth-preview-card" aria-hidden="true">
          <div className="auth-preview-card__header">
            <span>Thực đơn hôm nay</span>
            <strong>2.070 kcal</strong>
          </div>
          <div className="auth-preview-meal">
            <ChefHat size={18} />
            <div>
              <strong>Bữa trưa cân bằng</strong>
              <span>Cơm + món chính + rau/canh</span>
            </div>
          </div>
          <div className="auth-preview-row">
            <span>Protein</span>
            <strong>136g</strong>
          </div>
          <div className="auth-preview-row">
            <span>Trạng thái</span>
            <strong><CheckCircle2 size={14} /> Sẵn sàng</strong>
          </div>
        </div>
      </section>

      <Card className="auth-card auth-card--elevated">
        <div className="auth-card__heading">
          <p className="eyebrow-cap">{eyebrow}</p>
          <h1 className="heading-lg">{title}</h1>
          <p className="caption">{subtitle}</p>
        </div>
        {children}
      </Card>
    </main>
  );
};

export const AuthMailIcon: React.FC = () => (
  <div className="auth-state-icon" aria-hidden="true">
    <Mail size={28} />
  </div>
);
