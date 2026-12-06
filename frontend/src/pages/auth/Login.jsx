import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, Input } from '../../components/ui/index.jsx';
import { roleHome } from '../../lib/nav.js';
import { AuthAside } from './AuthAside.jsx';

const DEMO_ACCOUNTS = [
  { label: 'Mall Admin', email: 'admin@smartmall.com', password: 'Admin@123' },
  { label: 'Shop Owner', email: 'aisha@technova.com', password: 'Owner@123' },
  { label: 'Customer', email: 'customer1@example.com', password: 'Customer@123' },
];

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(form.email, form.password);
      toast.success('Welcome back', `Signed in as ${user.name}`);
      navigate(location.state?.from || roleHome(user.role), { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to sign in.');
      toast.error('Sign in failed', err?.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AuthAside />
      <div className="flex w-full flex-1 items-center justify-center px-5 py-10 lg:w-1/2">
        <div className="w-full max-w-md animate-slide-up">
          <Link to="/login" className="mb-8 inline-flex items-center gap-2.5 lg:hidden">
            <img src="/logo.svg" alt="Smart Mall" className="h-9 w-9 rounded-xl shadow-soft" />
            <span className="text-lg font-bold tracking-tight text-slate-900">Smart Mall</span>
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Enter your credentials to access your account.</p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <Input
              label="Email address"
              type="email"
              icon={Mail}
              required
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Password"
              type="password"
              icon={Lock}
              required
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            {error ? <p className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">{error}</p> : null}
            <Button type="submit" loading={loading} className="w-full btn-lg">
              Sign in <ArrowRight size={16} />
            </Button>
          </form>

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-soft">
            <p className="mb-2.5 text-xs font-medium text-slate-500">Quick access</p>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => setForm({ email: d.email, password: d.password })}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 px-3 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <span className="text-xs font-semibold text-slate-800">{d.label}</span>
                  <span className="text-xs text-slate-500">{d.email}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            New customer?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
