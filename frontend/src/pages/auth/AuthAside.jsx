import { Store, Boxes, ShoppingBag, BarChart3 } from 'lucide-react';

const FEATURES = [
  { icon: Store, title: 'Curated storefronts', text: 'Browse shops across every floor and category.' },
  { icon: Boxes, title: 'Live inventory', text: 'Real-time product availability and stock alerts.' },
  { icon: ShoppingBag, title: 'Seamless orders', text: 'Checkout, tracking, returns, and rewards.' },
  { icon: BarChart3, title: 'Clear analytics', text: 'Sales trends, demand, and customer insights.' },
];

export const AuthAside = () => (
  <div className="relative hidden w-1/2 overflow-hidden bg-slate-950 lg:block">
    <div className="absolute inset-0 surface-gradient opacity-90" />
    <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-brand-600/20 blur-3xl" />
    <div className="absolute -right-20 bottom-12 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />

    <div className="relative flex h-full flex-col justify-between p-12">
      <div className="flex items-center gap-3">
        <img src="/logo.svg" alt="Smart Mall" className="h-9 w-9 rounded-xl shadow-soft" />
        <span className="text-lg font-bold tracking-tight text-white">Smart Mall</span>
      </div>

      <div>
        <h2 className="max-w-md text-3xl font-bold leading-tight tracking-tight text-white">
          Retail commerce and operations, unified.
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
          Explore stores, shop seamlessly, and manage products, orders, and performance from one clean workspace.
        </p>

        <div className="mt-8 grid max-w-lg grid-cols-2 gap-3.5">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <f.icon size={17} className="text-brand-300" />
              <p className="mt-2.5 text-xs font-semibold text-white">{f.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{f.text}</p>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-slate-500">© {new Date().getFullYear()} Smart Mall</p>
    </div>
  </div>
);

export default AuthAside;
