import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { DashboardPage } from '../pages/DashboardPage';
import { MealPlanPage } from '../pages/MealPlanPage';
import { ShoppingListPage } from '../pages/ShoppingListPage';
import { DishesPage } from '../pages/DishesPage';
import { HealthProfilePage } from '../pages/HealthProfilePage';
import { AiCoachPage } from '../pages/AiCoachPage';
import { PantryPage } from '../pages/PantryPage';
import { PricingPage } from '../pages/PricingPage';
import { PaymentResultPage } from '../pages/PaymentResultPage';
import { AdminDataQualityPage } from '../pages/AdminDataQualityPage';
import { AdminDishesPage } from '../pages/AdminDishesPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { VerifyEmailPage } from '../pages/VerifyEmailPage';
import { OnboardingPage } from '../pages/OnboardingPage';
import { LandingPage } from '../pages/LandingPage';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage';
import { AuthProvider } from '../auth/AuthContext';
import { AdminRoute, GuestRoute, OnboardingRoute, ProtectedRoute } from '../auth/RouteGuards';

// Import CSS globals
import '../styles/tokens.css';
import '../styles/globals.css';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/auth/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/auth/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
          <Route path="/auth/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
          <Route path="/auth/reset-password" element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />
          <Route path="/auth/verify-email" element={<GuestRoute><VerifyEmailPage /></GuestRoute>} />
          <Route path="/onboarding" element={<OnboardingRoute><OnboardingPage /></OnboardingRoute>} />
          <Route path="/*" element={
            <ProtectedRoute>
              <AppShell>
                <Routes>
                  <Route path="/today" element={<DashboardPage />} />
                  <Route path="/meal-plan" element={<MealPlanPage />} />
                  <Route path="/shopping" element={<ShoppingListPage />} />
                  <Route path="/dishes" element={<DishesPage />} />
                  <Route path="/pantry" element={<PantryPage />} />
                  <Route path="/profile" element={<HealthProfilePage />} />
                  <Route path="/ai-coach" element={<AiCoachPage />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/payment/result" element={<PaymentResultPage />} />
                  <Route path="/admin" element={<AdminRoute><AdminDataQualityPage /></AdminRoute>} />
                  <Route path="/admin/data-quality" element={<AdminRoute><AdminDataQualityPage /></AdminRoute>} />
                  <Route path="/admin/dishes" element={<AdminRoute><AdminDishesPage /></AdminRoute>} />
                </Routes>
              </AppShell>
            </ProtectedRoute>
          } />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};
