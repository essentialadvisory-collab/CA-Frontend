import { Routes, Route, Outlet, Navigate } from 'react-router-dom';
import Navbar from './Components/Navbar';
import ProtectedRoute from './Components/ProtectedRoute';
import AiChatbot from './Components/AiChatbot';
import SeoManager from './seo/SeoManager';
import Home from './Home';
import Login, { BusinessLoginScreen, ProfessionalLoginScreen } from './Login';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AuthCallback from './pages/AuthCallback';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import LegalPage from './pages/legal/LegalPage';
import SupportPage from './pages/support/SupportPage';
import AssistantPage from './pages/assistant/AssistantPage';
import AdminSupportPage from './pages/admin/AdminSupportPage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import MembershipPage from './pages/MembershipPage';
import NotificationsPage from './pages/NotificationsPage';
import ProDashboardPage from './pages/professional/ProDashboardPage';
import OpportunitiesPage from './pages/professional/OpportunitiesPage';
import MyBidsPage from './pages/professional/MyBidsPage';
import ActiveProjectsPage from './pages/professional/ActiveProjectsPage';
import MessagesPage from './pages/professional/MessagesPage';
import ServicesSkillsPage from './pages/professional/ServicesSkillsPage';
import EarningsPage from './pages/professional/EarningsPage';
import ReviewsPage from './pages/professional/ReviewsPage';
import ReportsPage from './pages/professional/ReportsPage';
import HelpPage from './pages/professional/HelpPage';
import ServiceProviderInquiryPage from './pages/professional/ServiceProviderInquiryPage';
import BusinessDashboardPage from './pages/business/BusinessDashboardPage';
import BusinessLayout from './pages/business/BusinessLayout';
import MyRequirementsPage from './pages/business/MyRequirementsPage';
import ProposalsPage from './pages/business/ProposalsPage';
import EngagementsPage from './pages/business/EngagementsPage';
import BusinessProfilePage from './pages/business/BusinessProfilePage';
import { getDashboardPathForRole, useAuth } from './context/AuthContext';
import PostRequirementFlow from './pages/flows/PostRequirementFlow';
import JoinProfessionalFlow from './pages/flows/JoinProfessionalFlow';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminKycPage from './pages/admin/AdminKycPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminRequirementsPage from './pages/admin/AdminRequirementsPage';
import AdminProfileStrengthPage from './pages/admin/AdminProfileStrengthPage';
import AdminAiAnalystPage from './pages/admin/AdminAiAnalystPage';
import './styles/Portal.css';
import './App.css';

function MainLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}

// Signed-in users go straight to their dashboard instead of the public home page
// (the session is read from storage synchronously, so there's no flash of the home page).
function HomeRoute() {
  const { user, isAuthenticated } = useAuth();
  if (isAuthenticated && user?.role) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }
  return <Home />;
}

// Logged-in businesses post from inside their workspace; visitors see the public site header.
function PostRequirementRoute() {
  const { user, isAuthenticated } = useAuth();
  if (isAuthenticated && user?.role === 'business') {
    return (
      <BusinessLayout>
        <PostRequirementFlow />
      </BusinessLayout>
    );
  }
  return (
    <>
      <Navbar />
      <PostRequirementFlow />
    </>
  );
}

function businessRoute(element) {
  return (
    <ProtectedRoute allowedRoles={['business']} redirectTo="/login/business">
      {element}
    </ProtectedRoute>
  );
}

function professionalRoute(element) {
  return (
    <ProtectedRoute allowedRoles={['professional']} redirectTo="/login/professional">
      {element}
    </ProtectedRoute>
  );
}

