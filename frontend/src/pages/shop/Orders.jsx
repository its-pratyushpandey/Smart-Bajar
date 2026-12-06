import { useState } from 'react';
import { ShoppingBag, Eye, Truck, Save } from 'lucide-react';
import { PageHeader } from '../../components/common/index.jsx';
import {
  Button,
  Card,
  StatusBadge,
  Badge,
  Tabs,
  Select,
  Textarea,
  Modal,
  Pagination,
  TableSkeleton,
  EmptyState,
  ErrorState,
} from '../../components/ui/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { orderService } from '../../lib/services.js';
import { ORDER_STATUSES } from '../../lib/constants.js';
import { formatCurrency, formatNumber, formatDateTime, titleCase } from '../../lib/utils.js';

const LIMIT = 10;
const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered'];

const statusTabs = [{ key: '', label: 'All' }, ...ORDER_STATUSES.map((s) => ({ key: s, label: titleCase(s) }))];

const nextStatuses = (status) => {
  const idx = FLOW.indexOf(status);
  if (idx === -1) return [];
  return FLOW.slice(idx + 1);
};

const itemCount = (order) => (order.items || []).reduce((sum, i) => sum + (i.quantity || 0), 0);

export default function ShopOrders() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  const [statusTarget, setStatusTarget] = useState(null);
  const [itemsTarget, setItemsTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');
  const [saving, savingAction] = useAsyncAction();

  const { data, loading, error, refresh } = useFetch(
    () => orderService.shopOrders({ page, limit: LIMIT, status: status || undefined }),
    [page, status]
  );

  const orders = data?.data || [];
  const pagination = data?.pagination;

  const openStatus = (order) => {
    const options = nextStatuses(order.status);
    setStatusTarget(order);
    setNextStatus(options[0] || '');
    setNote('');
  };

  const updateStatus = async () => {
    if (!nextStatus) {
      toast.error('Select a status', 'Choose the next status for this order.');
      return;
    }
    await saving(async () => {
      await orderService.updateStatus(statusTarget._id, nextStatus, note.trim());
      toast.success('Order updated', `Marked as ${titleCase(nextStatus)}.`);
      setStatusTarget(null);
      await refresh();
    }).catch((err) => toast.error('Update failed', err?.message || savingAction.error));
  };

  const currentOptions = statusTarget ? nextStatuses(statusTarget.status) : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Orders" subtitle="Track and fulfil customer orders" icon={ShoppingBag} />

      <Tabs
        tabs={statusTabs}
        active={status}
        onChange={(key) => { setStatus(key); setPage(1); }}
      />

      <Card>
        {loading ? (
          <div className="p-5"><TableSkeleton rows={6} cols={6} /></div>
        ) : error ? (
          <div className="p-5"><ErrorState message={error} onRetry={refresh} /></div>
        ) : orders.length === 0 ? (
          <div className="p-5"><EmptyState icon={ShoppingBag} title="No orders found" description="Orders placed at your shop will appear here." /></div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th className="text-right">Items</th>
                  <th className="text-right">Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Placed</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const canUpdate = nextStatuses(o.status).length > 0;
                  return (
                    <tr key={o._id}>
                      <td>
                        <p className="font-semibold text-slate-800">{o.orderNumber}</p>
                      </td>
                      <td>
                        <p className="font-medium text-slate-700">{o.customer?.name || '—'}</p>
                        <p className="text-xs text-slate-400">{o.customer?.email}</p>
                      </td>
                      <td className="text-right tabular-nums">{formatNumber(itemCount(o))}</td>
                      <td className="text-right font-semibold tabular-nums">{formatCurrency(o.grandTotal)}</td>
                      <td>
                        <p className="text-slate-600">{titleCase(o.paymentMethod)}</p>
                        <StatusBadge status={o.paymentStatus} type="payment" />
                      </td>
                      <td><StatusBadge status={o.status} type="order" /></td>
                      <td className="text-xs text-slate-500">{formatDateTime(o.placedAt)}</td>
                      <td>
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" icon={Eye} onClick={() => setItemsTarget(o)} aria-label="View items" />
                          <Button size="sm" variant="secondary" icon={Truck} disabled={!canUpdate} onClick={() => openStatus(o)}>Update</Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination && orders.length ? (
          <div className="border-t border-slate-100 px-5 py-4">
            <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
          </div>
        ) : null}
      </Card>

      <Modal
        open={Boolean(itemsTarget)}
        onClose={() => setItemsTarget(null)}
        title={`Order ${itemsTarget?.orderNumber || ''}`}
        size="lg"
      >
        {itemsTarget ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={itemsTarget.status} type="order" />
              <StatusBadge status={itemsTarget.paymentStatus} type="payment" />
              <Badge variant="neutral">{titleCase(itemsTarget.paymentMethod)}</Badge>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="text-right">Qty</th>
                    <th className="text-right">Price</th>
                    <th className="text-right">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {(itemsTarget.items || []).map((it) => (
                    <tr key={it._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                            {it.image ? <img src={it.image} alt={it.name} className="h-full w-full object-cover" /> : null}
                          </div>
                          <div>
                            <p className="font-medium text-slate-800">{it.name}</p>
                            {it.brand ? <p className="text-xs text-slate-400">{it.brand}</p> : null}
                          </div>
                        </div>
                      </td>
                      <td className="text-right tabular-nums">{it.quantity}</td>
                      <td className="text-right tabular-nums">{formatCurrency(it.price)}</td>
                      <td className="text-right font-semibold tabular-nums">{formatCurrency(it.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="ml-auto w-full max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-500"><span>Subtotal</span><span className="tabular-nums">{formatCurrency(itemsTarget.subtotal)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Tax</span><span className="tabular-nums">{formatCurrency(itemsTarget.taxTotal)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Shipping</span><span className="tabular-nums">{formatCurrency(itemsTarget.shippingFee)}</span></div>
              <div className="flex justify-between border-t border-slate-100 pt-1.5 font-semibold text-slate-800"><span>Grand total</span><span className="tabular-nums">{formatCurrency(itemsTarget.grandTotal)}</span></div>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title="Update order status"
        footer={<><Button variant="secondary" onClick={() => setStatusTarget(null)}>Cancel</Button><Button icon={Save} loading={saving} disabled={!currentOptions.length} onClick={updateStatus}>Update status</Button></>}
      >
        {statusTarget ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Current:</span>
              <StatusBadge status={statusTarget.status} type="order" />
            </div>
            {currentOptions.length ? (
              <>
                <Select label="Next status" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                  {currentOptions.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
                </Select>
                <Textarea label="Note (optional)" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for the customer…" />
              </>
            ) : (
              <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-sm text-slate-500">This order has reached its final status.</p>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
