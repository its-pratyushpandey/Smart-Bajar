import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Store, MapPin, Phone, Mail, Globe, Clock, Package, ShoppingCart, ArrowLeft, Star } from 'lucide-react';
import { useFetch } from '../../hooks/useApi.js';
import { shopService, productService } from '../../lib/services.js';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatNumber } from '../../lib/utils.js';
import { Button, Card, Badge, Select, Pagination, SkeletonCard, EmptyState, ErrorState, Skeleton } from '../../components/ui/index.jsx';
import { ProductCard } from '../../components/common/index.jsx';

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Newest first' },
  { value: 'price', label: 'Price: low to high' },
  { value: '-price', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: '-soldCount', label: 'Best selling' },
];

const ShopDetail = () => {
  const { id } = useParams();
  const toast = useToast();
  const { addItem } = useCart();

  const { data, loading, error, refresh } = useFetch(() => shopService.get(id), [id]);
  const shop = data?.data?.shop;
  const stats = data?.data?.stats || {};

  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [sort, setSort] = useState('createdAt');

  const productsRes = useFetch(
    () => (id ? productService.list({ shop: id, page, limit, sort }) : Promise.resolve(null)),
    [id, page, sort]
  );

  const products = productsRes.data?.data || [];
  const pagination = productsRes.data?.pagination;

  const addToCart = (p) => {
    addItem({ ...p, _id: p._id || p.id }, 1);
    toast.success('Added to cart', p.name);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  if (error) return <ErrorState message={error} onRetry={refresh} />;

  if (!shop) {
    return (
      <EmptyState
        icon={Store}
        title="Shop not found"
        description="This shop may have been removed."
        action={<Link to="/customer/shops" className="btn-primary btn-sm">Back to shops</Link>}
      />
    );
  }

  const hours = shop.openingHours;
  const hoursText = typeof hours === 'string'
    ? hours
    : hours && typeof hours === 'object'
      ? Object.entries(hours).map(([k, v]) => `${k}: ${v}`).join(' · ')
      : null;

  return (
    <div className="space-y-6">
      <Link to="/customer/shops" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600">
        <ArrowLeft size={15} /> Back to shops
      </Link>

      {/* Header */}
      <Card className="overflow-hidden">
        <div className="relative h-40 w-full bg-gradient-to-br from-slate-800 to-slate-900 sm:h-52">
          {shop.coverImage ? <img src={shop.coverImage} alt={shop.name} className="h-full w-full object-cover" /> : null}
        </div>
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-4">
            <span className="-mt-16 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-white text-3xl font-black text-brand-600 shadow-card">
              {shop.logo ? <img src={shop.logo} alt={shop.name} className="h-full w-full object-cover" /> : (shop.name || 'S')[0]}
            </span>
            <div className="pb-1">
              <h1 className="text-xl font-bold text-slate-900">{shop.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {shop.category ? <Badge variant="brand">{shop.category}</Badge> : null}
                {shop.rating ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700"><Star size={13} className="fill-amber-400 text-amber-400" /> {Number(shop.rating).toFixed(1)} ({formatNumber(shop.numReviews)})</span>
                ) : null}
                {shop.mallName ? <span className="text-xs text-slate-500">{shop.mallName}</span> : null}
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Products</p>
              <p className="text-lg font-bold text-slate-900 tabular-nums">{formatNumber(stats.productCount ?? 0)}</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="p-6">
            <h2 className="text-sm font-semibold text-slate-800">About this shop</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{shop.description || 'No description provided.'}</p>
          </div>
        </Card>

        <Card>
          <div className="space-y-3 p-6 text-sm">
            <h2 className="text-sm font-semibold text-slate-800">Store details</h2>
            {shop.floor || shop.unitNumber ? (
              <p className="flex items-center gap-2 text-slate-600"><MapPin size={15} className="text-brand-500" /> {shop.floor || ''}{shop.unitNumber ? ` · Unit ${shop.unitNumber}` : ''}{shop.locationTag ? ` · ${shop.locationTag}` : ''}</p>
            ) : null}
            {hoursText ? <p className="flex items-center gap-2 text-slate-600"><Clock size={15} className="text-brand-500" /> {hoursText}</p> : null}
            {shop.contact?.phone ? <p className="flex items-center gap-2 text-slate-600"><Phone size={15} className="text-brand-500" /> {shop.contact.phone}</p> : null}
            {shop.contact?.email ? <p className="flex items-center gap-2 text-slate-600"><Mail size={15} className="text-brand-500" /> {shop.contact.email}</p> : null}
            {shop.contact?.website ? (
              <a href={shop.contact.website} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-brand-600 hover:underline">
                <Globe size={15} /> {shop.contact.website}
              </a>
            ) : null}
          </div>
        </Card>
      </div>

      {/* Products */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-800">Products in this shop</h2>
          <div className="w-full sm:w-56">
            <Select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </div>
        </div>

        {productsRes.loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : productsRes.error ? (
          <ErrorState message={productsRes.error} onRetry={productsRes.refresh} />
        ) : !products.length ? (
          <EmptyState icon={Package} title="No products yet" description="This shop has not listed any products." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => (
              <ProductCard
                key={p._id || p.id}
                product={p}
                footer={
                  <Button size="sm" className="w-full" icon={ShoppingCart} onClick={() => addToCart(p)} disabled={(p.stock ?? 1) <= 0}>
                    Add to cart
                  </Button>
                }
              />
            ))}
          </div>
        )}

        <Pagination page={pagination?.page || 1} pages={pagination?.pages || 1} onChange={setPage} />
      </div>
    </div>
  );
};

export default ShopDetail;
