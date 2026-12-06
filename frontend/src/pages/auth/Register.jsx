import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User as UserIcon, Mail, Lock, ArrowRight, Phone } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, Input } from '../../components/ui/index.jsx';
import { roleHome } from '../../lib/nav.js';
import { AuthAside } from './AuthAside.jsx';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await register({ ...form, role: 'customer' });
      toast.success('Account created', 'Welcome to Smart Mall!');
      navigate(roleHome(user.role), { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to register.');
      toast.error('Registration failed', err?.message);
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

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create account</h1>
          <p className="mt-1 text-sm text-slate-500">Join Smart Mall to start shopping and earning rewards.</p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <Input label="Full name" icon={UserIcon} required placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Email address" type="email" icon={Mail} required placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Input label="Phone (optional)" type="tel" icon={Phone} placeholder="+91 90000 00000" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Password" type="password" icon={Lock} required placeholder="At least 6 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            {error ? <p className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">{error}</p> : null}
            <Button type="submit" loading={loading} className="w-full btn-lg">
              Create account <ArrowRight size={16} />
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
