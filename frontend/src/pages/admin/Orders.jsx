import { useEffect, useState } from 'react';
import { ShoppingBag, Eye, RefreshCw } from 'lucide-react';
import {
  Button, Card, Badge, StatusBadge, Textarea, Select, SearchInput,
  TableSkeleton, ErrorState, EmptyState, Modal, Pagination, Tabs,
} from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { orderService, shopService } from '../../lib/services.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency, formatDateTime, titleCase } from '../../lib/utils.js';
import { ORDER_STATUSES } from '../../lib/constants.js';

const LIMIT = 10;
const ORDER_FLOW = ['confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];

const nextStatuses = (current) => {
  const idx = ORDER_FLOW.indexOf(current);
  if (idx === -1) return ORDER_FLOW;
  return ORDER_FLOW.slice(idx + 1);
};

const renderAddress = (address) => {
  if (!address) return <span className="text-slate-400">No address on file.</span>;
  if (typeof address === 'string') return <span>{address}</span>;
  const parts = [address.line1, address.line2, address.area, address.city, address.state, address.postalCode || address.pincode, address.country];
  return <span>{parts.filter(Boolean).join(', ') || '—'}</span>;
};

const AdminOrders = () => {
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [shopFilter, setShopFilter] = useState('');

  const [statusTarget, setStatusTarget] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');
  const [detail, setDetail] = useState(null);

  const [save, { loading: saving }] = useAsyncAction();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 400);
    return () => clearTimeout(t);
  }, [q]);

  const list = useFetch(
    () => orderService.allOrders({ page, limit: LIMIT, status: status === 'all' ? undefined : status, q: debouncedQ || undefined, shop: shopFilter || undefined }),
    [page, status, debouncedQ, shopFilter]
  );
  const shopFetch = useFetch(() => shopService.list({ limit: 100 }), []);
  const shops = shopFetch.data?.data || [];

  const orders = list.data?.data || [];
  const pagination = list.data?.pagination || {};

  const tabs = [{ key: 'all', label: 'All' }, ...ORDER_STATUSES.map((s) => ({ key: s, label: titleCase(s) }))];

  const openUpdate = (order) => {
    const options = nextStatuses(order.status);
    setStatusTarget(order);
    setNewStatus(options[0] || '');
    setNote('');
  };

  const submitUpdate = async () => {
    if (!newStatus) {
      toast.error('No status selected', 'This order has no further transitions available.');
      return;
    }
    try {
      await save(() => orderService.updateStatus(statusTarget._id, newStatus, note || undefined));
      toast.success('Order updated', `Status set to ${titleCase(newStatus)}.`);
      setStatusTarget(null);
      list.refresh();
    } catch (err) {
      toast.error('Update failed', err?.message);
    }
  };

  const options = statusTarget ? nextStatuses(statusTarget.status) : [];

  return (
    <div className="space-y-5">
      <PageHeader title="Orders" subtitle="Track and progress orders across all shops." icon={ShoppingBag} />

      <Card className="space-y-4 p-4">
        <Tabs tabs={tabs} active={status} onChange={(k) => { setStatus(k); setPage(1); }} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search order number…" />
          <Select value={shopFilter} onChange={(e) => { setShopFilter(e.target.value); setPage(1); }} aria-label="Filter by shop">
            <option value="">All shops</option>
            {shops.map((s) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </Select>
          <div className="flex items-center justify-end sm:col-span-2">
            <span className="text-xs text-slate-400">{pagination.total ?? orders.length} orders</span>
          </div>
        </div>
      </Card>

      {list.loading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !orders.length ? (
        <EmptyState icon={ShoppingBag} title="No orders found" description="Orders will appear here as customers check out." />
      ) : (
        <Card className="overflow-hidden">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th className="text-center">Items</th>
                  <th className="text-right">Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Placed</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td className="whitespace-nowrap font-semibold text-slate-800">{o.orderNumber}</td>
                    <td>
                      <div className="min-w-0 max-w-[180px]">
                        <p className="truncate text-sm text-slate-700">{o.customer?.name || '—'}</p>
                        <p className="truncate text-xs text-slate-400">{o.customer?.email}</p>
                      </div>
                    </td>
                    <td className="text-center tabular-nums text-slate-600">{o.items?.length ?? 0}</td>
                    <td className="text-right font-semibold tabular-nums text-slate-800">{formatCurrency(o.grandTotal)}</td>
                    <td><StatusBadge status={o.paymentStatus} type="payment" /></td>
                    <td><StatusBadge status={o.status} type="order" /></td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(o.placedAt)}</td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setDetail(o)}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
                          title="View details"
                        >
                          <Eye size={15} />
                        </button>
                        {nextStatuses(o.status).length ? (
                          <button
                            type="button"
                            onClick={() => openUpdate(o)}
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
                            title="Update status"
                          >
                            <RefreshCw size={15} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Pagination page={pagination.page || page} pages={pagination.pages || 0} onChange={setPage} />

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title={`Update status · ${statusTarget?.orderNumber || ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setStatusTarget(null)}>Cancel</Button>
            <Button loading={saving} onClick={submitUpdate} disabled={!newStatus}>Update status</Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-500">
            Current status: <StatusBadge status={statusTarget?.status} type="order" />
          </p>
          <Select label="New status" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
            {options.length ? (
              options.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)
            ) : (
              <option value="">No transitions available</option>
            )}
          </Select>
          <Textarea label="Note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note added to the order timeline…" />
        </div>
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={`Order ${detail?.orderNumber || ''}`}
        size="lg"
      >
        {detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={detail.status} type="order" />
              <StatusBadge status={detail.paymentStatus} type="payment" />
              <Badge variant="neutral">{titleCase(detail.paymentMethod || 'unknown')}</Badge>
              <span className="text-xs text-slate-400">{formatDateTime(detail.placedAt)}</span>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Customer</p>
              <p className="text-sm text-slate-700">{detail.customer?.name || '—'}</p>
              <p className="text-xs text-slate-400">{detail.customer?.email}</p>
              <p className="mt-2 text-xs text-slate-500">{renderAddress(detail.address || detail.shippingAddress)}</p>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Items</p>
              <div className="table-wrap rounded-xl border border-slate-200">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th className="text-center">Qty</th>
                      <th className="text-right">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detail.items || []).map((it, i) => (
                      <tr key={i}>
                        <td className="text-slate-700">{it.name || it.product?.name || 'Item'}</td>
                        <td className="text-center tabular-nums">{it.quantity ?? it.qty ?? 1}</td>
                        <td className="text-right tabular-nums">{formatCurrency(it.price ?? it.unitPrice ?? 0)}</td>
                      </tr>
                    ))}
                    {!detail.items?.length ? (
                      <tr>
                        <td colSpan={3} className="text-center text-slate-400">No items.</td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="tabular-nums text-slate-700">{formatCurrency(detail.subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Tax</dt><dd className="tabular-nums text-slate-700">{formatCurrency(detail.taxTotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Shipping</dt><dd className="tabular-nums text-slate-700">{formatCurrency(detail.shippingFee)}</dd></div>
                <div className="flex justify-between border-t border-slate-200 pt-2"><dt className="font-semibold text-slate-700">Grand total</dt><dd className="font-bold tabular-nums text-slate-900">{formatCurrency(detail.grandTotal)}</dd></div>
              </dl>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default AdminOrders;
