import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { roleHome } from '../../lib/nav.js';
import { Spinner } from '../ui/index.jsx';

export const FullScreenLoader = ({ label = 'Loading…' }) => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50">
    <img src="/logo.svg" alt="Smart Mall" className="h-11 w-11 rounded-xl shadow-soft" />
    <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
      <Spinner size={16} />
      <span>{label}</span>
    </div>
  </div>
);

/** Requires an authenticated session. */
export const RequireAuth = ({ children, roles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (roles && roles.length && !roles.includes(user.role)) {
    return <Navigate to={roleHome(user.role)} replace />;
  }
  return children;
};

/** Redirects authenticated users away from auth pages. */
export const GuestOnly = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to={roleHome(user.role)} replace />;
  return children;
};

export default { RequireAuth, GuestOnly, FullScreenLoader };
