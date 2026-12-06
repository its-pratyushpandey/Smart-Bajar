import { createPortal } from 'react-dom';
import { Loader2, Search, Star, X, Inbox, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import {
  cn,
  initials,
  ORDER_STATUS_STYLES,
  PAYMENT_STATUS_STYLES,
  RETURN_STATUS_STYLES,
  AVAILABILITY_STYLES,
  titleCase,
} from '../../lib/utils.js';

/* ----------------------------- Button ----------------------------- */
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className,
  type = 'button',
  ...props
}) => {
  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
    success: 'btn-success',
  };
  const sizes = { sm: 'btn-sm', md: '', lg: 'btn-lg' };
  return (
    <button
      type={type}
      className={cn(variants[variant], sizes[size], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <Loader2 size={15} className="shrink-0 animate-spin" /> : Icon ? <Icon size={15} className="shrink-0" /> : null}
      {children}
    </button>
  );
};

/* ------------------------------ Card ------------------------------ */
export const Card = ({ children, className, hover = false, ...props }) => (
  <div className={cn('card min-w-0', hover && 'card-hover', className)} {...props}>
    {children}
  </div>
);

export const CardHeader = ({ title, subtitle, action, icon: Icon, className }) => (
  <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5', className)}>
    <div className="flex min-w-0 items-center gap-2.5">
      {Icon ? (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <Icon size={16} />
        </span>
      ) : null}
      <div className="min-w-0">
        <h3 className="truncate text-sm font-semibold text-slate-900">{title}</h3>
        {subtitle ? <p className="truncate text-xs text-slate-500">{subtitle}</p> : null}
      </div>
    </div>
    {action ? <div className="shrink-0">{action}</div> : null}
  </div>
);

/* ------------------------------ Badge ----------------------------- */
export const Badge = ({ children, variant = 'neutral', className }) => (
  <span className={cn(`badge-${variant}`, className)}>{children}</span>
);

export const StatusBadge = ({ status, type = 'order' }) => {
  const maps = {
    order: ORDER_STATUS_STYLES,
    payment: PAYMENT_STATUS_STYLES,
    return: RETURN_STATUS_STYLES,
    availability: AVAILABILITY_STYLES,
  };
  const cls = maps[type]?.[status] || 'badge-neutral';
  return <span className={cn(cls)}>{titleCase(status || 'unknown')}</span>;
};

/* ------------------------------ Inputs ---------------------------- */
export const Field = ({ label, error, hint, required, children, className }) => (
  <div className={cn('w-full', className)}>
    {label ? (
      <label className="label">
        {label} {required ? <span className="text-rose-500">*</span> : null}
      </label>
    ) : null}
    {children}
    {error ? <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p> : null}
    {hint && !error ? <p className="mt-1.5 text-xs text-slate-400">{hint}</p> : null}
  </div>
);

export const Input = ({ label, error, hint, required, className, icon: Icon, ...props }) => (
  <Field label={label} error={error} hint={hint} required={required}>
    <div className="relative">
      {Icon ? <Icon size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /> : null}
      <input className={cn('input', Icon && 'pl-10', className)} {...props} />
    </div>
  </Field>
);

export const Textarea = ({ label, error, hint, required, className, ...props }) => (
  <Field label={label} error={error} hint={hint} required={required}>
    <textarea className={cn('textarea', className)} {...props} />
  </Field>
);

export const Select = ({ label, error, hint, required, className, children, ...props }) => (
  <Field label={label} error={error} hint={hint} required={required}>
    <select className={cn('select', className)} {...props}>
      {children}
    </select>
  </Field>
);

export const SearchInput = ({ value, onChange, placeholder = 'Search…', className }) => (
  <div className={cn('relative w-full', className)}>
    <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="input pl-9 pr-8"
    />
    {value ? (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Clear search"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
      >
        <X size={14} />
      </button>
    ) : null}
  </div>
);

/* ----------------------------- Feedback --------------------------- */
export const Spinner = ({ size = 20, className }) => <Loader2 size={size} className={cn('animate-spin text-brand-600', className)} />;

export const LoadingOverlay = ({ label = 'Loading…' }) => (
  <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-slate-500">
    <Spinner size={26} />
    <p className="text-sm">{label}</p>
  </div>
);

export const Skeleton = ({ className }) => <div className={cn('skeleton', className)} />;

export const SkeletonCard = () => (
  <div className="card p-5">
    <div className="flex items-center justify-between gap-3">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-8 rounded-lg" />
    </div>
    <Skeleton className="mt-4 h-7 w-28" />
    <Skeleton className="mt-2 h-3 w-20" />
  </div>
);