function App() {
  return (
    <>
      <SeoManager />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/login" element={<Login />} />
          <Route path="/login/business" element={<BusinessLoginScreen />} />
          <Route path="/login/professional" element={<ProfessionalLoginScreen />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/terms-and-conditions" element={<LegalPage key="terms" docKey="terms-and-conditions" />} />
          <Route path="/privacy-policy" element={<LegalPage key="privacy" docKey="privacy-policy" />} />
          <Route path="/user-agreement" element={<LegalPage key="agreement" docKey="user-agreement" />} />
          {/* AI-guided public flows: describe first, sign up at the end */}
          <Route path="/join-professional" element={<JoinProfessionalFlow />} />
        </Route>

        <Route path="/login/admin" element={<AdminLoginPage />} />
        <Route path="/post-requirement" element={<PostRequirementRoute />} />

        {/* Shared Authenticated Account Routes (Dual-Role Users) */}
        <Route
          path="/support"
          element={
            <ProtectedRoute allowedRoles={['business', 'professional']} redirectTo="/login">
              <SupportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/assistant"
          element={
            <ProtectedRoute allowedRoles={['business', 'professional']} redirectTo="/login">
              <AssistantPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute allowedRoles={['business', 'professional']} redirectTo="/login">
              <AccountSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/membership"
          element={
            <ProtectedRoute allowedRoles={['business', 'professional']} redirectTo="/login">
              <MembershipPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute allowedRoles={['business', 'professional']} redirectTo="/login">
              <NotificationsPage />
            </ProtectedRoute>
          }
        />

        {/* Professional Portal */}
        <Route path="/professional" element={<Navigate to="/professional/dashboard" replace />} />
        <Route path="/professional/dashboard" element={professionalRoute(<ProDashboardPage />)} />
        <Route path="/professional/opportunities" element={professionalRoute(<OpportunitiesPage key="opportunities" />)} />
        <Route path="/professional/saved" element={professionalRoute(<OpportunitiesPage key="saved" saved />)} />
        <Route path="/professional/bids" element={professionalRoute(<MyBidsPage />)} />
        <Route path="/professional/projects" element={professionalRoute(<ActiveProjectsPage />)} />
        <Route path="/professional/messages" element={professionalRoute(<MessagesPage />)} />
        <Route path="/professional/services" element={professionalRoute(<ServicesSkillsPage />)} />
        <Route path="/professional/earnings" element={professionalRoute(<EarningsPage />)} />
        <Route path="/professional/reviews" element={professionalRoute(<ReviewsPage />)} />
        <Route path="/professional/reports" element={professionalRoute(<ReportsPage />)} />
        <Route path="/professional/help" element={professionalRoute(<HelpPage />)} />
        {/* Old matched-leads URL (kept for saved notification links) */}
        <Route path="/professional/leads" element={<Navigate to="/professional/opportunities" replace />} />
        <Route
          path="/professional/profile"
          element={
            <ProtectedRoute allowedRoles={['professional']} redirectTo="/login/professional">
              <ServiceProviderInquiryPage />
            </ProtectedRoute>
          }
        />
        <Route path="/service-provider" element={<Navigate to="/professional/dashboard" replace />} />

        {/* Business Portal */}
        <Route path="/business" element={<Navigate to="/business/dashboard" replace />} />
        <Route
          path="/business/dashboard"
          element={
            <ProtectedRoute allowedRoles={['business']} redirectTo="/login/business">
              <BusinessDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/business/requirements" element={businessRoute(<MyRequirementsPage />)} />
        <Route path="/business/proposals" element={businessRoute(<ProposalsPage />)} />
        <Route path="/business/engagements" element={businessRoute(<EngagementsPage />)} />
        <Route path="/business/profile" element={businessRoute(<BusinessProfilePage />)} />
        {/* Old posting form: now handled by the AI flow (kept for saved notification links) */}
        <Route path="/business/requirements/new" element={<Navigate to="/post-requirement" replace />} />

        {/* Admin Control Panel */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/kyc"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminKycPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/categories"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminCategoriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/requirements"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminRequirementsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/profile-strength"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminProfileStrengthPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/support"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminSupportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/ai-analyst"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminAiAnalystPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <AiChatbot />
    </>
  );
}

export default App;
