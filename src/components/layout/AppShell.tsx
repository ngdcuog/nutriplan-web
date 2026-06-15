import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  ChefHat,
  Crown,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  ShoppingCart,
  User,
  X
} from 'lucide-react';
import { apiClient } from '../../api/client';
import { EntitlementsResponse, HealthStatus } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface AppShellProps {
  children: React.ReactNode;
}

const mainNavItems = [
  { to: '/today', label: 'Hôm nay', shortLabel: 'Hôm nay', icon: Home },
  { to: '/meal-plan', label: 'Thực đơn', shortLabel: 'Thực đơn', icon: CalendarDays },
  { to: '/pantry', label: 'Có gì nấu nấy', shortLabel: 'Nấu nấy', icon: ChefHat },
  { to: '/dishes', label: 'Món ăn', shortLabel: 'Món ăn', icon: BookOpen },
  { to: '/shopping', label: 'Đi chợ', shortLabel: 'Đi chợ', icon: ShoppingCart },
  { to: '/profile', label: 'Hồ sơ', shortLabel: 'Hồ sơ', icon: User }
];

const secondaryNavItems = [
  { to: '/ai-coach', label: 'AI Coach', icon: MessageSquare },
  { to: '/pricing', label: 'Premium', icon: Crown }
];

const adminNavItems = [
  { to: '/admin/data-quality', label: 'Admin dữ liệu', icon: ShieldCheck }
];

