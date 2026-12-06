import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, AlertTriangle, PackageX, IndianRupee, Package, Sparkles, Check, RotateCcw } from 'lucide-react';
import { PageHeader, KpiCard, ViewAllLink } from '../../components/common/index.jsx';
import {
  Card,
  CardHeader,
  Button,
  Badge,
  Progress,
  Pagination,
  TableSkeleton,
  EmptyState,
  ErrorState,
} from '../../components/ui/index.jsx';
import { useFetch } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { productService, reportService, shopService } from '../../lib/services.js';
import { formatCurrency, formatNumber } from '../../lib/utils.js';

const LIMIT = 10;

const stockTone = (p) => {
  const stock = p.stock ?? 0;
  const threshold = p.lowStockThreshold ?? 10;
  if (stock <= 0) return 'bg-rose-500';
  if (stock <= threshold) return 'bg-amber-500';
  return 'bg-emerald-500';
};

export default function ShopInventory() {
  const toast = useToast();
  const [page, setPage] = useState(1);

  const { data: shopData } = useFetch(() => shopService.mine(), []);
  const shopId = shopData?.data?._id;

  const { data: summaryData, loading: summaryLoading, error: summaryError, refresh: refreshSummary } = useFetch(() => reportService.inventory(), []);
  const { data: lowStockData, loading: lowLoading, refresh: refreshLow } = useFetch(
    () => productService.lowStock({ shop: shopId }),
    [shopId]
  );
  const { data, loading, error, refresh, setData } = useFetch(
    () => productService.list({ mine: 'true', status: 'all', sort: 'stock', page, limit: LIMIT }),
    [page]
  );

  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const summary = summaryData?.data || {};
  const lowStock = lowStockData?.data || [];
  const products = data?.data || [];
  const pagination = data?.pagination;

  const setDraft = (id, value) => setDrafts((d) => ({ ...d, [id]: value }));

  const saveStock = async (p) => {
    const raw = drafts[p._id];
    if (raw === undefined || raw === '' || Number.isNaN(Number(raw))) return;
    const next = Math.max(0, Math.floor(Number(raw)));
    if (next === p.stock) {
      setDrafts((d) => { const n = { ...d }; delete n[p._id]; return n; });
      return;
    }
    setSavingId(p._id);
    try {
      await productService.update(p._id, { stock: next });
      setData((prev) => (prev ? { ...prev, data: prev.data.map((x) => (x._id === p._id ? { ...x, stock: next } : x)) } : prev));
      setDrafts((d) => { const n = { ...d }; delete n[p._id]; return n; });
      toast.success('Stock updated', `"${p.name}" now has ${next} units.`);
      refreshLow();
      refreshSummary();
    } catch (err) {
      toast.error('Update failed', err?.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        subtitle="Monitor stock levels and restock quickly"
        action={<Link to="/shop/ai"><Button variant="secondary" icon={Sparkles}>Inventory Insights</Button></Link>}
      />

      {summaryLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="card p-5"><div className="skeleton h-16" /></div>)}
        </div>
      ) : summaryError ? (
        <ErrorState message={summaryError} onRetry={refreshSummary} />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          <KpiCard label="Total products" value={formatNumber(summary.totalProducts)} icon={Package} tone="brand" />
          <KpiCard label="Units in stock" value={formatNumber(summary.totalStock)} icon={Boxes} tone="info" />
          <KpiCard label="Inventory value" value={formatCurrency(summary.inventoryValue, { compact: true })} icon={IndianRupee} tone="accent" />
          <KpiCard label="Low stock" value={formatNumber(summary.lowStock)} icon={AlertTriangle} tone="warning" />
          <KpiCard label="Out of stock" value={formatNumber(summary.outOfStock)} icon={PackageX} tone="danger" />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Restock priority" subtitle="Lowest stock first" icon={AlertTriangle} action={<ViewAllLink to="/shop/products" label="Products" />} />
          <div className="space-y-2 p-5">
            {lowLoading ? (
              <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
            ) : lowStock.length ? (
              lowStock.slice(0, 6).map((p) => (
                <div key={p._id} className="rounded-xl border border-slate-200 px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                    <Badge variant={(p.stock ?? 0) <= 0 ? 'danger' : 'warning'}>{p.stock ?? 0} left</Badge>
                  </div>
                  <Progress value={p.stock ?? 0} max={Math.max((p.lowStockThreshold ?? 10) * 3, p.stock ?? 0, 1)} color={stockTone(p)} className="mt-2" />
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No low-stock products. Everything looks healthy.</p>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Inventory list" subtitle="Edit stock levels inline" icon={Boxes} />
          {loading ? (
            <div className="p-5"><TableSkeleton rows={6} cols={4} /></div>
          ) : error ? (
            <div className="p-5"><ErrorState message={error} onRetry={refresh} /></div>
          ) : products.length === 0 ? (
            <div className="p-5"><EmptyState icon={Boxes} title="No inventory yet" description="Add products to start tracking stock." /></div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="w-52">Stock level</th>
                    <th className="text-right">Update stock</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const draft = drafts[p._id];
                    const dirty = draft !== undefined && String(draft) !== String(p.stock ?? 0);
                    return (
                      <tr key={p._id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                              {p.images?.[0] ? (
                                <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-sm font-bold text-slate-300">{(p.name || 'P')[0]}</div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-800">{p.name}</p>
                              <p className="text-xs text-slate-400">{p.category} · threshold {p.lowStockThreshold ?? 10}</p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="w-10 text-right tabular-nums text-slate-700">{p.stock ?? 0}</span>
                            <Progress
                              value={p.stock ?? 0}
                              max={Math.max((p.lowStockThreshold ?? 10) * 3, p.stock ?? 0, 1)}
                              color={stockTone(p)}
                              className="flex-1"
                            />
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-2">
                            <input
                              type="number"
                              min="0"
                              className="input w-24 py-1.5 text-sm tabular-nums"
                              value={draft ?? p.stock ?? 0}
                              onChange={(e) => setDraft(p._id, e.target.value)}
                            />
                            {dirty ? (
                              <>
                                <Button size="sm" icon={Check} loading={savingId === p._id} onClick={() => saveStock(p)}>Save</Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  icon={RotateCcw}
                                  onClick={() => setDrafts((d) => { const n = { ...d }; delete n[p._id]; return n; })}
                                />
                              </>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {pagination && products.length ? (
            <div className="border-t border-slate-100 px-5 py-4">
              <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
