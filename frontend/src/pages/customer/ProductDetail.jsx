import { useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Heart, Zap, Store, Minus, Plus, ThumbsUp, Package, ShieldCheck, Truck, ArrowLeft, Star } from 'lucide-react';
import { useFetch } from '../../hooks/useApi.js';
import { productService, reviewService, authService } from '../../lib/services.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { cn, formatCurrency, formatNumber, formatDate, titleCase } from '../../lib/utils.js';
import { Button, Card, Badge, StatusBadge, RatingStars, Tabs, Modal, Pagination, Skeleton, EmptyState, ErrorState, Avatar, Textarea, Input } from '../../components/ui/index.jsx';
import { ProductCard, SectionHeading } from '../../components/common/index.jsx';

const sentimentVariant = (s) => (s === 'positive' ? 'success' : s === 'negative' ? 'danger' : 'neutral');

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { addItem } = useCart();
  const { user } = useAuth();

  const { data, loading, error, refresh } = useFetch(() => productService.get(id), [id]);
  const product = data?.data?.product;
  const related = data?.data?.related || [];

  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('description');
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewModal, setReviewModal] = useState(false);
  const [form, setForm] = useState({ rating: 5, title: '', comment: '', images: '' });

  const wishlisted = useMemo(
    () => (user?.wishlist || []).some((w) => String(w?._id || w) === String(id)),
    [user, id]
  );

  const reviewsRes = useFetch(
    () => (tab === 'reviews' ? reviewService.byProduct(id, { page: reviewPage, limit: 5 }) : Promise.resolve(null)),
    [id, tab, reviewPage]
  );
  const summaryRes = useFetch(
    () => (tab === 'reviews' ? reviewService.aiSummary(id) : Promise.resolve(null)),
    [id, tab]
  );

  const reviews = reviewsRes.data?.data || [];
  const reviewsPagination = reviewsRes.data?.pagination;
  const summary = summaryRes.data?.data;

  const images = product?.images?.length ? product.images : [];
  const mainImage = images[activeImg] || images[0];
  const outOfStock = (product?.stock ?? 0) <= 0;

  const specs = useMemo(() => {
    if (!product) return [];
    const base = [
      ['Brand', product.brand],
      ['Category', product.category],
      ['Sub-category', product.subCategory],
      ['Type', product.type],
      ['Color', product.color],
      ['Size', product.size],
      ['Material', product.material],
      ['Gender', product.gender],
      ['SKU', product.sku],
    ];
    const extra = Object.entries(product.attributes || {}).map(([k, v]) => [titleCase(k), v]);
    return [...base, ...extra].filter(([, v]) => v !== undefined && v !== null && v !== '');
  }, [product]);

  const addToCart = () => {
    addItem({ ...product, _id: product._id || product.id }, qty);
    toast.success('Added to cart', `${qty} × ${product.name}`);
  };

  const buyNow = () => {
    addItem({ ...product, _id: product._id || product.id }, qty);
    navigate('/customer/checkout');
  };

  const toggleWishlist = async () => {
    try {
      const res = await authService.toggleWishlist(id);
      toast.success(res.data.added ? 'Added to wishlist' : 'Removed from wishlist');
      refresh();
    } catch (err) {
      toast.error('Wishlist update failed', err?.message);
    }
  };

  const submitReview = async () => {
    if (!form.comment.trim()) {
      toast.warning('Please add a comment');
      return;
    }
    try {
      await reviewService.create({
        productId: id,
        rating: form.rating,
        title: form.title,
        comment: form.comment,
        images: form.images.split('\n').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Review submitted', 'Thanks for sharing your feedback.');
      setReviewModal(false);
      setForm({ rating: 5, title: '', comment: '', images: '' });
      reviewsRes.refresh();
      summaryRes.refresh();
    } catch (err) {
      toast.error('Could not submit review', err?.message);
    }
  };

  const markHelpful = async (reviewId) => {
    try {
      await reviewService.helpful(reviewId);
      reviewsRes.refresh();
    } catch (err) {
      toast.error('Action failed', err?.message);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-11 w-48" />
        </div>
      </div>
    );
  }

  if (error) return <ErrorState message={error} onRetry={refresh} />;

  if (!product) {
    return (
      <EmptyState
        icon={Package}
        title="Product not found"
        description="This product may have been removed or is unavailable."
        action={<Link to="/customer/catalog" className="btn-primary btn-sm">Back to catalog</Link>}
      />
    );
  }

  const discount = product.discountPercent || (product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0);

  return (
    <div className="space-y-6">
      <Link to="/customer/catalog" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-brand-600">
        <ArrowLeft size={15} /> Back to catalog
      </Link>
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Gallery */}
        <div className="space-y-3">
          <div className="aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            {mainImage ? (
              <img src={mainImage} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
                <span className="text-6xl font-bold text-slate-300">{(product.name || 'P')[0]}</span>
              </div>
            )}
          </div>
          {images.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={cn('h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition', i === activeImg ? 'border-brand-500' : 'border-transparent opacity-70 hover:opacity-100')}
                >
                  <img src={img} alt={`${product.name} ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Info */}
        <div className="space-y-4">
          <div>
            {product.brand ? <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{product.brand}</p> : null}
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{product.name}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {product.rating ? (
              <span className="inline-flex items-center gap-1.5">
                <RatingStars value={product.rating} />
                <span className="text-sm font-semibold text-slate-700 tabular-nums">{Number(product.rating).toFixed(1)}</span>
                <span className="text-xs text-slate-400">({formatNumber(product.numReviews)} reviews)</span>
              </span>
            ) : <span className="text-sm text-slate-400">No reviews yet</span>}
            <StatusBadge status={product.availability || (outOfStock ? 'out_of_stock' : 'in_stock')} type="availability" />
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-black text-slate-900 tabular-nums">{formatCurrency(product.price)}</span>
            {product.mrp > product.price ? <span className="text-lg text-slate-400 line-through tabular-nums">{formatCurrency(product.mrp)}</span> : null}
            {discount > 0 ? <Badge variant="success">{discount}% off</Badge> : null}
          </div>

          <p className="text-xs font-medium text-slate-500">
            {outOfStock ? 'Currently out of stock' : product.stock <= (product.lowStockThreshold ?? 5) ? `Only ${product.stock} left in stock` : `In stock · ${formatNumber(product.stock)} available`}
            {' · '}Sold: {formatNumber(product.soldCount)}
          </p>

          <p className="text-sm leading-relaxed text-slate-600">{product.description || 'No description provided for this product.'}</p>

          {product.shop ? (
            <Link to={`/customer/shops/${product.shop._id || product.shop.id}`} className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 transition hover:border-brand-300 hover:bg-brand-50/40">
              <span className="kpi-chip bg-brand-50 text-brand-600"><Store size={18} /></span>
              <div>
                <p className="text-sm font-semibold text-slate-800">{product.shop.name}</p>
                <p className="text-xs text-slate-500">
                  {product.shop.floor ? `${product.shop.floor}` : ''}{product.shop.unitNumber ? ` · Unit ${product.shop.unitNumber}` : ''}{product.shop.category ? ` · ${product.shop.category}` : ''}
                </p>
              </div>
            </Link>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-slate-300">
              <button type="button" onClick={() => setQty((v) => Math.max(1, v - 1))} disabled={qty <= 1} className="p-2.5 text-slate-500 disabled:opacity-40 hover:text-slate-800">
                <Minus size={16} />
              </button>
              <span className="w-12 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button type="button" onClick={() => setQty((v) => Math.min(product.stock || v, v + 1))} disabled={qty >= (product.stock || 1)} className="p-2.5 text-slate-500 disabled:opacity-40 hover:text-slate-800">
                <Plus size={16} />
              </button>
            </div>
            <Button icon={ShoppingCart} onClick={addToCart} disabled={outOfStock}>Add to cart</Button>
            <Button variant="secondary" icon={Zap} onClick={buyNow} disabled={outOfStock}>Buy now</Button>
            <Button variant="ghost" icon={Heart} onClick={toggleWishlist} className={cn(wishlisted && 'text-rose-600')}>
              {wishlisted ? 'Wishlisted' : 'Wishlist'}
            </Button>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><Truck size={14} className="text-brand-500" /> Fast mall delivery</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-500" /> Secure payments</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Card>
        <div className="border-b border-slate-100 px-5 py-4">
          <Tabs
            tabs={[
              { key: 'description', label: 'Description' },
              { key: 'specs', label: 'Specifications' },
              { key: 'reviews', label: 'Reviews', count: product.numReviews },
            ]}
            active={tab}
            onChange={setTab}
          />
        </div>

        <div className="p-5">
          {tab === 'description' ? (
            <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-slate-600">
              <p>{product.description || 'No description provided for this product.'}</p>
              {product.tags?.length ? (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {product.tags.map((t) => <Badge key={t} variant="neutral">{t}</Badge>)}
                </div>
              ) : null}
            </div>
          ) : tab === 'specs' ? (
            specs.length ? (
              <div className="table-wrap rounded-2xl border border-slate-200">
                <table className="table">
                  <tbody>
                    {specs.map(([k, v]) => (
                      <tr key={k}>
                        <td className="w-1/3 font-medium text-slate-500">{k}</td>
                        <td className="text-slate-800">{String(v)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="text-sm text-slate-400">No specifications available.</p>
          ) : (
            <div className="space-y-5">
              {/* Summary */}
              {summaryRes.loading ? <Skeleton className="h-32 w-full" /> : summary ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-sm font-semibold text-slate-900">Review summary</p>
                  <p className="mt-1.5 text-sm text-slate-600">{summary.summary}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {summary.positives?.length ? (
                      <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200/70">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Positives</p>
                        <ul className="mt-1.5 space-y-1">
                          {summary.positives.map((p, i) => <li key={i} className="text-xs text-slate-600">+ {p}</li>)}
                        </ul>
                      </div>
                    ) : null}
                    {summary.negatives?.length ? (
                      <div className="rounded-lg bg-white p-3 ring-1 ring-slate-200/70">
                        <p className="text-xs font-semibold uppercase tracking-wide text-rose-600">Negatives</p>
                        <ul className="mt-1.5 space-y-1">
                          {summary.negatives.map((n, i) => <li key={i} className="text-xs text-slate-600">- {n}</li>)}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                  {summary.verdict ? <p className="mt-3 text-xs font-semibold text-slate-700">{summary.verdict}</p> : null}
                </div>
              ) : null}

              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800">Customer reviews</h3>
                <Button size="sm" icon={Star} onClick={() => setReviewModal(true)}>Write a review</Button>
              </div>

              {reviewsRes.loading ? (
                <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
              ) : reviewsRes.error ? (
                <ErrorState message={reviewsRes.error} onRetry={reviewsRes.refresh} />
              ) : !reviews.length ? (
                <EmptyState icon={Star} title="No reviews yet" description="Be the first to review this product." />
              ) : (
                <div className="space-y-3">
                  {reviews.map((r) => (
                    <div key={r._id || r.id} className="rounded-2xl border border-slate-200 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={r.customer?.name || r.customerName} src={r.customer?.avatar} size={38} />
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{r.customer?.name || r.customerName || 'Customer'}</p>
                            <div className="flex items-center gap-2">
                              <RatingStars value={r.rating} />
                              <span className="text-xs text-slate-400">{formatDate(r.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                        {r.sentiment ? <Badge variant={sentimentVariant(r.sentiment)}>{titleCase(r.sentiment)}</Badge> : null}
                      </div>
                      {r.title ? <p className="mt-3 text-sm font-semibold text-slate-800">{r.title}</p> : null}
                      {r.comment ? <p className="mt-1 text-sm text-slate-600">{r.comment}</p> : null}
                      {r.images?.length ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {r.images.map((img, i) => <img key={i} src={img} alt="review" className="h-16 w-16 rounded-lg object-cover" />)}
                        </div>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {r.isVerifiedPurchase ? <Badge variant="success">Verified purchase</Badge> : null}
                        {r.keywords?.slice(0, 4).map((k) => <Badge key={k} variant="neutral">{k}</Badge>)}
                      </div>
                      {r.ownerResponse?.text ? (
                        <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                          <span className="font-semibold text-slate-700">Store response: </span>{r.ownerResponse.text}
                        </div>
                      ) : null}
                      <button type="button" onClick={() => markHelpful(r._id || r.id)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-brand-600">
                        <ThumbsUp size={13} /> Helpful ({r.helpfulCount || 0})
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <Pagination page={reviewsPagination?.page || 1} pages={reviewsPagination?.pages || 1} onChange={setReviewPage} />
            </div>
          )}
        </div>
      </Card>

      {/* Related */}
      {related.length ? (
        <div>
          <SectionHeading title="You may also like" subtitle="Similar products from the mall" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard
                key={p._id || p.id}
                product={p}
                footer={
                  <Button size="sm" className="w-full" icon={ShoppingCart} onClick={() => { addItem({ ...p, _id: p._id || p.id }, 1); toast.success('Added to cart', p.name); }} disabled={(p.stock ?? 1) <= 0}>
                    Add to cart
                  </Button>
                }
              />
            ))}
          </div>
        </div>
      ) : null}

      <Modal
        open={reviewModal}
        onClose={() => setReviewModal(false)}
        title="Write a review"
        footer={<><Button variant="secondary" onClick={() => setReviewModal(false)}>Cancel</Button><Button onClick={submitReview}>Submit review</Button></>}
      >
        <div className="space-y-4">
          <div>
            <label className="label">Your rating</label>
            <RatingStars value={form.rating} size={26} onChange={(v) => setForm({ ...form, rating: v })} />
          </div>
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Summarise your experience" />
          <Textarea label="Comment" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="What did you like or dislike?" />
          <Textarea label="Image URLs" hint="One URL per line" value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} placeholder="https://…" />
        </div>
      </Modal>
    </div>
  );
};

export default ProductDetail;
