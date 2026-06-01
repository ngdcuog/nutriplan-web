import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthMessage } from '../components/auth/AuthMessage';
import { Button } from '../components/ui/Button';
import { ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const token = searchParams.get('token') || '';

  // UI States
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);

  // Prevent multiple calls in React StrictMode
  const verifyStarted = useRef(false);

  const performVerification = async () => {
    if (!email || !token) {
      setStatus('error');
      setErrorMsg('Thiếu thông tin email hoặc mã xác thực bảo mật.');
      return;
    }

    try {
      await apiClient.confirmEmail(email, token);
      setStatus('success');
    } catch (err: any) {
      console.error('Email verification error:', err);
      setStatus('error');
      setErrorMsg(err?.message || 'Xác thực tài khoản thất bại. Liên kết này có thể đã được sử dụng hoặc hết hạn.');
    }
  };

  useEffect(() => {
    if (!verifyStarted.current) {
      verifyStarted.current = true;
      performVerification();
    }
  }, [email, token]);

  const handleResendEmail = async () => {
    if (!email) return;
    setResendLoading(true);
    setErrorMsg(null);
    setResendSuccess(null);

    try {
      await apiClient.sendEmailVerification(email);
      setResendSuccess('Một liên kết xác minh mới đã được gửi thành công! Vui lòng kiểm tra lại hòm thư.');
    } catch (err: any) {
      console.error('Resend verification error:', err);
      setErrorMsg(err?.message || 'Không thể gửi lại email xác minh lúc này. Vui lòng thử lại sau.');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Xác thực tài khoản"
      subtitle="NutriPlan đang tiến hành kiểm tra thông tin để kích hoạt tài khoản của bạn."
      eyebrow="Xác minh Email"
    >
      <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: '20px', textAlign: 'center' }}>
        
        {/* 1. Loading State */}
        {status === 'loading' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '20px 0' }}>
            <Loader2 
              size={36} 
              className="animate-spin" 
              style={{ color: '#16a34a', animation: 'spin 1.5s linear infinite' }} 
            />
            <p className="caption" style={{ color: 'var(--shade-60)', fontSize: '14.5px' }}>
              Đang xác minh email bảo mật của bạn. Vui lòng chờ trong giây lát...
            </p>
          </div>
        )}

        {/* 2. Success State */}
        {status === 'success' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div 
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: '#ecfdf5',
                color: '#10b981',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto',
                border: '1.5px solid #a7f3d0'
              }}
            >
              <ShieldCheck size={32} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <p className="body-strong" style={{ fontSize: '16px', color: 'var(--ink)' }}>
                Xác thực email thành công!
              </p>
              <p className="caption" style={{ color: 'var(--shade-60)', lineHeight: '1.5' }}>
                Chào mừng bạn đến với <strong style={{ color: 'var(--ink)' }}>NutriPlan</strong>! 
                Tài khoản của bạn đã được kích hoạt thành công. Hãy đăng nhập để thiết lập mục tiêu và nhận gợi ý ăn uống ngay hôm nay.
              </p>
            </div>

            <Link to="/auth/login" style={{ textDecoration: 'none', width: '100%' }}>
              <Button variant="primary" style={{ width: '100%' }}>
                Đăng nhập ngay
              </Button>
            </Link>
          </div>
        )}

        {/* 3. Error State */}
        {status === 'error' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div 
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: '#fef2f2',
                color: '#ef4444',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto',
                border: '1.5px solid #fca5a5'
              }}
            >
              <ShieldAlert size={32} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <p className="body-strong" style={{ fontSize: '15.5px', color: '#991b1b' }}>
                Xác thực tài khoản thất bại
              </p>
              <p className="caption" style={{ color: 'var(--shade-60)', lineHeight: '1.5' }}>
                {errorMsg || 'Mã xác thực bảo mật không hợp lệ hoặc liên kết đã hết hiệu lực.'}
              </p>
            </div>

            {resendSuccess && (
              <AuthMessage variant="success">
                <span>{resendSuccess}</span>
              </AuthMessage>
            )}

            {email && !resendSuccess && (
              <div 
                style={{ 
                  padding: '12px', 
                  backgroundColor: 'var(--canvas-cream)', 
                  borderRadius: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  textAlign: 'left'
                }}
              >
                <span className="caption" style={{ color: 'var(--shade-60)', fontSize: '12px', lineHeight: '1.4' }}>
                  Nếu liên kết xác minh đã hết hạn, bạn có thể yêu cầu gửi một liên kết mới tới hòm thư <strong>{email}</strong> bằng nút dưới đây.
                </span>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  disabled={resendLoading}
                  onClick={handleResendEmail}
                  style={{ alignSelf: 'flex-start', fontSize: '12px', height: '30px' }}
                >
                  {resendLoading ? 'Đang gửi...' : 'Gửi lại email kích hoạt'}
                </Button>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <Link to="/auth/login" style={{ textDecoration: 'none', flex: 1 }}>
                <Button variant="subtle" style={{ width: '100%' }}>
                  Quay lại Đăng nhập
                </Button>
              </Link>
            </div>
          </div>
        )}

      </div>
    </AuthLayout>
  );
};
