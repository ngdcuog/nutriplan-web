import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthMessage } from '../components/auth/AuthMessage';
import { AuthMailIcon } from '../components/auth/AuthLayout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();

  // Form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validations
    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setErrorMsg('Vui lòng điền đầy đủ tất cả các trường.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Mật khẩu phải có độ dài tối thiểu 6 ký tự.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Mật khẩu và xác nhận mật khẩu không khớp.');
      return;
    }

    setLoading(true);

    try {
      await register(email.trim(), password, fullName.trim());
      setIsSuccess(true);
    } catch (err: any) {
      console.error('Registration error:', err);
      setErrorMsg(err?.message || 'Đăng ký thất bại. Email có thể đã tồn tại trên hệ thống.');
    } finally {
      setLoading(false);
    }
  };

  // 1. Success state: Show check email instructions
  if (isSuccess) {
    return (
      <AuthLayout
        title="Kiểm tra hòm thư của bạn"
        subtitle="Một liên kết xác minh đã được gửi để kích hoạt tài khoản NutriPlan."
        eyebrow="Xác thực tài khoản"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'center', padding: '10px 0' }}>
          <AuthMailIcon />
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p className="body-strong" style={{ fontSize: '15px', color: 'var(--ink)' }}>
              Đăng ký tài khoản thành công!
            </p>
            <p className="caption" style={{ color: 'var(--shade-60)', lineHeight: '1.6' }}>
              Chúng tôi đã gửi email xác minh đến địa chỉ <strong style={{ color: 'var(--ink)' }}>{email}</strong>. 
              Vui lòng kiểm tra hộp thư đến (hoặc hòm thư rác/spam) và nhấp vào liên kết xác nhận để kích hoạt tài khoản.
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
            Sau khi xác minh email thành công, bạn sẽ có thể đăng nhập vào ứng dụng và bắt đầu hành trình dinh dưỡng của mình.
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

  // 2. Default state: Show registration form
  return (
    <AuthLayout
      title="Bắt đầu với NutriPlan"
      subtitle="Tạo tài khoản miễn phí để nhận gợi ý món Việt dinh dưỡng theo thể chất."
    >
      <form onSubmit={handleSubmit} className="auth-form" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {errorMsg && (
          <AuthMessage variant="error">
            <span style={{ fontWeight: 550 }}>Lỗi tạo tài khoản</span>
            <span>{errorMsg}</span>
          </AuthMessage>
        )}

        <Input
          label="Họ và tên"
          type="text"
          required
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Nhập đầy đủ họ tên..."
          disabled={loading}
        />

        <Input
          label="Địa chỉ email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          disabled={loading}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }} className="auth-pwd-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label className="form-label">Mật khẩu</label>
            <input
              type="password"
              required
              autoComplete="new-password"
              className="np-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              disabled={loading}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label className="form-label">Nhập lại mật khẩu</label>
            <input
              type="password"
              required
              autoComplete="new-password"
              className="np-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Xác nhận mật khẩu"
              disabled={loading}
            />
          </div>
        </div>

        <Button 
          type="submit" 
          variant="primary" 
          disabled={loading} 
          style={{ width: '100%', marginTop: '12px' }}
        >
          {loading ? 'Đang khởi tạo tài khoản...' : 'Đăng ký tài khoản'}
        </Button>

        <p className="caption" style={{ textAlign: 'center', marginTop: '16px', color: 'var(--shade-50)' }}>
          Bạn đã có tài khoản?{' '}
          <Link to="/auth/login" style={{ color: '#16a34a', textDecoration: 'none', fontWeight: 600 }}>
            Đăng nhập ngay
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};
