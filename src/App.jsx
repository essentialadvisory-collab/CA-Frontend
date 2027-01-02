import { lazy, Suspense } from 'react';
import { Routes, Route, Outlet, Navigate } from 'react-router-dom';
import Navbar from './Components/Navbar';
import ProtectedRoute from './Components/ProtectedRoute';
import AiChatbot from './Components/AiChatbot';
import SeoManager from './seo/SeoManager';
import Home from './Home';
import Login, { BusinessLoginScreen, ProfessionalLoginScreen } from './Login';
import LegalPage from './pages/legal/LegalPage';
import { GuidePage, GuidesIndexPage, ServicePage, ServicesIndexPage } from './pages/public/ContentPages';
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import { getDashboardPathForRole, useAuth } from './context/AuthContext';
import PostRequirementFlow from './pages/flows/PostRequirementFlow';
import JoinProfessionalFlow from './pages/flows/JoinProfessionalFlow';
import './styles/Portal.css';
import './App.css';

// Signed-in areas load on demand so public pages stay light and fast.
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AuthCallback = lazy(() => import('./pages/AuthCallback'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const SupportPage = lazy(() => import('./pages/support/SupportPage'));
const AssistantPage = lazy(() => import('./pages/assistant/AssistantPage'));
const AdminSupportPage = lazy(() => import('./pages/admin/AdminSupportPage'));
const AccountSettingsPage = lazy(() => import('./pages/AccountSettingsPage'));
const MembershipPage = lazy(() => import('./pages/MembershipPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const ProDashboardPage = lazy(() => import('./pages/professional/ProDashboardPage'));
const OpportunitiesPage = lazy(() => import('./pages/professional/OpportunitiesPage'));
const MyBidsPage = lazy(() => import('./pages/professional/MyBidsPage'));
const ActiveProjectsPage = lazy(() => import('./pages/professional/ActiveProjectsPage'));
const MessagesPage = lazy(() => import('./pages/professional/MessagesPage'));
const ServicesSkillsPage = lazy(() => import('./pages/professional/ServicesSkillsPage'));
const EarningsPage = lazy(() => import('./pages/professional/EarningsPage'));
const ReviewsPage = lazy(() => import('./pages/professional/ReviewsPage'));
const ReportsPage = lazy(() => import('./pages/professional/ReportsPage'));
const HelpPage = lazy(() => import('./pages/professional/HelpPage'));
const ServiceProviderInquiryPage = lazy(() => import('./pages/professional/ServiceProviderInquiryPage'));
const BusinessDashboardPage = lazy(() => import('./pages/business/BusinessDashboardPage'));
const BusinessLayout = lazy(() => import('./pages/business/BusinessLayout'));
const MyRequirementsPage = lazy(() => import('./pages/business/MyRequirementsPage'));
const ProposalsPage = lazy(() => import('./pages/business/ProposalsPage'));
const EngagementsPage = lazy(() => import('./pages/business/EngagementsPage'));
const BusinessProfilePage = lazy(() => import('./pages/business/BusinessProfilePage'));
const BusinessMessagesPage = lazy(() => import('./pages/business/BusinessMessagesPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminKycPage = lazy(() => import('./pages/admin/AdminKycPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const AdminRequirementsPage = lazy(() => import('./pages/admin/AdminRequirementsPage'));
const AdminProfileStrengthPage = lazy(() => import('./pages/admin/AdminProfileStrengthPage'));
const AdminAiAnalystPage = lazy(() => import('./pages/admin/AdminAiAnalystPage'));
const AdminFollowUpsPage = lazy(() => import('./pages/admin/AdminFollowUpsPage'));
const AdminRevenuePage = lazy(() => import('./pages/admin/AdminRevenuePage'));
const AdminPromoCodesPage = lazy(() => import('./pages/admin/AdminPromoCodesPage'));
const AdminBroadcastPage = lazy(() => import('./pages/admin/AdminBroadcastPage'));
const AdminDisputesPage = lazy(() => import('./pages/admin/AdminDisputesPage'));
const AdminTeamPage = lazy(() => import('./pages/admin/AdminTeamPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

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
      <Suspense fallback={<div className="route-loading" role="status" aria-label="Loading" />}>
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
          <Route path="/refund-policy" element={<LegalPage key="refund" docKey="refund-policy" />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage key="contact" variant="contact" />} />
          <Route path="/grievance-redressal" element={<ContactPage key="grievance" variant="grievance" />} />
          <Route path="/services" element={<ServicesIndexPage />} />
          <Route path="/services/:slug" element={<ServicePage />} />
          <Route path="/guides" element={<GuidesIndexPage />} />
          <Route path="/guides/:slug" element={<GuidePage />} />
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
        <Route path="/business/messages" element={businessRoute(<BusinessMessagesPage />)} />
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
          path="/admin/revenue"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminRevenuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/promo-codes"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminPromoCodesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/broadcast"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminBroadcastPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/disputes"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminDisputesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/team"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminTeamPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/follow-ups"
          element={
            <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
              <AdminFollowUpsPage />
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
      </Suspense>
      <AiChatbot />
    </>
  );
}

export default App;
