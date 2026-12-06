import { useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Package, MapPin, Wallet, XCircle, Undo2, Printer, Check, Circle, Truck, ArrowLeft, Receipt } from 'lucide-react';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { orderService, returnService } from '../../lib/services.js';
import { useToast } from '../../context/ToastContext.jsx';
import { cn, formatCurrency, formatDate, formatDateTime, titleCase } from '../../lib/utils.js';
import { Button, Card, CardHeader, Badge, StatusBadge, Modal, Textarea, Select, Input, Skeleton, EmptyState, ErrorState } from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { RETURN_REASONS } from '../../lib/constants.js';

const RETURN_ELIGIBLE = ['delivered', 'shipped', 'out_for_delivery'];
const CAN_CANCEL = ['pending', 'confirmed'];

const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const { data, loading, error, refresh } = useFetch(() => orderService.get(id), [id]);
  const timelineRes = useFetch(() => orderService.timeline(id), [id]);

  const order = data?.data;
  const timeline = timelineRes.data?.data;

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [returnOpen, setReturnOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [returnForm, setReturnForm] = useState({ orderItemId: '', quantity: 1, reason: RETURN_REASONS[0], description: '' });

  const [cancel, { loading: cancelling }] = useAsyncAction();
  const [createReturn, { loading: returning }] = useAsyncAction();

  const flow = timeline?.flow || [];
  const historyMap = useMemo(() => {
    const map = {};
    (timeline?.history || []).forEach((h) => { map[h.status] = h; });
    return map;
  }, [timeline]);

  const stepStatus = (s) => (typeof s === 'string' ? s : s.status);
  const stepLabel = (s) => (typeof s === 'string' ? titleCase(s) : s.label || titleCase(s.status));
  const currentIndex = flow.findIndex((s) => stepStatus(s) === timeline?.currentStatus);

  const eligibleItems = (order?.items || []).filter((it) => (it.quantity - (it.returnedQuantity || 0)) > 0);

  const openReturn = () => {
    const first = eligibleItems[0];
    setReturnForm({
      orderItemId: first?._id || first?.id || '',
      quantity: 1,
      reason: RETURN_REASONS[0],
      description: '',
    });
    setReturnOpen(true);
  };

  const submitCancel = async () => {
    try {
      await cancel(() => orderService.cancel(id, cancelReason));
      toast.success('Order cancelled', 'Your order has been cancelled.');
      setCancelOpen(false);
      refresh();
      timelineRes.refresh();
    } catch (err) {
      toast.error('Could not cancel order', err?.message);
    }
  };

  const submitReturn = async () => {
    const item = eligibleItems.find((it) => (it._id || it.id) === returnForm.orderItemId);
    if (!item) {
      toast.warning('Select an item to return');
      return;
    }
    try {
      await createReturn(() => returnService.create({
        orderId: order._id || order.id,
        orderItemId: item._id || item.id,
        productId: item.product?._id || item.product,
        quantity: Number(returnForm.quantity) || 1,
        reason: returnForm.reason,
        description: returnForm.description,
      }));
      toast.success('Return requested', 'We will review your return request shortly.');
      setReturnOpen(false);
      navigate('/customer/returns');
    } catch (err) {
      toast.error('Could not raise return', err?.message);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-full" />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (error) return <ErrorState message={error} onRetry={refresh} />;

  if (!order) {
    return (
      <EmptyState
        icon={Package}
        title="Order not found"
        description="We could not find this order."
        action={<Link to="/customer/orders" className="btn-primary btn-sm">Back to orders</Link>}
      />
    );
  }

  const items = order.items || [];

  return (
    <div className="space-y-6">
      <Link to="/customer/orders" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600">
        <ArrowLeft size={15} /> Back to orders
      </Link>

      <PageHeader
        title={order.orderNumber}
        subtitle={`Placed ${formatDate(order.placedAt)}`}
        icon={Package}
        action={
          <>
            <Button variant="secondary" size="sm" icon={Printer} onClick={() => setInvoiceOpen(true)}>Invoice</Button>
            {RETURN_ELIGIBLE.includes(order.status) && eligibleItems.length ? (
              <Button variant="secondary" size="sm" icon={Undo2} onClick={openReturn}>Raise return</Button>
            ) : null}
            {CAN_CANCEL.includes(order.status) ? (
              <Button variant="danger" size="sm" icon={XCircle} onClick={() => setCancelOpen(true)}>Cancel order</Button>
            ) : null}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={order.status} />
        <StatusBadge status={order.paymentStatus} type="payment" />
        {order.estimatedDelivery && order.status !== 'delivered' ? (
          <Badge variant="info">Est. delivery {formatDate(order.estimatedDelivery)}</Badge>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Items */}
          <Card>
            <CardHeader title="Items" subtitle={`${order.itemCount ?? items.length} item${(order.itemCount ?? items.length) > 1 ? 's' : ''} in this order`} icon={Package} />
            <div className="divide-y divide-slate-100">
              {items.map((it) => {
                const pid = it.product?._id || it.product;
                const name = it.name || it.product?.name;
                const image = it.image || it.product?.images?.[0];
                return (
                  <div key={it._id || it.id} className="flex items-center gap-4 p-5">
                    <Link to={pid ? `/customer/products/${pid}` : '/customer/catalog'} className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                      {image ? <img src={image} alt={name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-lg font-bold text-slate-300">{(name || 'P')[0]}</div>}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-slate-800">{name}</p>
                      <p className="text-xs text-slate-400">{it.brand}{it.shop?.name ? ` · ${it.shop.name}` : ''}</p>
                      <p className="mt-0.5 text-xs text-slate-500">Qty {it.quantity}{it.returnedQuantity ? ` · ${it.returnedQuantity} returned` : ''}</p>
                    </div>
                    <span className="text-sm font-bold text-slate-900 tabular-nums">{formatCurrency(it.lineTotal)}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader title="Order timeline" subtitle="Track the progress of your order" icon={Truck} />
            <div className="p-5">
              {flow.length ? (
                <ol className="space-y-0">
                  {flow.map((s, i) => {
                    const statusKey = stepStatus(s);
                    const done = currentIndex >= 0 && i <= currentIndex;
                    const hist = historyMap[statusKey];
                    return (
                      <li key={statusKey || i} className="flex gap-3.5">
                        <div className="flex flex-col items-center">
                          <span className={cn('flex h-8 w-8 items-center justify-center rounded-full', done ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400')}>
                            {done ? <Check size={15} /> : <Circle size={12} />}
                          </span>
                          {i < flow.length - 1 ? <span className={cn('my-1 w-0.5 flex-1', done ? 'bg-brand-400' : 'bg-slate-200')} style={{ minHeight: 28 }} /> : null}
                        </div>
                        <div className="pb-5">
                          <p className={cn('text-sm font-semibold', done ? 'text-slate-800' : 'text-slate-400')}>{stepLabel(s)}</p>
                          {hist?.note ? <p className="text-xs text-slate-500">{hist.note}</p> : null}
                          {hist?.at ? <p className="text-xs text-slate-400">{formatDateTime(hist.at)}</p> : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="text-sm text-slate-400">No timeline information available.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Money breakdown */}
          <Card>
            <CardHeader title="Payment summary" icon={Wallet} />
            <div className="space-y-2.5 p-5">
              <Row label="Subtotal" value={formatCurrency(order.subtotal)} />
              {order.discountTotal > 0 ? <Row label="Product discount" value={`-${formatCurrency(order.discountTotal)}`} tone="text-emerald-600" /> : null}
              {order.couponDiscount > 0 ? <Row label="Coupon" value={`-${formatCurrency(order.couponDiscount)}`} tone="text-emerald-600" /> : null}
              {order.loyaltyDiscount > 0 ? <Row label="Loyalty discount" value={`-${formatCurrency(order.loyaltyDiscount)}`} tone="text-emerald-600" /> : null}
              {order.taxTotal > 0 ? <Row label="Tax" value={formatCurrency(order.taxTotal)} /> : null}
              {order.shippingFee > 0 ? <Row label="Shipping" value={formatCurrency(order.shippingFee)} /> : null}
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-sm font-semibold text-slate-800">Grand total</span>
                <span className="text-lg font-black text-slate-900 tabular-nums">{formatCurrency(order.grandTotal)}</span>
              </div>
            </div>
          </Card>

          {/* Payment method */}
          <Card>
            <CardHeader title="Payment" icon={Receipt} />
            <div className="space-y-2.5 p-5 text-sm">
              <Row label="Method" value={titleCase(order.paymentMethod || '—')} />
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <StatusBadge status={order.paymentStatus} type="payment" />
              </div>
              {order.couponCode ? <Row label="Coupon code" value={order.couponCode} /> : null}
              {order.loyaltyRedeemedPoints > 0 ? <Row label="Points redeemed" value={order.loyaltyRedeemedPoints} /> : null}
              {order.loyaltyPointsEarned > 0 ? <Row label="Points earned" value={`+${order.loyaltyPointsEarned}`} tone="text-emerald-600" /> : null}
            </div>
          </Card>

          {/* Shipping address */}
          <Card>
            <CardHeader title="Delivery address" icon={MapPin} />
            <div className="p-5 text-sm leading-relaxed text-slate-600">
              {order.shippingAddress ? (
                <>
                  <p className="font-semibold text-slate-800">{order.shippingAddress.label || order.shippingAddress.name || 'Delivery'}</p>
                  <p className="mt-1">
                    {order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}<br />
                    {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}<br />
                    {order.shippingAddress.phone}
                  </p>
                </>
              ) : <p className="text-slate-400">No address on record.</p>}
            </div>
          </Card>
        </div>
      </div>

      {/* Cancel modal */}
      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel order"
        footer={<><Button variant="secondary" onClick={() => setCancelOpen(false)}>Keep order</Button><Button variant="danger" loading={cancelling} onClick={submitCancel}>Cancel order</Button></>}
      >
        <p className="text-sm text-slate-600">Please tell us why you want to cancel this order. This action cannot be undone.</p>
        <Textarea className="mt-3" label="Reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Reason for cancellation" />
      </Modal>

      {/* Return modal */}
      <Modal
        open={returnOpen}
        onClose={() => setReturnOpen(false)}
        title="Raise a return"
        footer={<><Button variant="secondary" onClick={() => setReturnOpen(false)}>Cancel</Button><Button loading={returning} onClick={submitReturn}>Submit request</Button></>}
      >
        <div className="space-y-4">
          <Select label="Item" value={returnForm.orderItemId} onChange={(e) => setReturnForm({ ...returnForm, orderItemId: e.target.value })}>
            {eligibleItems.map((it) => (
              <option key={it._id || it.id} value={it._id || it.id}>
                {it.name || it.product?.name} (max {it.quantity - (it.returnedQuantity || 0)})
              </option>
            ))}
          </Select>
          <Input
            label="Quantity"
            type="number"
            min="1"
            value={returnForm.quantity}
            onChange={(e) => setReturnForm({ ...returnForm, quantity: e.target.value })}
          />
          <Select label="Reason" value={returnForm.reason} onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })}>
            {RETURN_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
          <Textarea label="Description" value={returnForm.description} onChange={(e) => setReturnForm({ ...returnForm, description: e.target.value })} placeholder="Add more details about the issue" />
        </div>
      </Modal>

      {/* Invoice modal */}
      <Modal
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
        title="Invoice"
        size="lg"
        footer={<><Button variant="secondary" onClick={() => setInvoiceOpen(false)}>Close</Button><Button icon={Printer} onClick={() => window.print()}>Print</Button></>}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-lg font-black text-slate-900">Smart Mall</p>
              <p className="text-xs text-slate-500">Tax Invoice</p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p className="font-semibold text-slate-700">{order.orderNumber}</p>
              <p>{formatDate(order.placedAt)}</p>
            </div>
          </div>
          <div className="table-wrap rounded-2xl border border-slate-200">
            <table className="table">
              <thead>
                <tr><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it._id || it.id}>
                    <td className="font-medium text-slate-800">{it.name || it.product?.name}</td>
                    <td className="tabular-nums">{it.quantity}</td>
                    <td className="tabular-nums">{formatCurrency(it.price)}</td>
                    <td className="tabular-nums">{formatCurrency(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ml-auto w-full max-w-xs space-y-1.5 text-sm">
            <Row label="Subtotal" value={formatCurrency(order.subtotal)} />
            {order.taxTotal > 0 ? <Row label="Tax" value={formatCurrency(order.taxTotal)} /> : null}
            {order.shippingFee > 0 ? <Row label="Shipping" value={formatCurrency(order.shippingFee)} /> : null}
            <Row label="Grand total" value={formatCurrency(order.grandTotal)} />
          </div>
        </div>
      </Modal>
    </div>
  );
};

const Row = ({ label, value, tone = 'text-slate-800' }) => (
  <div className="flex items-center justify-between">
    <span className="text-slate-500">{label}</span>
    <span className={cn('font-semibold tabular-nums', tone)}>{value}</span>
  </div>
);

export default OrderDetail;
