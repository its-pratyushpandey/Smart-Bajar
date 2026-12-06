import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight, Store } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency, formatNumber } from '../../lib/utils.js';
import { Button, Card, CardHeader, EmptyState } from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';

const Cart = () => {
  const toast = useToast();
  const { items, totals, updateQuantity, removeItem } = useCart();

  const setQty = (item, qty) => {
    const max = item.product.stock || qty;
    if (qty > max) {
      toast.warning('Stock limit reached', `Only ${max} available for ${item.product.name}.`);
      updateQuantity(item.product._id, max);
      return;
    }
    updateQuantity(item.product._id, qty);
  };

  if (!items.length) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Cart" subtitle="Review your selected products" icon={ShoppingCart} />
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Browse the catalog and add products to your cart."
          action={<Link to="/customer/catalog" className="btn-primary">Continue shopping</Link>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My Cart" subtitle={`${formatNumber(totals.count)} items in your cart`} icon={ShoppingCart} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <Card className="lg:col-span-2">
          <CardHeader title="Cart items" subtitle={`${items.length} product line${items.length > 1 ? 's' : ''}`} />
          <div className="divide-y divide-slate-100">
            {items.map((item) => {
              const p = item.product;
              return (
                <div key={p._id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                  <Link to={`/customer/products/${p._id || p.id}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {p.image || p.images?.[0] ? (
                      <img src={p.image || p.images?.[0]} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-slate-300">{(p.name || 'P')[0]}</div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    {p.brand ? <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-600">{p.brand}</p> : null}
                    <Link to={`/customer/products/${p._id || p.id}`} className="line-clamp-2 text-sm font-semibold text-slate-800 hover:text-brand-700">{p.name}</Link>
                    {p.shop?.name ? (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-400"><Store size={12} /> {p.shop.name}</p>
                    ) : null}
                    <p className="mt-1 text-sm font-semibold text-slate-700 tabular-nums">{formatCurrency(p.price)}</p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="inline-flex items-center rounded-xl border border-slate-300">
                      <button type="button" onClick={() => setQty(item, item.quantity - 1)} className="p-2.5 text-slate-500 hover:text-slate-800">
                        <Minus size={15} />
                      </button>
                      <span className="w-10 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                      <button type="button" onClick={() => setQty(item, item.quantity + 1)} disabled={item.quantity >= (p.stock || 1)} className="p-2.5 text-slate-500 disabled:opacity-40 hover:text-slate-800">
                        <Plus size={15} />
                      </button>
                    </div>
                    <span className="w-20 text-right text-sm font-bold text-slate-900 tabular-nums">{formatCurrency(p.price * item.quantity)}</span>
                    <button type="button" onClick={() => { removeItem(p._id); toast.success('Removed from cart', p.name); }} className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Summary */}
        <div className="lg:col-span-1">
          <Card className="lg:sticky lg:top-20">
            <CardHeader title="Order summary" />
            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-semibold text-slate-800 tabular-nums">{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Items</span>
                <span className="font-semibold text-slate-800 tabular-nums">{formatNumber(totals.count)}</span>
              </div>
              {totals.savings > 0 ? (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">You save</span>
                  <span className="font-semibold text-emerald-600 tabular-nums">-{formatCurrency(totals.savings)}</span>
                </div>
              ) : null}
              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">Grand total</span>
                  <span className="text-lg font-black text-slate-900 tabular-nums">{formatCurrency(totals.subtotal)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">Taxes and shipping are calculated at checkout.</p>
              </div>
              <Link to="/customer/checkout" className="btn-primary w-full">
                Proceed to checkout <ArrowRight size={15} />
              </Link>
              <Link to="/customer/catalog" className="btn-secondary w-full">Continue shopping</Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Cart;
