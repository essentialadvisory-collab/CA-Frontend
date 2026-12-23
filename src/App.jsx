import { Routes, Route, Outlet, Navigate } from 'react-router-dom';
import Navbar from './Components/Navbar';
import ProtectedRoute from './Components/ProtectedRoute';
import AiChatbot from './Components/AiChatbot';
import Home from './Home';
import Login, { BusinessLoginScreen, ProfessionalLoginScreen } from './Login';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AuthCallback from './pages/AuthCallback';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import MembershipPage from './pages/MembershipPage';
import NotificationsPage from './pages/NotificationsPage';
import MatchedLeadsPage from './pages/professional/MatchedLeadsPage';
import ServiceProviderInquiryPage from './pages/professional/ServiceProviderInquiryPage';
import BusinessDashboardPage from './pages/business/BusinessDashboardPage';
import PostRequirementPage from './pages/business/PostRequirementPage';
import PostRequirementFlow from './pages/flows/PostRequirementFlow';
import JoinProfessionalFlow from './pages/flows/JoinProfessionalFlow';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminKycPage from './pages/admin/AdminKycPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminRequirementsPage from './pages/admin/AdminRequirementsPage';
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

function App() {
  return (
    <>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/login/business" element={<BusinessLoginScreen />} />
          <Route path="/login/professional" element={<ProfessionalLoginScreen />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          {/* AI-guided public flows: describe first, sign up at the end */}
          <Route path="/post-requirement" element={<PostRequirementFlow />} />
          <Route path="/join-professional" element={<JoinProfessionalFlow />} />
        </Route>

        <Route path="/login/admin" element={<AdminLoginPage />} />

        {/* Shared Authenticated Account Routes (Dual-Role Users) */}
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
        <Route
          path="/professional/dashboard"
          element={
            <ProtectedRoute allowedRoles={['professional']} redirectTo="/login/professional">
              <MatchedLeadsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/professional/leads"
          element={
            <ProtectedRoute allowedRoles={['professional']} redirectTo="/login/professional">
              <MatchedLeadsPage />
            </ProtectedRoute>
          }
        />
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
        <Route
          path="/business/requirements/new"
          element={
            <ProtectedRoute allowedRoles={['business']} redirectTo="/login/business">
              <PostRequirementPage />
            </ProtectedRoute>
          }
        />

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