export const TableSkeleton = ({ rows = 6, cols = 5 }) => (
  <div className="card overflow-hidden">
    <div className="space-y-3 p-5">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} className="h-4" />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const EmptyState = ({ icon: Icon = Inbox, title = 'Nothing here yet', description, action, className }) => (
  <div className={cn('flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center', className)}>
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-soft ring-1 ring-slate-200/70">
      <Icon size={20} />
    </span>
    <h3 className="mt-3.5 text-sm font-semibold text-slate-800">{title}</h3>
    {description ? <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p> : null}
    {action ? <div className="mt-4">{action}</div> : null}
  </div>
);

export const ErrorState = ({ message = 'Something went wrong.', onRetry }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/60 px-6 py-10 text-center">
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-rose-500 shadow-soft">
      <AlertTriangle size={20} />
    </span>
    <p className="mt-3 text-sm font-medium text-rose-700">{message}</p>
    {onRetry ? (
      <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    ) : null}
  </div>
);

/* ------------------------------ Modal ----------------------------- */
export const Modal = ({ open, onClose, title, children, footer, size = 'md' }) => {
  if (!open) return null;
  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div className={cn('relative z-10 flex max-h-[88vh] w-full flex-col overflow-hidden animate-slide-up rounded-2xl border border-slate-200 bg-white shadow-xl', sizes[size])}>
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin px-5 py-5">{children}</div>
        {footer ? <div className="flex shrink-0 flex-wrap justify-end gap-2.5 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5">{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
};

export const ConfirmDialog = ({ open, onClose, onConfirm, title = 'Are you sure?', message, confirmLabel = 'Confirm', loading, variant = 'danger' }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    footer={
      <>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant={variant} loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </>
    }
  >
    <p className="text-sm text-slate-600">{message}</p>
  </Modal>
);

/* --------------------------- Pagination --------------------------- */
export const Pagination = ({ page, pages, onChange, className }) => {
  if (!pages || pages <= 1) return null;
  const numbers = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, start + 4);
  for (let i = start; i <= end; i += 1) numbers.push(i);
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <p className="text-xs text-slate-500">
        Page <span className="font-semibold text-slate-700">{page}</span> of {pages}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Previous page"
          className="btn-secondary btn-sm disabled:opacity-40"
        >
          <ChevronLeft size={14} />
        </button>
        {numbers.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={cn(
              'rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
              n === page ? 'bg-brand-600 text-white shadow-soft' : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onChange(Math.min(pages, page + 1))}
          disabled={page >= pages}
          aria-label="Next page"
          className="btn-secondary btn-sm disabled:opacity-40"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
};

/* ------------------------------ Tabs ------------------------------ */
export const Tabs = ({ tabs, active, onChange, className, wrap = true }) => (
  <div
    className={cn(
      'flex gap-1.5',
      wrap ? 'flex-wrap' : 'overflow-x-auto no-scrollbar pb-0.5',
      className
    )}
  >
    {tabs.map((t) => {
      const isActive = active === t.key;
      return (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          className={cn(
            'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition',
            isActive
              ? 'bg-slate-900 text-white shadow-soft'
              : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50 hover:text-slate-900'
          )}
        >
          {t.icon ? <t.icon size={14} className="shrink-0" /> : null}
          <span>{t.label}</span>
          {t.count !== undefined ? (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              )}
            >
              {t.count}
            </span>
          ) : null}
        </button>
      );
    })}
  </div>
);

/* ----------------------------- Avatar ----------------------------- */
export const Avatar = ({ name, src, size = 40, className }) => {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn('shrink-0 rounded-full object-cover bg-slate-100', className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-600 font-semibold text-white',
        className
      )}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials(name)}
    </span>
  );
};

/* ---------------------------- Progress ---------------------------- */
export const Progress = ({ value = 0, max = 100, color = 'bg-brand-600', className }) => {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div className={cn('h-full rounded-full transition-all duration-500', color)} style={{ width: `${pct}%` }} />
    </div>
  );
};

export const Switch = ({ checked, onChange, label }) => (
  <label className="inline-flex cursor-pointer items-center gap-2.5">
    <span className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors', checked ? 'bg-brand-600' : 'bg-slate-300')}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', checked ? 'left-[18px]' : 'left-0.5')} />
    </span>
    {label ? <span className="text-sm text-slate-600">{label}</span> : null}
  </label>
);

/* --------------------------- Rating Stars ------------------------- */
export const RatingStars = ({ value = 0, size = 14, onChange, className }) => (
  <span className={cn('inline-flex items-center gap-0.5', className)}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Star
        key={i}
        size={size}
        onClick={onChange ? () => onChange(i) : undefined}
        className={cn(
          i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-slate-300',
          onChange && 'cursor-pointer transition hover:scale-110'
        )}
      />
    ))}
  </span>
);

export default {
  Button, Card, CardHeader, Badge, StatusBadge, Field, Input, Textarea, Select, SearchInput,
  Spinner, LoadingOverlay, Skeleton, SkeletonCard, TableSkeleton, EmptyState, ErrorState,
  Modal, ConfirmDialog, Pagination, Tabs, Avatar, Progress, Switch, RatingStars,
};
