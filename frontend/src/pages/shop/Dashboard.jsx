import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Clock,
  AlertTriangle,
  Star,
  PackageX,
  LayoutDashboard,
  Sparkles,
  TrendingUp,
  Store,
} from 'lucide-react';
import { PageHeader, KpiCard, ViewAllLink } from '../../components/common/index.jsx';
import { Card, CardHeader, Badge, Button, Skeleton, SkeletonCard, ErrorState, EmptyState } from '../../components/ui/index.jsx';
import { AreaTrend, DonutChart, BarsChart } from '../../components/charts/index.jsx';
import { useFetch } from '../../hooks/useApi.js';
import { reportService } from '../../lib/services.js';
import { formatCurrency, formatNumber, titleCase } from '../../lib/utils.js';

const KPI_COUNT = 8;

export default function ShopDashboard() {
  const { data, loading, error, refresh } = useFetch(() => reportService.dashboard(), []);
  const { data: lowStockData } = useFetch(() => reportService.lowStock({ limit: 5 }), []);

  const payload = data?.data;
  const kpis = payload?.kpis || {};
  const revenueTrend = payload?.revenueTrend || [];
  const orderStatus = payload?.orderStatus || [];
  const paymentMethods = payload?.paymentMethods || [];
  const categories = payload?.categories || [];
  const topProducts = payload?.topProducts || [];
  const lowStock = lowStockData?.data || [];

  const noShop = Boolean(error) && /shop/i.test(error);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" subtitle="Performance overview for your shop" icon={LayoutDashboard} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: KPI_COUNT }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (noShop) {
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" subtitle="Performance overview for your shop" icon={LayoutDashboard} />
        <EmptyState
          icon={Store}
          title="No shop set up yet"
          description="Create your shop to unlock your dashboard, products, orders and analytics."
          action={<Link to="/shop/shop"><Button icon={Store}>Create your shop</Button></Link>}
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" subtitle="Performance overview for your shop" icon={LayoutDashboard} />
        <ErrorState message={error} onRetry={refresh} />
      </div>
    );
  }

  const kpiItems = [
    { label: 'Total revenue', value: formatCurrency(kpis.totalRevenue, { compact: true }), icon: IndianRupee, tone: 'brand', hint: 'Lifetime earnings' },
    { label: 'Revenue (30d)', value: formatCurrency(kpis.periodRevenue, { compact: true }), icon: IndianRupee, tone: 'accent', hint: 'Last 30 days' },
    { label: 'Total orders', value: formatNumber(kpis.totalOrders), icon: ShoppingBag, tone: 'info' },
    { label: 'Pending orders', value: formatNumber(kpis.pendingOrders), icon: Clock, tone: 'warning', hint: 'Awaiting action' },
    { label: 'Avg order value', value: formatCurrency(kpis.avgOrderValue), icon: IndianRupee, tone: 'brand' },
    { label: 'Low stock', value: formatNumber(kpis.lowStock), icon: AlertTriangle, tone: 'warning' },
    { label: 'Out of stock', value: formatNumber(kpis.outOfStock), icon: PackageX, tone: 'danger' },
    { label: 'Avg rating', value: Number(kpis.avgRating || 0).toFixed(1), icon: Star, tone: 'accent', hint: `${formatNumber(kpis.totalReviews)} reviews` },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Performance overview for your shop" icon={LayoutDashboard} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpiItems.map((k) => <KpiCard key={k.label} {...k} />)}
      </div>

      <Card>
        <CardHeader title="Revenue trend" subtitle="Daily revenue over the last 30 days" icon={TrendingUp} />
        <div className="p-5">
          {revenueTrend.length ? (
            <AreaTrend data={revenueTrend} xKey="date" yKey="revenue" formatter={(v) => formatCurrency(v, { compact: true })} />
          ) : (
            <EmptyState icon={TrendingUp} title="No sales yet" description="Revenue will appear here once you start receiving orders." />
          )}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Order status" subtitle="Distribution of your orders" icon={ShoppingBag} />
          <div className="p-5">
            {orderStatus.length ? (
              <DonutChart data={orderStatus.map((s) => ({ name: titleCase(s._id), value: s.count }))} />
            ) : (
              <p className="py-8 text-center text-sm text-slate-400">No order data available.</p>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title="Payment methods" subtitle="How customers are paying" icon={IndianRupee} />
          <div className="p-5">
            {paymentMethods.length ? (
              <DonutChart data={paymentMethods.map((p) => ({ name: titleCase(p._id), value: p.count }))} />
            ) : (
              <p className="py-8 text-center text-sm text-slate-400">No payment data available.</p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Revenue by category" subtitle="Top performing categories" icon={TrendingUp} />
          <div className="p-5">
            {categories.length ? (
              <BarsChart
                data={categories.map((c) => ({ name: c._id || 'Other', revenue: c.revenue }))}
                xKey="name"
                yKey="revenue"
                vertical
                height={Math.max(260, categories.length * 44)}
                formatter={(v) => formatCurrency(v, { compact: true })}
              />
            ) : (
              <p className="py-8 text-center text-sm text-slate-400">No category data available.</p>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Link to="/shop/ai" className="card card-hover flex items-center justify-between gap-3 bg-slate-900 p-5 text-white">
            <div>
              <p className="text-sm font-semibold">Business Insights</p>
              <p className="mt-0.5 text-xs text-slate-300">Demand forecasts, inventory health, and sales trends.</p>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-300"><Sparkles size={18} /></span>
          </Link>

          <Card>
            <CardHeader
              title="Low stock alerts"
              subtitle="Reorder soon"
              icon={AlertTriangle}
              action={<ViewAllLink to="/shop/inventory" label="Inventory" />}
            />
            <div className="space-y-2 p-5">
              {lowStock.length ? (
                lowStock.slice(0, 5).map((p) => (
                  <div key={p._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                      {p.category ? <p className="text-xs text-slate-400">{p.category}</p> : null}
                    </div>
                    <Badge variant={(p.stock ?? 0) <= 0 ? 'danger' : 'warning'}>{p.stock ?? 0} left</Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">All products are well stocked.</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader title="Top products" subtitle="Best sellers by revenue" icon={TrendingUp} />
        {topProducts.length ? (
          <>
            <div className="hidden sm:block table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th className="text-right">Units sold</th>
                    <th className="text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <p className="font-medium text-slate-800">{p.name}</p>
                        {p.brand ? <p className="text-xs text-slate-400">{p.brand}</p> : null}
                      </td>
                      <td className="text-slate-500">{p.category}</td>
                      <td className="text-right tabular-nums">{formatNumber(p.unitsSold)}</td>
                      <td className="text-right font-semibold tabular-nums">{formatCurrency(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="divide-y divide-slate-100 sm:hidden">
              {topProducts.map((p) => (
                <div key={p._id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                    <p className="text-xs text-slate-400">{p.category} · {formatNumber(p.unitsSold)} sold</p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(p.revenue)}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="p-5">
            <EmptyState icon={ShoppingBag} title="No product sales yet" description="Your best sellers will show up here." />
          </div>
        )}
      </Card>
    </div>
  );
}
