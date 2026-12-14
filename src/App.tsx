  // src/App.tsx
  // import React from 'react';
  import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
  import { ToastProvider, AuthProvider, Particles, Navbar, Footer, ScrollToTop, 
          HeroKlusters, ArchitectureKlusters, GlobalReachKlusters, KlustersModules,
          CodeScreenshotsKlusters, StartupBundleKlusters, CliPreviewKlusters,
          PartnersKlusters, TestimonialsKlusters, StatsKlusters, ProtectedRoute,
          GitHubCallback } from './shared';
  // import type { DisplayCurrency } from './shared'; // type-only import
  import DashboardRouter, { DeveloperDashboardRoute, OnboardingRoute } from './Dashboard';
  import SignInPage from './pages/SignInPage';
  import SignUpPage from './pages/SignUpPage';
  import ProfilePage from './pages/ProfilePage';
  import SettingsPage from './pages/SettingsPage';
  import Domains from './pages/Domains';
  import Hosting from './pages/Hosting';
  import ApiMarketplacePage from './pages/ApiMarketplace';
  import Library from './pages/Library';
  import PaymentPage from './pages/PaymentPage';
  import AfmjInvoicePage from './pages/AfmjInvoicePage';
  import KiirsInvoicePage from './pages/KiirsInvoicePage';

  function App() {
    const location = useLocation();
    const isDashboard = location.pathname.startsWith('/dashboard');
    const isFullscreenPage = isDashboard || location.pathname === '/onboarding' || location.pathname.startsWith('/developer-dashboard');
    const isAuthPage = location.pathname === '/signin' || location.pathname === '/signup';
    const search = new URLSearchParams(location.search);
    const isPayment = location.pathname === '/' && (search.has('kspvib') || search.has('afmj') || search.has('kiirs'));
    return (
      <ToastProvider>
        <AuthProvider>
          <div className="min-h-screen bg-black relative">
            <Particles />
            <div className="relative z-10">
              {!isFullscreenPage && !isPayment && !isAuthPage && <Navbar />}
              <Routes>
                <Route path="/" element={search.has('kspvib') ? <PaymentPage /> : search.has('afmj') ? <AfmjInvoicePage /> : search.has('kiirs') ? <KiirsInvoicePage /> : (
                  <>
                    <HeroKlusters />
                    <ArchitectureKlusters />
                    <GlobalReachKlusters />
                    <KlustersModules />
                    <CodeScreenshotsKlusters />
                    <StartupBundleKlusters />
                    <CliPreviewKlusters />
                    <PartnersKlusters />
                    <TestimonialsKlusters />
                    <StatsKlusters />
                  </>
                )} />
                <Route path="/signin" element={<SignInPage />} />
                <Route path="/signup" element={<SignUpPage />} />
                <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
                <Route path="/domains" element={<ProtectedRoute><Domains /></ProtectedRoute>} />
                <Route path="/hosting" element={<ProtectedRoute><Hosting /></ProtectedRoute>} />
                <Route path="/api-marketplace" element={<ProtectedRoute><ApiMarketplacePage /></ProtectedRoute>} />
                <Route path="/library" element={<ProtectedRoute><Library /></ProtectedRoute>} />
                <Route path="/pay" element={<PaymentPage />} />
                <Route path="/auth/callback" element={<GitHubCallback />} />
                <Route path="/onboarding" element={<ProtectedRoute><OnboardingRoute /></ProtectedRoute>} />
                <Route path="/developer-dashboard" element={<ProtectedRoute><DeveloperDashboardRoute /></ProtectedRoute>} />
                <Route path="/dashboard/*" element={<ProtectedRoute><DashboardRouter /></ProtectedRoute>} />
              </Routes>
              {!isFullscreenPage && !isPayment && !isAuthPage && <Footer />}
              <ScrollToTop />
            </div>
          </div>
        </AuthProvider>
      </ToastProvider>
    );
  }

  export default function WrappedApp() {
    return (
      <Router>
        <App />
      </Router>
    );
  }