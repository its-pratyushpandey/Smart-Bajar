import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Scale, ShoppingCart, Trophy, ArrowLeft, Package } from 'lucide-react';
import { useFetch } from '../../hooks/useApi.js';
import { productService } from '../../lib/services.js';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { cn, formatCurrency, titleCase } from '../../lib/utils.js';
import { Button, Card, Badge, Skeleton, EmptyState, ErrorState } from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';

const humanize = (key = '') => titleCase(String(key).replace(/([a-z0-9])([A-Z])/g, '$1 $2'));

const Compare = () => {
  const toast = useToast();
  const { addItem } = useCart();
  const [params] = useSearchParams();
  const ids = (params.get('ids') || '').split(',').map((s) => s.trim()).filter(Boolean);

  const { data, loading, error, refresh } = useFetch(
    () => (ids.length >= 2 ? productService.compare(ids) : Promise.resolve(null)),
    [params.get('ids')]
  );

  const products = data?.data?.products || [];
  const comparison = data?.data?.comparison || [];

  const smartPick = useMemo(() => {
    if (products.length < 2) return null;
    const sorted = [...products].sort((a, b) => {
      const r = (b.rating || 0) - (a.rating || 0);
      if (Math.abs(r) > 0.001) return r;
      return (a.price || 0) - (b.price || 0);
    });
    return sorted[0];
  }, [products]);

  if (ids.length < 2) {
    return (
      <div className="space-y-6">
        <PageHeader title="Compare Products" subtitle="See key specs side by side" icon={Scale} />
        <EmptyState
          icon={Scale}
          title="Pick at least 2 products"
          description="Add products to compare from the catalog using the Compare button."
          action={<Link to="/customer/catalog" className="btn-primary btn-sm">Go to catalog</Link>}
        />
      </div>
    );
  }

  const addToCart = (p) => {
    addItem({ ...p, _id: p._id || p.id }, 1);
    toast.success('Added to cart', p.name);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/customer/catalog" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600">
          <ArrowLeft size={15} /> Back to catalog
        </Link>
      </div>
      <PageHeader title="Compare Products" subtitle={`Comparing ${ids.length} products`} icon={Scale} />

      {loading ? (
        <Card className="p-5"><Skeleton className="h-64 w-full" /></Card>
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : products.length < 2 ? (
        <EmptyState
          icon={Package}
          title="Not enough products found"
          description="Some selected products could not be found. Please pick again from the catalog."
          action={<Link to="/customer/catalog" className="btn-primary btn-sm">Go to catalog</Link>}
        />
      ) : (
        <>
          {/* Best value */}
          {smartPick ? (
            <Card className="border-emerald-200 bg-emerald-50/50 p-5">
              <div className="flex items-start gap-3">
                <span className="kpi-chip bg-emerald-100 text-emerald-700"><Trophy size={18} /></span>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-emerald-900">Best overall</p>
                  <p className="mt-1 text-sm font-medium text-emerald-900">{smartPick.name}</p>
                  <p className="mt-0.5 text-xs text-emerald-700">
                    Highest rating{smartPick.rating ? ` (${Number(smartPick.rating).toFixed(1)}★)` : ''} at {formatCurrency(smartPick.price)}.
                  </p>
                  <Button size="sm" className="mt-3" icon={ShoppingCart} onClick={() => addToCart(smartPick)} disabled={(smartPick.stock ?? 1) <= 0}>
                    Add to cart
                  </Button>
                </div>
              </div>
            </Card>
          ) : null}

          {/* Comparison table */}
          <Card className="overflow-hidden">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 bg-slate-50/80">Attribute</th>
                    {products.map((p) => {
                      const pid = p._id || p.id;
                      const isPick = smartPick && (smartPick._id || smartPick.id) === pid;
                      return (
                        <th key={pid} className="min-w-[200px] align-top">
                          <div className="space-y-2">
                            <div className="h-24 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                              {p.images?.[0] ? <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-slate-300">{(p.name || 'P')[0]}</div>}
                            </div>
                            <Link to={`/customer/products/${pid}`} className="line-clamp-2 text-xs font-semibold normal-case text-slate-800 hover:text-brand-700">{p.name}</Link>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {p.shop?.name ? <span className="text-[10px] font-normal normal-case text-slate-400">{p.shop.name}</span> : null}
                              {isPick ? <Badge variant="success">Best value</Badge> : null}
                            </div>
                            <Button size="sm" className="w-full" icon={ShoppingCart} onClick={() => addToCart(p)} disabled={(p.stock ?? 1) <= 0}>Add to cart</Button>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((row) => (
                    <tr key={row.attribute}>
                      <td className="sticky left-0 z-10 bg-white font-medium text-slate-500">{humanize(row.attribute)}</td>
                      {(row.values || []).map((v, i) => {
                        const best = row.bestIndex === i;
                        const display = typeof v === 'number' && /price|mrp|cost/i.test(row.attribute)
                          ? formatCurrency(v)
                          : typeof v === 'boolean'
                            ? (v ? 'Yes' : 'No')
                            : (v ?? '—');
                        return (
                          <td key={i} className={cn('text-slate-700', best && 'bg-emerald-50 font-semibold text-emerald-700')}>
                            <span className="inline-flex items-center gap-1.5">
                              {String(display)}
                              {best ? <Badge variant="success">Best</Badge> : null}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};

export default Compare;
