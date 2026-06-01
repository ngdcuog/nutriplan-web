import React from 'react';
import { Navigate } from 'react-router-dom';
import { LoadingState } from '../components/ui/FeedbackStates';
import { useAuth } from './AuthContext';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) return <LoadingState message="Đang kiểm tra phiên đăng nhập..." />;
  if (!isAuthenticated) return <Navigate to="/auth/login" replace />;
  if (user && !user.onboardingCompleted) return <Navigate to="/onboarding" replace />;

  return <>{children}</>;
};

export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) return <LoadingState message="Đang kiểm tra quyền quản trị..." />;
  if (!isAuthenticated) return <Navigate to="/auth/login" replace />;
  if (user && !user.onboardingCompleted) return <Navigate to="/onboarding" replace />;
  if (!user?.roles?.includes('admin')) return <Navigate to="/today" replace />;

  return <>{children}</>;
};

export const GuestRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) return <LoadingState message="Đang kiểm tra phiên đăng nhập..." />;
  if (isAuthenticated && user?.onboardingCompleted) return <Navigate to="/today" replace />;
  if (isAuthenticated && !user?.onboardingCompleted) return <Navigate to="/onboarding" replace />;

  return <>{children}</>;
};

export const OnboardingRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) return <LoadingState message="Đang kiểm tra phiên đăng nhập..." />;
  if (!isAuthenticated) return <Navigate to="/auth/login" replace />;
  if (user?.onboardingCompleted) return <Navigate to="/today" replace />;

  return <>{children}</>;
};
