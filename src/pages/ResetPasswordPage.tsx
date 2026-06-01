import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthMessage } from '../components/auth/AuthMessage';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ShieldCheck, ArrowRight } from 'lucide-react';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const email = searchParams.get('email') || '';
  const token = searchParams.get('token') || '';

  // Form states
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // UI States
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [redirectCount, setRedirectCount] = useState(3);

  // Check valid query params
  useEffect(() => {
    if (!email || !token) {
      setErrorMsg('Liên kết khôi phục mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu liên kết mới.');
    }
  }, [email, token]);

  // Handle auto redirection countdown on success
  useEffect(() => {
    if (successMsg) {
      const timer = setInterval(() => {
        setRedirectCount((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            navigate('/auth/login', { replace: true });
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [successMsg, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !token) {
      setErrorMsg('Không tìm thấy thông tin xác thực email hoặc token.');
      return;
    }

    setErrorMsg(null);

    if (!newPassword || !confirmNewPassword) {
      setErrorMsg('Vui lòng nhập mật khẩu mới và xác nhận mật khẩu.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có độ dài tối thiểu 6 ký tự.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Mật khẩu mới và mật khẩu xác nhận không khớp.');
      return;
    }

    setLoading(true);

    try {
      await apiClient.resetPassword(email, token, newPassword);
      setSuccessMsg('Mật khẩu đã được đặt lại thành công! Đang chuyển hướng về trang Đăng nhập...');
    } catch (err: any) {
      console.error('Reset password error:', err);
      setErrorMsg(err?.message || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại liên kết khôi phục.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Thiết lập mật khẩu mới"
      subtitle="Nhập mật khẩu an toàn mới của bạn để khôi phục quyền truy cập vào NutriPlan."
      eyebrow="Khôi phục tài khoản"
    >
      <form onSubmit={handleSubmit} className="auth-form" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {errorMsg && (
          <AuthMessage variant="error">
            <span style={{ fontWeight: 550 }}>Lỗi xác thực</span>
            <span>{errorMsg}</span>
          </AuthMessage>
        )}

        {successMsg && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'center', padding: '10px 0' }}>
            <div 
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                backgroundColor: '#ecfdf5',
                color: '#10b981',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto',
                border: '1.5px solid #a7f3d0'
              }}
            >
              <ShieldCheck size={24} />
            </div>
            
            <AuthMessage variant="success">
              <span style={{ fontWeight: 550 }}>Thay đổi thành công!</span>
              <span>{successMsg}</span>
            </AuthMessage>

            <span className="caption" style={{ color: 'var(--shade-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
              Tự động chuyển hướng sau {redirectCount} giây <ArrowRight size={14} />
            </span>
          </div>
        )}

        {!successMsg && (
          <>
            <div style={{ display: 'flex', gap: '10px', padding: '10px 12px', backgroundColor: 'var(--canvas-cream)', borderRadius: '8px', fontSize: '13px', color: 'var(--shade-60)' }}>
              <span>Đang thiết lập lại mật khẩu cho tài khoản: <strong style={{ color: 'var(--ink)' }}>{email || 'Chưa rõ'}</strong></span>
            </div>

            <Input
              label="Mật khẩu mới"
              type="password"
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự..."
              disabled={loading || !email || !token}
            />

            <Input
              label="Xác nhận mật khẩu mới"
              type="password"
              required
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Xác nhận lại mật khẩu..."
              disabled={loading || !email || !token}
            />

            <Button 
              type="submit" 
              variant="primary" 
              disabled={loading || !email || !token} 
              style={{ width: '100%', marginTop: '8px' }}
            >
              {loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </Button>
          </>
        )}

        <p className="caption" style={{ textAlign: 'center', marginTop: '16px', color: 'var(--shade-50)' }}>
          <Link to="/auth/login" style={{ color: '#16a34a', textDecoration: 'none', fontWeight: 600 }}>
            Quay lại Đăng nhập
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};