const BrandMark = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17.5 22 22 17.5 22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M12 22C12 22 15 15 12 12C9 9 12 2 12 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 12C12 12 18 10 20 12C22 14 20 17 18 17C16 17 12 12 12 12Z" fill="var(--aloe-10)" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [entitlements, setEntitlements] = useState<EntitlementsResponse | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const { user, logout } = useAuth();
  const isAdmin = user?.roles?.includes('admin') ?? false;

  const initials = useMemo(() => {
    const source = user?.fullName || user?.email || 'NP';
    return source.slice(0, 2).toUpperCase();
  }, [user]);

  useEffect(() => {
    const fetchHealth = async () => {
      try {
        setHealth(await apiClient.checkHealth());
      } catch {
        setHealth({
          status: 'error',
          database: 'disconnected',
          timestamp: new Date().toISOString()
        });
      }
    };

    const fetchEntitlements = async () => {
      try {
        setEntitlements(await apiClient.getMyEntitlements());
      } catch {
        setEntitlements(null);
      }
    };

    fetchHealth();
    fetchEntitlements();
    const interval = window.setInterval(fetchHealth, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const healthInfo = useMemo(() => {
    if (!health) {
      return { text: 'Đang kiểm tra API', healthy: false, mock: false };
    }

    const status = String(health.status || '').toLowerCase();
    const database = String(health.database || '').toLowerCase();
    const service = String(health.service || '').toLowerCase();
    const healthy = status === 'healthy' || status === 'ok' || status === 'connected';
    const mock = database.includes('mock') || service.includes('mock');

    if (healthy && mock) return { text: 'Mock API', healthy: true, mock: true };
    if (healthy) return { text: 'API đã kết nối', healthy: true, mock: false };
    return { text: 'Mất kết nối API', healthy: false, mock: false };
  }, [health]);

  const renderNavLink = (item: typeof mainNavItems[number] | typeof secondaryNavItems[number] | typeof adminNavItems[number], compact = false) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={() => setMobileMenuOpen(false)}
        className={({ isActive }) => `np-shell-nav__link ${isActive ? 'is-active' : ''} ${compact ? 'is-compact' : ''}`}
      >
        <Icon size={compact ? 18 : 19} />
        <span>{item.label}</span>
      </NavLink>
    );
  };

  const requestLogout = () => {
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = async () => {
    setLogoutConfirmOpen(false);
    setMobileMenuOpen(false);
    await logout();
  };

  return (
    <div className="np-shell">
      <header className="np-shell-mobile-header">
        <Link to="/today" className="np-shell-brand">
          <BrandMark />
          <span>NutriPlan</span>
        </Link>
        <button 
          type="button" 
          className="np-shell-mobile-toggle" 
          onClick={() => setMobileMenuOpen((value) => !value)} 
          aria-label="Mở menu"
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      <aside className="np-shell-sidebar">
        <div className="np-shell-sidebar-top">
          <Link to="/today" className="np-shell-brand np-shell-brand--desktop">
            <BrandMark />
            <span>NutriPlan</span>
          </Link>
        </div>

        <nav className="np-shell-nav" aria-label="Điều hướng chính">
          <div className="np-shell-nav__group">
            <span className="np-shell-nav__group-title">Chính</span>
            {mainNavItems.map((item) => renderNavLink(item))}
          </div>

          <div className="np-shell-nav__group">
            <span className="np-shell-nav__group-title">Hỗ trợ</span>
            {secondaryNavItems.map((item) => renderNavLink(item, true))}
          </div>

          {isAdmin && (
            <div className="np-shell-nav__group np-shell-nav__group--admin">
              <span className="np-shell-nav__group-title">Quản trị</span>
              {adminNavItems.map((item) => renderNavLink(item, true))}
            </div>
          )}
        </nav>

        <div className="np-shell-sidebar-footer">
          {/* Health indicator bar */}
          <div className="np-shell-status-bar">
            <span 
              className={`np-shell-health-dot ${healthInfo.healthy ? 'is-healthy' : 'is-error'} ${healthInfo.mock ? 'is-mock' : ''}`} 
              aria-hidden="true" 
            />
            <span className="np-shell-status-text">{healthInfo.text}</span>
          </div>

          {/* User profile card */}
          <div className="np-shell-user-card">
            <div className="np-shell-user-avatar">
              {initials}
              {entitlements?.hasPremium && (
                <span className="np-shell-user-avatar__premium-badge" title="Tài khoản Premium">
                  <Crown size={10} />
                </span>
              )}
            </div>
            
            <div className="np-shell-user-meta">
              <div className="np-shell-user-title-row">
                <strong className="np-shell-user-name">{user?.fullName || 'Thành viên'}</strong>
                {entitlements?.hasPremium ? (
                  <span className="np-shell-badge np-shell-badge--premium">PRO</span>
                ) : (
                  <span className="np-shell-badge np-shell-badge--free">Free</span>
                )}
              </div>
              <span className="np-shell-user-email">{user?.email}</span>
            </div>

            <button 
              type="button" 
              className="np-shell-logout-btn" 
              onClick={requestLogout} 
              title="Đăng xuất"
              aria-label="Đăng xuất"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="np-shell-drawer-backdrop" onClick={() => setMobileMenuOpen(false)}>
          <div className="np-shell-drawer" onClick={(event) => event.stopPropagation()}>
            <div className="np-shell-drawer-header">
              <div className="np-shell-brand">
                <BrandMark />
                <span>NutriPlan</span>
              </div>
              <button 
                type="button" 
                className="np-shell-mobile-toggle" 
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Đóng menu"
              >
                <X size={22} />
              </button>
            </div>

            <nav className="np-shell-nav" aria-label="Điều hướng mobile">
              <div className="np-shell-nav__group">
                <span className="np-shell-nav__group-title">Chính</span>
                {mainNavItems.map((item) => renderNavLink(item))}
              </div>

              <div className="np-shell-nav__group">
                <span className="np-shell-nav__group-title">Hỗ trợ</span>
                {secondaryNavItems.map((item) => renderNavLink(item, true))}
              </div>

              {isAdmin && (
                <div className="np-shell-nav__group np-shell-nav__group--admin">
                  <span className="np-shell-nav__group-title">Quản trị</span>
                  {adminNavItems.map((item) => renderNavLink(item, true))}
                </div>
              )}
            </nav>

            <div className="np-shell-sidebar-footer is-mobile">
              <div className="np-shell-status-bar">
                <span 
                  className={`np-shell-health-dot ${healthInfo.healthy ? 'is-healthy' : 'is-error'} ${healthInfo.mock ? 'is-mock' : ''}`} 
                  aria-hidden="true" 
                />
                <span className="np-shell-status-text">{healthInfo.text}</span>
              </div>

              <div className="np-shell-user-card is-mobile">
                <div className="np-shell-user-avatar">
                  {initials}
                  {entitlements?.hasPremium && (
                    <span className="np-shell-user-avatar__premium-badge" title="Tài khoản Premium">
                      <Crown size={10} />
                    </span>
                  )}
                </div>
                <div className="np-shell-user-meta">
                  <div className="np-shell-user-title-row">
                    <strong className="np-shell-user-name">{user?.fullName || 'Thành viên'}</strong>
                    {entitlements?.hasPremium ? (
                      <span className="np-shell-badge np-shell-badge--premium">PRO</span>
                    ) : (
                      <span className="np-shell-badge np-shell-badge--free">Free</span>
                    )}
                  </div>
                  <span className="np-shell-user-email">{user?.email}</span>
                </div>
                <button 
                  type="button" 
                  className="np-shell-logout-btn" 
                  onClick={requestLogout} 
                  title="Đăng xuất"
                >
                  <LogOut size={15} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="np-shell-main">
        <div className="np-shell-container">
          {children}
        </div>
      </main>

      <nav className="np-shell-bottom-nav" aria-label="Điều hướng nhanh">
        {mainNavItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `np-shell-bottom-nav__item ${isActive ? 'is-active' : ''}`}>
              <Icon size={19} />
              <span>{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Đăng xuất?"
        message="Bạn sẽ cần đăng nhập lại để tiếp tục sử dụng NutriPlan."
        confirmLabel="Đăng xuất"
        cancelLabel="Ở lại"
        onConfirm={confirmLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
};
