import { useNavigate } from 'react-router-dom';
import { Package, Sparkles } from 'lucide-react';
import { Select, Spinner, EmptyState } from '../../components/ui/index.jsx';
import { ProductCard } from '../../components/common/index.jsx';
import { useFetch } from '../../hooks/useApi.js';
import { productService } from '../../lib/services.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../lib/constants.js';

export const AILoading = ({ label = 'Analysing…' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-14 text-slate-500">
    <Spinner size={24} />
    <p className="text-sm font-medium">{label}</p>
  </div>
);

export const AIEmpty = ({ message = 'No results to show yet.' }) => (
  <EmptyState icon={Sparkles} title="Nothing to display" description={message} />
);

export const AiHeader = ({ title, description, children }) => (
  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
    <div>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {description ? <p className="mt-0.5 text-xs text-slate-500">{description}</p> : null}
    </div>
    {children ? <div className="flex items-center gap-2">{children}</div> : null}
  </div>
);

/** Select dropdown of products. Scope depends on role. */
export const ProductPicker = ({ value, onChange, placeholder = 'Select a product…', label = 'Product' }) => {
  const { user } = useAuth();
  const params = user?.role === ROLES.SHOP_OWNER ? { mine: 'true', limit: 60 } : { limit: 60, status: 'all' };
  const { data, loading } = useFetch(() => productService.list(params), [user?.role]);
  const products = data?.data || [];
  return (
    <Select label={label} value={value} onChange={(e) => onChange(e.target.value)} disabled={loading}>
      <option value="">{loading ? 'Loading products…' : placeholder}</option>
      {products.map((p) => (
        <option key={p._id} value={p._id}>{p.name} {p.brand ? `· ${p.brand}` : ''}</option>
      ))}
    </Select>
  );
};

/** Grid of product cards. */
export const AiProductGrid = ({ products = [], footer, columns = 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4' }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  if (!products.length) return <AIEmpty />;
  const isCustomer = user?.role === ROLES.CUSTOMER;
  return (
    <div className={`grid gap-4 ${columns}`}>
      {products.map((p) => (
        <ProductCard
          key={p.id || p._id}
          product={p}
          onClick={isCustomer ? () => navigate(`/customer/products/${p.id || p._id}`) : undefined}
          footer={footer ? footer(p) : undefined}
        />
      ))}
    </div>
  );
};

export const StatTile = ({ label, value, tone = 'bg-slate-50 text-slate-700' }) => (
  <div className={`rounded-xl px-4 py-3 ${tone}`}>
    <p className="text-[11px] font-semibold uppercase tracking-wide opacity-75">{label}</p>
    <p className="mt-1 text-lg font-bold tabular-nums">{value}</p>
  </div>
);

export const InfoList = ({ items, icon: Icon = Package }) =>
  items?.length ? (
    <ul className="space-y-2">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2.5 text-sm text-slate-600">
          <Icon size={15} className="mt-0.5 shrink-0 text-brand-600" />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-sm text-slate-400">No insights available.</p>
  );

export default { AILoading, AIEmpty, AiHeader, ProductPicker, AiProductGrid, StatTile, InfoList };
