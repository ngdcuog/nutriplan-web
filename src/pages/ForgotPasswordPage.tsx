import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthMessage } from '../components/auth/AuthMessage';
import { AuthMailIcon } from '../components/auth/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Vui lòng nhập địa chỉ email của bạn.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      await apiClient.forgotPassword(email.trim());
      setIsSuccess(true);
    } catch (err: any) {
      console.error('Forgot password error:', err);
      setErrorMsg(err?.message || 'Không thể gửi email khôi phục mật khẩu. Vui lòng kiểm tra lại địa chỉ email.');
    } finally {
      setLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <AuthLayout
        title="Đã gửi email khôi phục"
        subtitle="Vui lòng kiểm tra hộp thư của bạn để lấy lại mật khẩu."
        eyebrow="Khôi phục mật khẩu"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'center', padding: '10px 0' }}>
          <AuthMailIcon />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p className="body-strong" style={{ fontSize: '15px', color: 'var(--ink)' }}>
              Đã gửi liên kết khôi phục thành công!
            </p>
            <p className="caption" style={{ color: 'var(--shade-60)', lineHeight: '1.6' }}>
              Chúng tôi đã gửi một liên kết đổi mật khẩu tới địa chỉ email <strong style={{ color: 'var(--ink)' }}>{email}</strong>. 
              Liên kết này sẽ có hiệu lực trong vòng 24 giờ.
            </p>
          </div>

          <div 
            style={{ 
              padding: '12px', 
              backgroundColor: 'var(--canvas-cream)', 
              borderRadius: '8px', 
              fontSize: '12.5px', 
              color: 'var(--shade-50)',
              lineHeight: '1.5'
            }}
          >
            Nếu không nhận được email khôi phục, vui lòng kiểm tra hộp thư rác (spam) hoặc thử gửi lại yêu cầu.
          </div>

          <Link to="/auth/login" style={{ width: '100%', textDecoration: 'none' }}>
            <Button variant="primary" style={{ width: '100%' }}>
              Quay lại trang Đăng nhập
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Khôi phục mật khẩu"
      subtitle="Nhập email tài khoản của bạn để nhận liên kết thay đổi mật khẩu mới."
    >
      <form onSubmit={handleSubmit} className="auth-form" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {errorMsg && (
          <AuthMessage variant="error">
            <span style={{ fontWeight: 550 }}>Lỗi gửi yêu cầu</span>
            <span>{errorMsg}</span>
          </AuthMessage>
        )}

        <Input
          label="Địa chỉ email tài khoản"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          disabled={loading}
        />

        <Button 
          type="submit" 
          variant="primary" 
          disabled={loading} 
          style={{ width: '100%', marginTop: '8px' }}
        >
          {loading ? 'Đang gửi yêu cầu...' : 'Gửi liên kết khôi phục'}
        </Button>

        <p className="caption" style={{ textAlign: 'center', marginTop: '16px', color: 'var(--shade-50)' }}>
          Nhớ ra mật khẩu cũ?{' '}
          <Link to="/auth/login" style={{ color: '#16a34a', textDecoration: 'none', fontWeight: 600 }}>
            Quay lại Đăng nhập
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};
