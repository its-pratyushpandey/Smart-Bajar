import { Link } from 'react-router-dom';
import { Sparkles, Wallet, ShoppingBag, IndianRupee, Undo2, ArrowRight, Package } from 'lucide-react';
import { useFetch } from '../../hooks/useApi.js';
import { aiService, customerService } from '../../lib/services.js';
import { formatCurrency, formatNumber, formatDate, pluralize } from '../../lib/utils.js';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, Card, CardHeader, Skeleton, SkeletonCard, EmptyState, ErrorState, StatusBadge } from '../../components/ui/index.jsx';
import { KpiCard, ProductCard, SectionHeading, ViewAllLink } from '../../components/common/index.jsx';

const CustomerHome = () => {
  const toast = useToast();
  const { addItem } = useCart();
  const { data: personalized, loading: pLoading } = useFetch(() => aiService.personalized(), []);
  const { data: dashboard, loading: dLoading, error: dError, refresh: refreshD } = useFetch(() => customerService.dashboard(), []);
  const { data: recs, loading: rLoading, error: rError, refresh: refreshR } = useFetch(() => aiService.recommendations({ limit: 8 }), []);

  const hero = personalized;
  const stats = dashboard?.data?.stats || {};
  const loyalty = dashboard?.data?.loyalty || {};
  const recentOrders = dashboard?.data?.recentOrders || [];
  const recommendations = recs?.products || [];

  const highlights = (hero?.highlights || []).filter(
    (h) => !/loyalty points available/i.test(String(h))
  );

  const addToCart = (p) => {
    addItem({ ...p, _id: p._id || p.id }, 1);
    toast.success('Added to cart', p.name);
  };

  const kpis = [
    {
      label: 'Loyalty points',
      value: formatNumber(loyalty.points),
      icon: Wallet,
      tone: 'accent',
      to: '/customer/loyalty',
      hint: loyalty.tier ? `${String(loyalty.tier).toUpperCase()} tier` : 'Earn on every order',
    },
    {
      label: 'Total orders',
      value: formatNumber(stats.ordersCount),
      icon: ShoppingBag,
      tone: 'brand',
      to: '/customer/orders',
      hint: `${formatNumber(stats.deliveredOrders)} delivered`,
    },
    {
      label: 'Total spent',
      value: formatCurrency(stats.totalSpent),
      icon: IndianRupee,
      tone: 'success',
      to: '/customer/orders',
      hint: 'Across all orders',
    },
    {
      label: 'Active returns',
      value: formatNumber(stats.activeReturns),
      icon: Undo2,
      tone: 'warning',
      to: '/customer/returns',
      hint: 'In progress',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome hero */}
      <section className="relative overflow-hidden rounded-2xl bg-slate-900 p-6 text-white shadow-card sm:p-8">
        <div className="absolute inset-0 surface-gradient" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {pLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-7 w-56 bg-white/15" />
                <Skeleton className="h-4 w-80 max-w-full bg-white/10" />
              </div>
            ) : (
              <>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {hero?.greeting || 'Welcome back'}
                </h1>
                <p className="mt-1.5 max-w-xl text-sm text-slate-300">
                  {hero?.headline || 'Discover curated products across mall stores.'}
                </p>
              </>
            )}
            {hero?.offerText ? (
              <p className="mt-4 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-100">
                {hero.offerText}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to="/customer/catalog"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
            >
              Browse catalog <ArrowRight size={15} />
            </Link>
            <Link
              to="/customer/ai"
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15"
            >
              <Sparkles size={15} /> Assistant
            </Link>
          </div>
        </div>
      </section>

      {/* KPIs */}
      {dLoading ? (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : dError ? (
        <ErrorState message={dError} onRetry={refreshD} />
      ) : (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
        </div>
      )}

      {/* Recommendations */}
      <Card>
        <div className="p-5">
          <SectionHeading
            title="Recommended for you"
            subtitle={recs?.summary || 'Handpicked based on your activity'}
            action={<ViewAllLink to="/customer/catalog" />}
          />
          {rLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
            </div>
          ) : rError ? (
            <ErrorState message={rError} onRetry={refreshR} />
          ) : !recommendations.length ? (
            <EmptyState
              icon={Package}
              title="No recommendations yet"
              description="Browse the catalog to receive personalised product picks."
              action={<Link to="/customer/catalog" className="btn-primary btn-sm">Browse catalog</Link>}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recommendations.map((p) => (
                <ProductCard
                  key={p.id || p._id}
                  product={p}
                  footer={
                    <div className="space-y-2">
                      {p.reason ? <p className="line-clamp-1 text-xs text-slate-500">{p.reason}</p> : null}
                      <Button size="sm" className="w-full" onClick={() => addToCart(p)} disabled={(p.stock ?? 1) <= 0}>
                        Add to cart
                      </Button>
                    </div>
                  }
                />
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Recent orders & Rewards */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent orders"
            subtitle="Your latest purchases"
            icon={ShoppingBag}
            action={<ViewAllLink to="/customer/orders" />}
          />
          {dLoading ? (
            <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : recentOrders.length ? (
            <div className="divide-y divide-slate-100">
              {recentOrders.map((o) => {
                const count = o.itemCount ?? o.items?.length ?? 0;
                return (
                  <Link
                    key={o._id || o.id}
                    to={`/customer/orders/${o._id || o.id}`}
                    className="flex items-center gap-3.5 px-5 py-3.5 transition hover:bg-slate-50/80"
                  >
                    <span className="kpi-chip bg-brand-50 text-brand-600">
                      <Package size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{o.orderNumber}</p>
                      <p className="text-xs text-slate-500">
                        {formatDate(o.placedAt)} · {pluralize(count, 'item')}
                      </p>
                    </div>
                    <span className="hidden text-sm font-semibold text-slate-900 tabular-nums sm:block">
                      {formatCurrency(o.grandTotal)}
                    </span>
                    <StatusBadge status={o.status} />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="p-5">
              <EmptyState
                icon={ShoppingBag}
                title="No orders yet"
                description="Your placed orders will appear here."
                action={<Link to="/customer/catalog" className="btn-primary btn-sm">Start shopping</Link>}
              />
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Rewards & highlights"
            subtitle="Your membership snapshot"
            icon={Wallet}
            action={<ViewAllLink to="/customer/loyalty" label="Rewards" />}
          />
          <div className="space-y-3 p-5">
            {loyalty.points !== undefined ? (
              <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4">
                <p className="text-xs font-medium text-brand-700">Available balance</p>
                <p className="mt-1 text-2xl font-bold text-brand-900 tabular-nums">
                  {formatNumber(loyalty.points)} pts
                </p>
                <p className="mt-1 text-xs text-brand-700">
                  Redeemable for {formatCurrency(loyalty.monetaryValue || 0)} at checkout
                </p>
              </div>
            ) : null}
            {highlights.length ? (
              <div className="space-y-2">
                {highlights.map((h, i) => (
                  <div key={i} className="rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600">
                    {h}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default CustomerHome;
