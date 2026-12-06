import { useState } from 'react';
import { BarChart3, TrendingUp, Boxes, Store, Users, Package, IndianRupee, ShoppingBag } from 'lucide-react';
import {
  Card, CardHeader, Select, Skeleton, ErrorState, EmptyState, Badge, Tabs,
} from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { AreaTrend, BarsChart, DonutChart, MultiBarsChart, CHART_COLORS } from '../../components/charts/index.jsx';
import { useFetch } from '../../hooks/useApi.js';
import { reportService } from '../../lib/services.js';
import { formatCurrency, formatNumber, titleCase } from '../../lib/utils.js';

const money = (v) => formatCurrency(v, { compact: true });

const DataState = ({ loading, error, onRetry, empty, emptyTitle, children }) => {
  if (loading) return <Skeleton className="h-64 w-full" />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (empty) return <EmptyState title={emptyTitle || 'No data available'} description="Data will appear once activity is recorded." />;
  return children;
};

const SalesSection = () => {
  const [days, setDays] = useState(30);
  const sales = useFetch(() => reportService.sales({ days }), [days]);
  const topProducts = useFetch(() => reportService.topProducts({ limit: 10 }), []);
  const categories = useFetch(() => reportService.categories(), []);
  const orderStatus = useFetch(() => reportService.orderStatus(), []);
  const payments = useFetch(() => reportService.payments(), []);

  const salesData = sales.data?.data || [];
  const top = topProducts.data?.data || [];
  const catData = (categories.data?.data || []).map((c) => ({ name: titleCase(c._id), value: Math.round(c.revenue || 0) }));
  const statusData = (orderStatus.data?.data || []).map((s) => ({ name: titleCase(s._id), count: s.count }));
  const payData = (payments.data?.data || []).map((p) => ({ name: titleCase(p._id), count: p.count, revenue: Math.round(p.revenue || 0) }));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Sales over time"
          subtitle="Revenue trend for the selected period"
          icon={TrendingUp}
          action={
            <div className="w-44">
              <Select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Select period">
                {[7, 14, 30, 90].map((d) => (
                  <option key={d} value={d}>Last {d} days</option>
                ))}
              </Select>
            </div>
          }
        />
        <div className="p-5">
          <DataState loading={sales.loading} error={sales.error} onRetry={sales.refresh} empty={!salesData.length} emptyTitle="No sales in this period">
            <AreaTrend data={salesData} xKey="date" yKey="revenue" formatter={money} height={280} />
          </DataState>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Category revenue" subtitle="Revenue share by category" icon={BarChart3} />
          <div className="p-5">
            <DataState loading={categories.loading} error={categories.error} onRetry={categories.refresh} empty={!catData.length}>
              <DonutChart data={catData} height={280} />
            </DataState>
          </div>
        </Card>
        <Card>
          <CardHeader title="Order status" subtitle="Orders by current status" icon={ShoppingBag} />
          <div className="p-5">
            <DataState loading={orderStatus.loading} error={orderStatus.error} onRetry={orderStatus.refresh} empty={!statusData.length}>
              <BarsChart data={statusData} xKey="name" yKey="count" vertical height={280} />
            </DataState>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Payment methods" subtitle="Orders and revenue by payment method" icon={IndianRupee} />
        <div className="p-5">
          <DataState loading={payments.loading} error={payments.error} onRetry={payments.refresh} empty={!payData.length}>
            <MultiBarsChart
              data={payData}
              xKey="name"
              bars={[{ key: 'count', name: 'Orders', color: CHART_COLORS[0] }, { key: 'revenue', name: 'Revenue', color: CHART_COLORS[1] }]}
              height={280}
            />
          </DataState>
        </div>
      </Card>

      <Card>
        <CardHeader title="Top products" subtitle="Best performers by revenue" icon={Package} />
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Brand</th>
                <th>Category</th>
                <th className="text-right">Units sold</th>
                <th className="text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topProducts.loading ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">Loading…</td></tr>
              ) : top.length ? (
                top.map((p) => (
                  <tr key={p._id}>
                    <td className="font-medium text-slate-800">{p.name}</td>
                    <td className="text-slate-500">{p.brand || '—'}</td>
                    <td className="text-slate-500">{titleCase(p.category || '—')}</td>
                    <td className="text-right tabular-nums text-slate-600">{formatNumber(p.unitsSold)}</td>
                    <td className="text-right font-semibold tabular-nums text-slate-800">{formatCurrency(p.revenue)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">No product sales recorded.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

const InventorySection = () => {
  const inventory = useFetch(() => reportService.inventory(), []);
  const lowStock = useFetch(() => reportService.lowStock(), []);

  const inv = inventory.data?.data || {};
  const low = lowStock.data?.data || [];

  const tiles = [
    { label: 'Total products', value: formatNumber(inv.totalProducts), tone: 'bg-brand-50 text-brand-700' },
    { label: 'Total stock', value: formatNumber(inv.totalStock), tone: 'bg-sky-50 text-sky-700' },
    { label: 'Inventory value', value: formatCurrency(inv.inventoryValue), tone: 'bg-emerald-50 text-emerald-700' },
    { label: 'Out of stock', value: formatNumber(inv.outOfStock), tone: 'bg-rose-50 text-rose-700' },
    { label: 'Low stock', value: formatNumber(inv.lowStock), tone: 'bg-amber-50 text-amber-700' },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Inventory summary" subtitle="Mall-wide stock health" icon={Boxes} />
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-5">
          {inventory.loading
            ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)
            : tiles.map((t) => (
                <div key={t.label} className={`rounded-2xl px-4 py-3 ${t.tone}`}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">{t.label}</p>
                  <p className="mt-1 text-lg font-bold">{t.value}</p>
                </div>
              ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="Low stock products" subtitle="Items at or below their threshold" icon={Package} />
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Shop</th>
                <th className="text-right">Stock</th>
                <th className="text-right">Threshold</th>
              </tr>
            </thead>
            <tbody>
              {lowStock.loading ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">Loading…</td></tr>
              ) : low.length ? (
                low.map((p) => (
                  <tr key={p._id}>
                    <td className="font-medium text-slate-800">{p.name}</td>
                    <td className="text-slate-500">{p.sku || '—'}</td>
                    <td className="text-slate-500">{p.shop?.name || '—'}</td>
                    <td className="text-right">
                      <Badge variant={(p.stock ?? 0) <= 0 ? 'danger' : 'warning'}>{formatNumber(p.stock)}</Badge>
                    </td>
                    <td className="text-right tabular-nums text-slate-500">{formatNumber(p.lowStockThreshold)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">No low stock products.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

const ShopsSection = () => {
  const perf = useFetch(() => reportService.shopPerformance(), []);
  const shops = perf.data?.data || [];

  return (
    <Card>
      <CardHeader title="Shop performance" subtitle="Revenue and volume by shop" icon={Store} />
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Shop</th>
              <th>Category</th>
              <th>Floor</th>
              <th className="text-right">Orders</th>
              <th className="text-right">Units</th>
              <th className="text-right">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {perf.loading ? (
              <tr><td colSpan={6} className="py-8 text-center text-slate-400">Loading…</td></tr>
            ) : perf.error ? (
              <tr><td colSpan={6} className="py-8 text-center text-rose-600">{perf.error}</td></tr>
            ) : shops.length ? (
              shops.map((s) => (
                <tr key={s.shopId || s._id}>
                  <td className="font-medium text-slate-800">{s.name}</td>
                  <td className="text-slate-500">{titleCase(s.category || '—')}</td>
                  <td className="text-slate-500">{s.floor || '—'}</td>
                  <td className="text-right tabular-nums text-slate-600">{formatNumber(s.orders)}</td>
                  <td className="text-right tabular-nums text-slate-600">{formatNumber(s.units)}</td>
                  <td className="text-right font-semibold tabular-nums text-slate-800">{formatCurrency(s.revenue)}</td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={6} className="py-8 text-center text-slate-400">No shop performance data.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

const CustomersSection = () => {
  const activity = useFetch(() => reportService.customerActivity(), []);
  const customers = activity.data?.data || [];

  return (
    <Card>
      <CardHeader title="Customer activity" subtitle="Orders and spend per customer" icon={Users} />
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Email</th>
              <th className="text-right">Orders</th>
              <th className="text-right">Spent</th>
            </tr>
          </thead>
          <tbody>
            {activity.loading ? (
              <tr><td colSpan={4} className="py-8 text-center text-slate-400">Loading…</td></tr>
            ) : activity.error ? (
              <tr><td colSpan={4} className="py-8 text-center text-rose-600">{activity.error}</td></tr>
            ) : customers.length ? (
              customers.map((c) => (
                <tr key={c.customerId || c._id}>
                  <td className="font-medium text-slate-800">{c.name}</td>
                  <td className="text-slate-500">{c.email}</td>
                  <td className="text-right tabular-nums text-slate-600">{formatNumber(c.orders)}</td>
                  <td className="text-right font-semibold tabular-nums text-slate-800">{formatCurrency(c.spent)}</td>
                </tr>
              ))
            ) : (
              <tr><td colSpan={4} className="py-8 text-center text-slate-400">No customer activity data.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

const AdminReports = () => {
  const [tab, setTab] = useState('sales');

  const tabs = [
    { key: 'sales', label: 'Sales', icon: TrendingUp },
    { key: 'inventory', label: 'Inventory', icon: Boxes },
    { key: 'shops', label: 'Shops', icon: Store },
    { key: 'customers', label: 'Customers', icon: Users },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Reports" subtitle="Deep analytics across sales, inventory, shops and customers." icon={BarChart3} />
      <Tabs tabs={tabs} active={tab} onChange={setTab} />
      {tab === 'sales' ? <SalesSection /> : null}
      {tab === 'inventory' ? <InventorySection /> : null}
      {tab === 'shops' ? <ShopsSection /> : null}
      {tab === 'customers' ? <CustomersSection /> : null}
    </div>
  );
};

export default AdminReports;
