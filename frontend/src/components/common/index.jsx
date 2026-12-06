import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, TrendingDown, ArrowRight, Star, Store } from 'lucide-react';
import { cn, formatCurrency } from '../../lib/utils.js';

/* ----------------------------- KpiCard ---------------------------- */
export const KpiCard = ({ label, value, icon: Icon, tone = 'brand', trend, hint, to, className }) => {
  const tones = {
    brand: 'bg-brand-50 text-brand-600',
    success: 'bg-emerald-50 text-emerald-600',
    warning: 'bg-amber-50 text-amber-600',
    danger: 'bg-rose-50 text-rose-600',
    info: 'bg-sky-50 text-sky-600',
    accent: 'bg-indigo-50 text-indigo-600',
  };
  const body = (
    <div className={cn('card card-hover flex h-full flex-col justify-between p-4 sm:p-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        {Icon ? (
          <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', tones[tone] || tones.brand)}>
            <Icon size={16} />
          </span>
        ) : null}
      </div>
      <div className="mt-3">
        <p className="truncate text-lg font-semibold tracking-tight text-slate-900 tabular-nums sm:text-xl">{value}</p>
        {hint ? <p className="mt-1 truncate text-xs text-slate-400">{hint}</p> : null}
        {typeof trend === 'number' ? (
          <div className={cn('mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium', trend >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>
            {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(trend)}%
          </div>
        ) : null}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block h-full">{body}</Link> : body;
};

/* --------------------------- PageHeader --------------------------- */
export const PageHeader = ({ title, subtitle, action, className }) => (
  <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', className)}>
    <div className="min-w-0">
      <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
      {subtitle ? <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p> : null}
    </div>
    {action ? <div className="flex flex-wrap items-center gap-2 shrink-0">{action}</div> : null}
  </div>
);

/* --------------------------- ProductCard -------------------------- */
export const ProductCard = ({ product, footer, compact = false, onClick }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const shopName = typeof product.shop === 'string' ? product.shop : product.shop?.name;
  const outOfStock = (product.stock ?? 0) <= 0;
  const src = !imgFailed ? (product.image || product.images?.[0]) : null;
  const Wrapper = onClick ? 'button' : Link;
  const wrapperProps = onClick
    ? { type: 'button', onClick }
    : { to: `/customer/products/${product.id || product._id}` };

  return (
    <div className="card card-hover group flex h-full flex-col overflow-hidden">
      <Wrapper {...wrapperProps} className="flex flex-1 flex-col text-left">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
          {src ? (
            <img
              src={src}
              alt={product.name}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-slate-100">
              <span className="text-2xl font-bold text-slate-300">{(product.name || 'P')[0]}</span>
            </div>
          )}
          {product.discountPercent > 0 ? (
            <span className="absolute left-2.5 top-2.5 rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow-soft">
              {product.discountPercent}% OFF
            </span>
          ) : null}
          {outOfStock ? (
            <span className="absolute right-2.5 top-2.5 rounded-md bg-slate-900/85 px-2 py-0.5 text-[11px] font-medium text-white">
              Sold out
            </span>
          ) : null}
        </div>
        <div className={cn('flex flex-1 flex-col', compact ? 'p-3' : 'p-4')}>
          {product.brand ? (
            <p className="text-[11px] font-medium uppercase tracking-wider text-brand-600">{product.brand}</p>
          ) : null}
          <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-800 group-hover:text-brand-700 transition-colors">
            {product.name}
          </h3>
          {shopName ? (
            <p className="mt-1 truncate text-xs text-slate-400">{shopName}</p>
          ) : null}
          <div className="mt-auto flex items-center justify-between gap-2 pt-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-semibold text-slate-900 tabular-nums">{formatCurrency(product.price)}</span>
              {product.mrp > product.price ? (
                <span className="text-xs text-slate-400 line-through tabular-nums">{formatCurrency(product.mrp)}</span>
              ) : null}
            </div>
            {product.rating ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-700">
                <Star size={11} className="fill-amber-400 text-amber-400" />
                {Number(product.rating).toFixed(1)}
              </span>
            ) : null}
          </div>
        </div>
      </Wrapper>
      {footer ? <div className="border-t border-slate-100 p-3">{footer}</div> : null}
    </div>
  );
};

/* ----------------------------- ShopCard --------------------------- */
export const ShopCard = ({ shop, footer }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const src = !imgFailed ? (shop.banner || shop.coverImage || shop.logo) : null;

  return (
    <div className="card card-hover group flex h-full flex-col overflow-hidden">
      <Link to={`/customer/shops/${shop._id || shop.id}`} className="flex flex-1 flex-col">
        <div className="relative h-32 w-full overflow-hidden bg-slate-900">
          {src ? (
            <img
              src={src}
              alt={shop.name}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
              <Store size={28} className="text-slate-500" />
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-700 transition-colors">
              {shop.name}
            </h3>
            {shop.rating ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-700">
                <Star size={11} className="fill-amber-400 text-amber-400" />
                {Number(shop.rating).toFixed(1)}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs font-medium text-brand-600">{shop.category}</p>
          <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">
            {shop.description || 'Explore products from this store.'}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-3 text-xs text-slate-500">
            {shop.floor ? (
              <span className="badge-neutral">
                {shop.floor}
                {shop.unitNumber ? ` · ${shop.unitNumber}` : ''}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
      {footer ? <div className="border-t border-slate-100 p-3">{footer}</div> : null}
    </div>
  );
};

/* --------------------------- AI Helpers (clean) ------------------- */
export const AIMetaBadge = () => null;
export const AINotice = () => null;

/* ---------------------- SectionHeading / CTA ---------------------- */
export const SectionHeading = ({ title, subtitle, action }) => (
  <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
    </div>
    {action}
  </div>
);

export const ViewAllLink = ({ to, label = 'View all' }) => (
  <Link to={to} className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700">
    {label} <ArrowRight size={13} />
  </Link>
);

export default { KpiCard, PageHeader, ProductCard, ShopCard, AIMetaBadge, AINotice, SectionHeading, ViewAllLink };
