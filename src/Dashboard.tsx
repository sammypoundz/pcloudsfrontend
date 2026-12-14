import { Navigate } from "react-router-dom";
import { useAuth, type User } from "./shared";
import CustomerDashboard from "./pages/CustomerDashboard";
import DeveloperDashboard from "./pages/DeveloperDashboard";
import OnboardingPage from "./pages/OnboardingPage";

const requiresOnboarding = (user: User) =>
  user.onboardingComplete === false || !user.accountType;

const dashboardPath = (user: User) =>
  user.accountType === "developer" ? "/developer-dashboard" : "/dashboard";

export default function DashboardRouter() {
  const { user } = useAuth();

  if (!user) return null;
  if (requiresOnboarding(user)) {
    return <Navigate to="/onboarding" replace />;
  }
  if (user.accountType === "developer") {
    return <Navigate to="/developer-dashboard" replace />;
  }
  return <CustomerDashboard />;
}

export function OnboardingRoute() {
  const { user } = useAuth();

  if (!user) return null;
  if (!requiresOnboarding(user)) {
    return <Navigate to={dashboardPath(user)} replace />;
  }
  return <OnboardingPage />;
}

export function DeveloperDashboardRoute() {
  const { user } = useAuth();

  if (!user) return null;
  if (requiresOnboarding(user)) {
    return <Navigate to="/onboarding" replace />;
  }
  if (user.accountType !== "developer") {
    return <Navigate to="/dashboard" replace />;
  }
  return <DeveloperDashboard />;
}
