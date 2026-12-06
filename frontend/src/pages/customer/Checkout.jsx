import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { MapPin, Plus, ShoppingCart, Gift, ShieldCheck, Wallet, Check } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { orderService, authService, loyaltyService } from '../../lib/services.js';
import { cn, formatCurrency, formatNumber } from '../../lib/utils.js';
import { Button, Card, CardHeader, Input, Textarea, Modal, Skeleton, EmptyState } from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { PAYMENT_METHODS } from '../../lib/constants.js';

const EMPTY_ADDR = { label: 'Home', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', phone: '', isDefault: false };

const Checkout = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { items, clearCart } = useCart();
  const { user, updateUser } = useAuth();

  const addresses = user?.addresses || [];
  const [addressId, setAddressId] = useState(() => (addresses.find((a) => a.isDefault) || addresses[0])?._id || '');
  const [payment, setPayment] = useState(PAYMENT_METHODS[0].value);
  const [points, setPoints] = useState(0);
  const [notes, setNotes] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR);
  const [savingAddr, setSavingAddr] = useState(false);

  const signature = items.map((i) => `${i.product._id}:${i.quantity}`).join('|');

  const preview = useFetch(
    () => (items.length
      ? orderService.preview({ items: items.map((i) => ({ product: i.product._id, quantity: i.quantity })), loyaltyPointsToRedeem: Number(points) || 0, shippingFee: 0 })
      : Promise.resolve(null)),
    [signature, points]
  );
  const previewData = preview.data?.data;
  const availablePoints = previewData?.availablePoints ?? 0;

  const valueRes = useFetch(() => loyaltyService.value(), []);
  const pointsPerUnit = valueRes.data?.data?.pointsPerUnit;
  const pointsValue = pointsPerUnit ? (Number(points) || 0) / pointsPerUnit : previewData?.loyaltyDiscount || 0;

  const [place, { loading: placing }] = useAsyncAction();

  const maxRedeemable = useMemo(() => Math.min(availablePoints, previewData?.maxRedeemablePoints ?? availablePoints), [availablePoints, previewData]);

  const saveAddress = async () => {
    if (!addrForm.line1.trim() || !addrForm.city.trim()) {
      toast.warning('Missing details', 'Address line 1 and city are required.');
      return;
    }
    setSavingAddr(true);
    try {
      await authService.addAddress(addrForm);
      const res = await authService.me();
      updateUser(res.data.user);
      setAddrForm(EMPTY_ADDR);
      setAddOpen(false);
      toast.success('Address added');
    } catch (err) {
      toast.error('Could not add address', err?.message);
    } finally {
      setSavingAddr(false);
    }
  };

  const submit = async () => {
    const address = addresses.find((a) => a._id === addressId) || addresses[0];
    if (!address) {
      toast.warning('Add a delivery address first');
      return;
    }
    try {
      const res = await place(() => orderService.place({
        items: items.map((i) => ({ product: i.product._id, quantity: i.quantity })),
        shippingAddress: address,
        paymentMethod: payment,
        loyaltyPointsToRedeem: Number(points) || 0,
        shippingFee: 0,
        notes,
      }));
      const order = res.data;
      clearCart();
      toast.success('Order placed', `Order ${order?.orderNumber || ''} confirmed.`);
      navigate(`/customer/orders/${order?._id || order?.id}`);
    } catch (err) {
      toast.error('Order could not be placed', err?.message);
    }
  };

  if (!items.length) return <Navigate to="/customer/cart" replace />;

  return (
    <div className="space-y-6">
      <PageHeader title="Checkout" subtitle="Confirm your delivery and payment details" icon={ShoppingCart} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Shipping */}
          <Card>
            <CardHeader
              title="Delivery address"
              subtitle="Where should we deliver your order?"
              icon={MapPin}
              action={<Button size="sm" variant="secondary" icon={Plus} onClick={() => setAddOpen(true)}>Add new</Button>}
            />
            <div className="p-5">
              {!addresses.length ? (
                <EmptyState
                  icon={MapPin}
                  title="No saved addresses"
                  description="Add a delivery address to continue."
                  action={<Button size="sm" icon={Plus} onClick={() => setAddOpen(true)}>Add address</Button>}
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {addresses.map((a) => (
                    <button
                      key={a._id}
                      type="button"
                      onClick={() => setAddressId(a._id)}
                      className={cn('rounded-2xl border p-4 text-left transition', addressId === a._id ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-200' : 'border-slate-200 hover:border-slate-300')}
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                          <MapPin size={15} className="text-brand-500" /> {a.label}
                        </span>
                        {addressId === a._id ? <Check size={16} className="text-brand-600" /> : null}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-500">
                        {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
                        {a.city}, {a.state} {a.postalCode}<br />
                        {a.phone}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Payment */}
          <Card>
            <CardHeader title="Payment method" subtitle="Choose how you would like to pay" icon={Wallet} />
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setPayment(m.value)}
                  className={cn('flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition', payment === m.value ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-200' : 'border-slate-200 hover:border-slate-300')}
                >
                  <span className="text-sm font-medium text-slate-800">{m.label}</span>
                  {payment === m.value ? <Check size={16} className="text-brand-600" /> : null}
                </button>
              ))}
            </div>
          </Card>

          {/* Loyalty + notes */}
          <Card>
            <CardHeader title="Loyalty & notes" subtitle="Redeem points and add delivery instructions" icon={Gift} />
            <div className="space-y-4 p-5">
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800"><Gift size={15} className="text-brand-600" /> Redeem loyalty points</span>
                  <span className="text-xs text-slate-500">Available: <strong className="tabular-nums text-slate-700">{formatNumber(availablePoints)}</strong></span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    max={maxRedeemable}
                    value={points}
                    onChange={(e) => setPoints(Math.max(0, Math.min(maxRedeemable, Number(e.target.value) || 0)))}
                    className="input w-32"
                  />
                  <Button variant="ghost" size="sm" onClick={() => setPoints(maxRedeemable)} disabled={!maxRedeemable}>Use max</Button>
                  {points > 0 ? <span className="text-xs font-medium text-emerald-600">Saves {formatCurrency(pointsValue)}</span> : null}
                </div>
              </div>

              <Textarea label="Order notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery instructions, landmarks, etc." />
            </div>
          </Card>
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <Card className="lg:sticky lg:top-20">
            <CardHeader title="Order summary" />
            {preview.loading ? (
              <div className="space-y-3 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-5" />)}</div>
            ) : preview.error ? (
              <div className="p-5"><EmptyState title="Could not load summary" description={preview.error} action={<Button size="sm" variant="secondary" onClick={preview.refresh}>Retry</Button>} /></div>
            ) : previewData ? (
              <>
                <div className="max-h-56 space-y-2.5 overflow-y-auto scrollbar-thin p-5">
                  {(previewData.lineItems || []).map((li, i) => (
                    <div key={li.product || i} className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 flex-1 truncate text-slate-600">{li.name} <span className="text-slate-400">× {li.quantity}</span></span>
                      <span className="font-medium text-slate-800 tabular-nums">{formatCurrency(li.lineTotal)}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2.5 border-t border-slate-100 p-5">
                  <Row label="Subtotal" value={formatCurrency(previewData.subtotal)} />
                  {previewData.discountTotal > 0 ? <Row label="Product discount" value={`-${formatCurrency(previewData.discountTotal)}`} tone="text-emerald-600" /> : null}
                  {previewData.couponDiscount > 0 ? <Row label="Coupon" value={`-${formatCurrency(previewData.couponDiscount)}`} tone="text-emerald-600" /> : null}
                  {previewData.loyaltyDiscount > 0 ? <Row label="Loyalty points" value={`-${formatCurrency(previewData.loyaltyDiscount)}`} tone="text-emerald-600" /> : null}
                  {previewData.taxTotal > 0 ? <Row label="Tax" value={formatCurrency(previewData.taxTotal)} /> : null}
                  {previewData.shippingFee > 0 ? <Row label="Shipping" value={formatCurrency(previewData.shippingFee)} /> : null}
                  <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-sm font-semibold text-slate-800">Grand total</span>
                    <span className="text-lg font-black text-slate-900 tabular-nums">{formatCurrency(previewData.grandTotal)}</span>
                  </div>
                  <Button className="w-full" icon={ShieldCheck} loading={placing} onClick={submit}>Place order</Button>
                  <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400"><ShieldCheck size={13} /> Secure checkout</p>
                </div>
              </>
            ) : null}
          </Card>
        </div>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add delivery address"
        footer={<><Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button><Button loading={savingAddr} onClick={saveAddress}>Add address</Button></>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Label" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} />
          <Input label="Phone" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} />
          <Input label="Address line 1" className="sm:col-span-2" value={addrForm.line1} onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })} />
          <Input label="Address line 2" className="sm:col-span-2" value={addrForm.line2} onChange={(e) => setAddrForm({ ...addrForm, line2: e.target.value })} />
          <Input label="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} />
          <Input label="State" value={addrForm.state} onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })} />
          <Input label="Postal code" value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} />
          <Input label="Country" value={addrForm.country} onChange={(e) => setAddrForm({ ...addrForm, country: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
};

const Row = ({ label, value, tone = 'text-slate-800' }) => (
  <div className="flex items-center justify-between text-sm">
    <span className="text-slate-500">{label}</span>
    <span className={cn('font-medium tabular-nums', tone)}>{value}</span>
  </div>
);

export default Checkout;
