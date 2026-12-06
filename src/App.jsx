import { Routes, Route, Outlet, Navigate } from 'react-router-dom';
import Navbar from './Components/Navbar';
import ProtectedRoute from './Components/ProtectedRoute';
import Home from './Home';
import Login, {
  BusinessLoginScreen,
  ProfessionalLoginScreen,
  AdminLoginScreen,
} from './Login';
import Dashboard from './ServiceProvider/Dashboard';
import BusinessDashboard from './Business/BusinessDashboard';
import AdminDashboard from './Admin/AdminDashboard';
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
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/login/business" element={<BusinessLoginScreen />} />
        <Route path="/login/professional" element={<ProfessionalLoginScreen />} />
        <Route path="/login/admin" element={<AdminLoginScreen />} />
      </Route>

      <Route
        path="/service-provider"
        element={
          <ProtectedRoute allowedRoles={['professional']} redirectTo="/login/professional">
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/business"
        element={
          <ProtectedRoute allowedRoles={['business']} redirectTo="/login/business">
            <BusinessDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']} redirectTo="/login/admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
