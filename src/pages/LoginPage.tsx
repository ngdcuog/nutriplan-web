import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthLayout } from '../components/auth/AuthLayout';
import { AuthMessage } from '../components/auth/AuthMessage';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ApiClientError, apiClient, GOOGLE_CLIENT_ID } from '../api/client';
import { ShieldAlert } from 'lucide-react';

type GoogleCredentialResponse = {
  credential?: string;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              type?: 'standard' | 'icon';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              width?: number;
            }
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_IDENTITY_SCRIPT_ID = 'google-identity-services';

const getLoginErrorMessage = (error: unknown) => {
  if (error instanceof ApiClientError) {
    if (error.code === 'email_not_verified') {
      return 'Vui lòng xác minh email trước khi đăng nhập.';
    }

    if (error.code === 'invalid_credentials') {
      return 'Email hoặc mật khẩu không đúng. Vui lòng kiểm tra lại.';
    }

    if (error.code === 'account_locked') {
      return 'Tài khoản đang bị khóa tạm thời do đăng nhập sai nhiều lần. Vui lòng thử lại sau.';
    }
  }

  const message = error instanceof Error ? error.message : '';

  if (message.includes('Please verify your email')) {
    return 'Vui lòng xác minh email trước khi đăng nhập.';
  }

  if (message.includes('Email or password is incorrect')) {
    return 'Email hoặc mật khẩu không đúng. Vui lòng kiểm tra lại.';
  }

  if (message.includes('Failed to fetch')) {
    return 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng hoặc thử lại sau.';
  }

  return message || 'Không thể đăng nhập. Vui lòng kiểm tra lại thông tin.';
};

const loadGoogleIdentityScript = () =>
  new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }

    const existingScript = document.getElementById(GOOGLE_IDENTITY_SCRIPT_ID) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(), { once: true });
      existingScript.addEventListener('error', () => reject(new Error('Không thể tải Google Sign-In.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = GOOGLE_IDENTITY_SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Không thể tải Google Sign-In.'));
    document.head.appendChild(script);
  });

export const LoginPage: React.FC = () => {
  const { login, loginWithGoogle } = useAuth();
  const googleButtonRef = useRef<HTMLDivElement | null>(null);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // UI States
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  // Unverified Email Handler State
  const [isUnverified, setIsUnverified] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Vui lòng điền đầy đủ email và mật khẩu.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUnverified(false);

    try {
      await login(email.trim(), password);
      // Success will automatically update auth context and redirect via route guard
    } catch (err: any) {
      console.error('Login error:', err);
      const errMsg = getLoginErrorMessage(err);
      setErrorMsg(errMsg);

      // Check if error is due to unverified email
      const errLower = errMsg.toLowerCase();
      if (
        errLower.includes('chưa xác minh') || 
        errLower.includes('chưa xác thực') || 
        errLower.includes('chưa kích hoạt') ||
        errLower.includes('unverified') ||
        errLower.includes('not verified') ||
        errLower.includes('confirm')
      ) {
        setIsUnverified(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (credential?: string) => {
    if (!credential) {
      setErrorMsg('Google không trả về mã xác thực. Vui lòng thử lại.');
      return;
    }

    setGoogleLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUnverified(false);

    try {
      await loginWithGoogle(credential);
    } catch (err: any) {
      console.error('Google login error:', err);
      setErrorMsg(getLoginErrorMessage(err) || 'Đăng nhập Google thất bại. Vui lòng thử lại.');
    } finally {
      setGoogleLoading(false);
    }
  };

  useEffect(() => {
    const buttonElement = googleButtonRef.current;

    if (!buttonElement) {
      return;
    }

    if (!GOOGLE_CLIENT_ID) {
      setErrorMsg('Google Client ID chưa được cấu hình.');
      return;
    }

    let cancelled = false;

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id || !buttonElement) {
          return;
        }

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            void handleGoogleCredential(response.credential);
          },
        });

        buttonElement.innerHTML = '';
        window.google.accounts.id.renderButton(buttonElement, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          shape: 'pill',
          text: 'continue_with',
          width: Math.min(buttonElement.offsetWidth || 338, 380),
        });
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setErrorMsg(err.message);
        }
      });

    return () => {
      cancelled = true;
      buttonElement.innerHTML = '';
    };
  }, []);

  const handleResendVerification = async () => {
    setResendLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await apiClient.sendEmailVerification(email.trim());
      setSuccessMsg('Liên kết xác thực mới đã được gửi! Vui lòng kiểm tra hòm thư của bạn.');
      setIsUnverified(false);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể gửi lại email xác thực. Vui lòng thử lại sau.');
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Chào mừng quay lại"
      subtitle="Đăng nhập để xem gợi ý thực đơn hôm nay từ NutriPlan."
    >
      <form onSubmit={handleSubmit} className="auth-form" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {errorMsg && (
          <AuthMessage variant="error">
            <span style={{ fontWeight: 550 }}>Lỗi đăng nhập</span>
            <span>{errorMsg}</span>
          </AuthMessage>
        )}

        {successMsg && (
          <AuthMessage variant="success">
            <span style={{ fontWeight: 550 }}>Thành công</span>
            <span>{successMsg}</span>
          </AuthMessage>
        )}

        {isUnverified && (
          <div 
            style={{
              padding: '12px 16px',
              backgroundColor: '#fffbeb',
              color: '#92400e',
              border: '1px solid #fef3c7',
              borderRadius: '8px',
              fontSize: '13px',
              lineHeight: '1.5',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ display: 'block', marginBottom: '2px' }}>Tài khoản chưa được xác minh</strong>
                <span>Bạn cần xác thực email của mình để có thể tiếp tục sử dụng ứng dụng.</span>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={resendLoading}
              onClick={handleResendVerification}
              style={{ alignSelf: 'flex-start', color: '#b45309', borderColor: '#fde68a', background: '#fffbeb' }}
            >
              {resendLoading ? 'Đang gửi...' : 'Gửi lại email xác minh'}
            </Button>
          </div>
        )}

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

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label" style={{ margin: 0 }}>Mật khẩu</label>
            <Link 
              to="/auth/forgot-password" 
              style={{ fontSize: '13px', color: '#15803d', textDecoration: 'none', fontWeight: 550 }}
            >
              Quên mật khẩu?
            </Link>
          </div>
          <input
            type="password"
            required
            autoComplete="current-password"
            className="np-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nhập mật khẩu..."
            disabled={loading}
            style={{ width: '100%' }}
          />
        </div>

        <Button 
          type="submit" 
          variant="primary" 
          disabled={loading} 
          style={{ width: '100%', marginTop: '8px' }}
        >
          {loading ? 'Đang đăng nhập...' : 'Đăng nhập vào NutriPlan'}
        </Button>

        <div className="auth-divider">
          <span>hoặc đăng nhập bằng</span>
        </div>

        <div className="google-signin-button" ref={googleButtonRef} aria-busy={googleLoading || loading} />

        <p className="caption" style={{ textAlign: 'center', marginTop: '16px', color: 'var(--shade-50)' }}>
          Bạn là thành viên mới?{' '}
          <Link to="/auth/register" style={{ color: '#16a34a', textDecoration: 'none', fontWeight: 600 }}>
            Tạo tài khoản ngay
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};
