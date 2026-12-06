import { Link } from 'react-router-dom';
import {
  IndianRupee,
  TrendingUp,
  ShoppingBag,
  ShoppingCart,
  Users,
  Boxes,
  PackageX,
  Undo2,
  Star,
  Package,
  BarChart3,
  Sparkles,
} from 'lucide-react';
import { Card, CardHeader, Skeleton, SkeletonCard, ErrorState, EmptyState, Badge } from '../../components/ui/index.jsx';
import { KpiCard, PageHeader } from '../../components/common/index.jsx';
import { AreaTrend, DonutChart, BarsChart, CHART_COLORS } from '../../components/charts/index.jsx';
import { useFetch } from '../../hooks/useApi.js';
import { reportService } from '../../lib/services.js';
import { formatCurrency, formatNumber, titleCase } from '../../lib/utils.js';

const money = (v) => formatCurrency(v, { compact: true });
const moneyFull = (v) => formatCurrency(v);

const ChartBody = ({ loading, error, empty, children }) => {
  if (loading) return <Skeleton className="h-60 w-full" />;
  if (error) return <p className="py-10 text-center text-sm text-rose-600">{error}</p>;
  if (empty) return <EmptyState title="No data available" description="Charts populate once activity is recorded." />;
  return children;
};

const AdminDashboard = () => {
  const dash = useFetch(() => reportService.dashboard(), []);
  const low = useFetch(() => reportService.lowStock(), []);

  const d = dash.data?.data || {};
  const kpis = d.kpis || {};
  const revenueTrend = d.revenueTrend || [];
  const orderStatus = (d.orderStatus || []).map((s) => ({ name: titleCase(s._id), value: s.count }));
  const paymentMethods = (d.paymentMethods || []).map((p) => ({ name: titleCase(p._id), value: p.count }));
  const categories = (d.categories || []).map((c) => ({ name: titleCase(c._id), value: Math.round(c.revenue || 0) }));
  const topProducts = d.topProducts || [];
  const lowStock = (low.data?.data || []).slice(0, 5);

  const kpiItems = [
    { label: 'Total revenue', value: moneyFull(kpis.totalRevenue), icon: IndianRupee, tone: 'brand' },
    { label: 'Revenue (30d)', value: moneyFull(kpis.periodRevenue), icon: TrendingUp, tone: 'success' },
    { label: 'Total orders', value: formatNumber(kpis.totalOrders), icon: ShoppingBag, tone: 'info' },
    { label: 'Orders (30d)', value: formatNumber(kpis.periodOrders), icon: ShoppingCart, tone: 'accent' },
    { label: 'Customers', value: formatNumber(kpis.totalCustomers), icon: Users, tone: 'brand' },
    { label: 'Inventory value', value: money(kpis.inventoryValue), icon: Boxes, tone: 'info' },
    { label: 'Low stock', value: formatNumber(kpis.lowStock), icon: PackageX, tone: 'warning' },
    { label: 'Pending returns', value: formatNumber(kpis.pendingReturns), icon: Undo2, tone: 'danger' },
    { label: 'Avg rating', value: Number(kpis.avgRating || 0).toFixed(1), icon: Star, tone: 'accent', hint: `${formatNumber(kpis.totalReviews)} reviews` },
    { label: 'Total products', value: formatNumber(kpis.totalProducts), icon: Package, tone: 'info' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        subtitle="Performance across shops, orders, and inventory."
        action={
          <>
            <Link to="/admin/reports" className="btn-secondary btn-sm">
              <BarChart3 size={14} /> Reports
            </Link>
            <Link to="/admin/ai" className="btn-primary btn-sm">
              <Sparkles size={14} /> Insights
            </Link>
          </>
        }
      />

      {dash.error ? (
        <ErrorState message={dash.error} onRetry={dash.refresh} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {dash.loading
              ? Array.from({ length: 10 }).map((_, i) => <SkeletonCard key={i} />)
              : kpiItems.map((k) => <KpiCard key={k.label} {...k} />)}
          </div>

          <Card>
            <CardHeader title="Revenue trend" subtitle="Daily revenue over the last 30 days" icon={TrendingUp} />
            <div className="p-4 sm:p-5">
              <ChartBody loading={dash.loading} error={dash.error} empty={!revenueTrend.length}>
                <AreaTrend data={revenueTrend} xKey="date" yKey="revenue" formatter={money} height={270} />
              </ChartBody>
            </div>
          </Card>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Card>
              <CardHeader title="Order status" subtitle="Orders by stage" icon={ShoppingBag} />
              <div className="p-4 sm:p-5">
                <ChartBody loading={dash.loading} error={dash.error} empty={!orderStatus.length}>
                  <DonutChart data={orderStatus} height={240} />
                </ChartBody>
              </div>
            </Card>

            <Card>
              <CardHeader title="Payment methods" subtitle="Orders by method" icon={IndianRupee} />
              <div className="p-4 sm:p-5">
                <ChartBody loading={dash.loading} error={dash.error} empty={!paymentMethods.length}>
                  <DonutChart data={paymentMethods} colors={CHART_COLORS.slice(1)} height={240} />
                </ChartBody>
              </div>
            </Card>

            <Card className="md:col-span-2 xl:col-span-1">
              <CardHeader title="Category revenue" subtitle="Revenue by category" icon={BarChart3} />
              <div className="p-4 sm:p-5">
                <ChartBody loading={dash.loading} error={dash.error} empty={!categories.length}>
                  <BarsChart data={categories} xKey="name" yKey="value" vertical color={CHART_COLORS[0]} formatter={money} height={240} />
                </ChartBody>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <CardHeader
                title="Top products"
                subtitle="Best sellers by revenue"
                icon={Package}
                action={
                  <Link to="/admin/reports" className="text-xs font-medium text-brand-600 hover:text-brand-700">
                    View report
                  </Link>
                }
              />
              <div className="hidden sm:block table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th className="text-right">Units</th>
                      <th className="text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dash.loading ? (
                      <tr><td colSpan={4} className="py-8 text-center text-slate-400">Loading…</td></tr>
                    ) : topProducts.length ? (
                      topProducts.slice(0, 6).map((p) => (
                        <tr key={p._id}>
                          <td>
                            <p className="font-medium text-slate-800">{p.name}</p>
                            {p.brand ? <p className="text-xs text-slate-400">{p.brand}</p> : null}
                          </td>
                          <td className="text-slate-500">{titleCase(p.category || '—')}</td>
                          <td className="text-right tabular-nums">{formatNumber(p.unitsSold)}</td>
                          <td className="text-right font-semibold tabular-nums text-slate-900">{formatCurrency(p.revenue)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={4} className="py-8 text-center text-slate-400">No sales recorded yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 sm:hidden">
                {dash.loading ? (
                  <p className="p-4 text-center text-sm text-slate-400">Loading…</p>
                ) : topProducts.length ? (
                  topProducts.slice(0, 6).map((p) => (
                    <div key={p._id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                        <p className="text-xs text-slate-400">{titleCase(p.category || '—')} · {formatNumber(p.unitsSold)} sold</p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{formatCurrency(p.revenue)}</span>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-sm text-slate-400">No sales recorded yet.</p>
                )}
              </div>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader
                title="Low stock alerts"
                subtitle="Items needing replenishment"
                icon={PackageX}
                action={kpis.lowStock ? <Badge variant="warning">{formatNumber(kpis.lowStock)} items</Badge> : null}
              />
              <div className="hidden sm:block table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th className="text-right">Stock</th>
                      <th className="text-right">Threshold</th>
                    </tr>
                  </thead>
                  <tbody>
                    {low.loading ? (
                      <tr><td colSpan={4} className="py-8 text-center text-slate-400">Loading…</td></tr>
                    ) : lowStock.length ? (
                      lowStock.map((p) => (
                        <tr key={p._id}>
                          <td>
                            <p className="font-medium text-slate-800">{p.name}</p>
                            {p.shop?.name ? <p className="text-xs text-slate-400">{p.shop.name}</p> : null}
                          </td>
                          <td className="text-xs text-slate-500">{p.sku || '—'}</td>
                          <td className="text-right">
                            <Badge variant={(p.stock ?? 0) <= 0 ? 'danger' : 'warning'}>{formatNumber(p.stock)}</Badge>
                          </td>
                          <td className="text-right tabular-nums text-slate-500">{formatNumber(p.lowStockThreshold)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={4} className="py-8 text-center text-slate-400">All products are healthy.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 sm:hidden">
                {low.loading ? (
                  <p className="p-4 text-center text-sm text-slate-400">Loading…</p>
                ) : lowStock.length ? (
                  lowStock.map((p) => (
                    <div key={p._id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                        <p className="text-xs text-slate-400">{p.shop?.name || p.sku || '—'}</p>
                      </div>
                      <Badge variant={(p.stock ?? 0) <= 0 ? 'danger' : 'warning'}>{formatNumber(p.stock)} left</Badge>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-sm text-slate-400">All products are healthy.</p>
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
