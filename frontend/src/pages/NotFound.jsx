import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { roleHome } from '../lib/nav.js';

export default function NotFound() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
      <span className="text-7xl font-black gradient-text">404</span>
      <h1 className="mt-3 text-xl font-bold text-slate-800">Page not found</h1>
      <p className="mt-1 max-w-sm text-sm text-slate-500">The page you're looking for doesn't exist or may have been moved.</p>
      <div className="mt-6 flex gap-3">
        <Link to={user ? roleHome(user.role) : '/'} className="btn-primary">
          <Home size={16} /> Go home
        </Link>
        <Link to="/customer/catalog" className="btn-secondary">
          <Compass size={16} /> Browse mall
        </Link>
      </div>
    </div>
  );
}
