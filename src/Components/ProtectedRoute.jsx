import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ allowedRoles, redirectTo = '/login', children }) {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <div style={{ padding: '64px 20px', textAlign: 'center', color: '#475569' }}>
        Verifying your session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const normalizedRole = user?.role?.toLowerCase();
  const normalizedAllowed = allowedRoles?.map((r) => r.toLowerCase());

  if (normalizedAllowed && !normalizedAllowed.includes(normalizedRole)) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
