import { useRef, useState } from 'react';
import { Search, ImagePlus, Tag, Store, Award } from 'lucide-react';
import { Button, Card, Badge } from '../../components/ui/index.jsx';
import { ChatPanel } from '../../components/common/ChatPanel.jsx';
import { useFetch } from '../../hooks/useApi.js';
import { aiService } from '../../lib/services.js';
import { formatCurrency, cn } from '../../lib/utils.js';
import { AILoading, AiHeader, AiProductGrid, ProductPicker, StatTile } from './shared.jsx';

/* 1. Shopping Assistant */
export const AssistantFeature = () => (
  <Card className="overflow-hidden">
    <ChatPanel
      title="Shopping Assistant"
      subtitle="Product recommendations grounded in the live catalog."
      placeholder="e.g. Wireless headphones under ₹3,000"
      replyKey="reply"
      suggestions={['Best laptops under ₹60,000', 'Running shoes for beginners', 'Gift for a coffee lover']}
      onSend={({ question, history }) => aiService.assistant(question, history)}
    />
  </Card>
);

/* 14. Customer Support */
export const SupportFeature = () => (
  <Card className="overflow-hidden">
    <ChatPanel
      title="Customer Support"
      subtitle="Get instant answers about orders, returns, payments, and rewards."
      placeholder="e.g. Where is my latest order?"
      replyKey="answer"
      suggestions={['Where is my latest order?', 'How do refunds work?', 'How many loyalty points do I have?']}
      onSend={({ question }) => aiService.support(question)}
    />
  </Card>
);

/* 2. Smart Recommendations */
export const RecommendationsFeature = () => {
  const { data, loading, error } = useFetch(() => aiService.recommendations({ limit: 8 }), []);
  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Smart Product Recommendations" description="Personalised picks based on your browsing and purchase history." meta={data?.meta} />
        {loading ? <AILoading /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : (
          <>
            {data?.summary ? <p className="mb-4 rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm text-brand-700">{data.summary}</p> : null}
            <AiProductGrid products={data?.products || []} footer={(p) => p.reason ? <p className="text-xs text-slate-500">{p.reason}</p> : null} />
          </>
        )}
      </div>
    </Card>
  );
};

/* 3. AI Mall Navigator */
export const NavigatorFeature = () => {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const search = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await aiService.navigator(query.trim()));
    } catch (err) {
      setError(err?.message || 'Navigation lookup failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <div className="p-5">
        <AiHeader title="AI Mall Navigator" description="Find the right shop and products inside the mall." meta={result?.meta} />
        <form onSubmit={search} className="flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Where can I buy a DSLR camera?" className="input pl-10" />
          </div>
          <Button type="submit" loading={loading}>Navigate</Button>
        </form>

        {loading ? <AILoading label="Locating shops & products…" /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : result ? (
          <div className="mt-5 space-y-5">
            <div className="rounded-2xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-sm text-brand-800">
              <span className="font-semibold">Directions:</span> {result.guidance}
            </div>
            {result.shops?.length ? (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Recommended shops</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {result.shops.map((s) => (
                    <div key={s.id} className="rounded-2xl border border-slate-200 p-3.5">
                      <div className="flex items-center gap-2">
                        <Store size={16} className="text-brand-500" />
                        <p className="text-sm font-semibold text-slate-800">{s.name}</p>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{s.category}{s.floor ? ` · ${s.floor}` : ''}{s.unitNumber ? ` · Unit ${s.unitNumber}` : ''}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {result.products?.length ? (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Matching products</p>
                <AiProductGrid products={result.products} columns="sm:grid-cols-2 lg:grid-cols-3" />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* 4. Visual Product Search */
export const VisualSearchFeature = () => {
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileRef = useRef(null);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('image', file);
      setResult(await aiService.visualSearch(fd));
    } catch (err) {
      setError(err?.message || 'Visual search failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Visual Product Search" description="Upload a photo and find similar products in the mall." meta={result?.meta} />
        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="sm:w-64">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 transition hover:border-brand-400 hover:bg-brand-50"
            >
              {preview ? <img src={preview} alt="upload" className="h-full w-full rounded-2xl object-cover" /> : (
                <>
                  <ImagePlus size={26} />
                  <span className="text-xs font-medium">Upload product image</span>
                </>
              )}
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
          </div>
          <div className="flex-1">
            {loading ? <AILoading label="Analysing image…" /> : error ? <p className="text-sm text-rose-600">{error}</p> : result ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <p className="font-semibold text-slate-800">{result.detected?.description}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {result.detected?.category ? <Badge variant="brand">{result.detected.category}</Badge> : null}
                    {result.detected?.brand ? <Badge variant="info">{result.detected.brand}</Badge> : null}
                    {result.detected?.color ? <Badge variant="neutral">{result.detected.color}</Badge> : null}
                    {result.detected?.estimatedPriceBand ? <Badge variant="warning">{result.detected.estimatedPriceBand}</Badge> : null}
                  </div>
                </div>
                <AiProductGrid products={result.matches || []} columns="sm:grid-cols-2" footer={(p) => p.similarity ? <p className="text-xs text-slate-500">Match {Math.round(p.similarity * 100)}%</p> : null} />
              </div>
            ) : (
              <div className="flex h-full min-h-[180px] items-center justify-center rounded-2xl bg-slate-50 text-center text-sm text-slate-400">
                Upload an image to find visually similar products.
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

/* 5. AI Price Comparison */
export const PriceComparisonFeature = () => {
  const [productId, setProductId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await aiService.priceComparison(productId ? { productId } : {}));
    } catch (err) {
      setError(err?.message || 'Comparison failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <div className="p-5">
        <AiHeader title="AI Price Comparison" description="Compare price, value and quality across mall shops." meta={result?.meta} />
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-72"><ProductPicker value={productId} onChange={setProductId} placeholder="Auto-pick best seller" label="Compare against" /></div>
          <Button onClick={run} loading={loading}>Compare prices</Button>
        </div>

        {loading ? <AILoading label="Comparing across shops…" /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : result ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-sm text-emerald-800">
              <span className="font-semibold">Best value:</span> {result.recommendation}
              {result.reasoning ? <p className="mt-1 text-xs text-emerald-700">{result.reasoning}</p> : null}
            </div>
            <div className="table-wrap rounded-2xl border border-slate-200">
              <table className="table">
                <thead>
                  <tr><th>Product</th><th>Shop</th><th>Price</th><th>Rating</th><th>Value score</th><th>Δ vs base</th></tr>
                </thead>
                <tbody>
                  {result.group?.slice(0, 12).map((r) => (
                    <tr key={r.id}>
                      <td className="font-medium text-slate-800">{r.name}<span className="block text-xs text-slate-400">{r.brand}</span></td>
                      <td>{r.shop || '—'}</td>
                      <td className="font-semibold">{formatCurrency(r.price)}</td>
                      <td>{r.rating ? `★ ${Number(r.rating).toFixed(1)}` : '—'}</td>
                      <td><Badge variant={r.valueScore === result.bestValue?.valueScore ? 'success' : 'neutral'}>{r.valueScore}</Badge></td>
                      <td className={cn('font-medium', r.priceDelta > 0 ? 'text-rose-600' : r.priceDelta < 0 ? 'text-emerald-600' : 'text-slate-500')}>
                        {r.priceDelta > 0 ? '+' : ''}{formatCurrency(r.priceDelta)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* 6. Smart Discount Predictor */
export const DiscountsFeature = () => {
  const { data, loading, error } = useFetch(() => aiService.discounts(), []);
  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Smart Discount Predictor" description="Personalised, profitable offers tailored to your profile." meta={data?.meta} />
        {loading ? <AILoading /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : data ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="relative overflow-hidden rounded-xl bg-brand-600 p-6 text-white shadow-soft">
              <Tag size={22} className="opacity-90" />
              <p className="mt-3 text-2xl font-black">{data.discountPercent}% OFF</p>
              <p className="mt-1 text-sm font-medium opacity-95">{data.headline}</p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white/15 px-3 py-1.5 font-mono text-sm font-bold tracking-wider">
                {data.code}
              </div>
              <p className="mt-3 text-xs opacity-85">Applies to: {data.appliesTo} · Expires in {data.expiresInDays} days</p>
            </div>
            <div className="space-y-3">
              <StatTile label="Why this offer" value={<span className="text-sm font-medium">{data.reason}</span>} />
              {data.factors ? (
                <div className="grid grid-cols-2 gap-3">
                  <StatTile label="Tier" value={String(data.factors.tier).toUpperCase()} tone="bg-brand-50 text-brand-700" />
                  <StatTile label="Tier discount" value={`${data.factors.tierDiscount}%`} tone="bg-indigo-50 text-indigo-700" />
                  <StatTile label="Loyalty boost" value={`${data.factors.loyaltyBoost}%`} tone="bg-emerald-50 text-emerald-700" />
                  <StatTile label="Inactivity" value={`${data.factors.inactivityDays}d`} tone="bg-amber-50 text-amber-700" />
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* 15. Personalised Shopping Experience */
export const PersonalizedFeature = () => {
  const { data, loading, error } = useFetch(() => aiService.personalized(), []);
  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Curated For You" description="Recommendations tailored to your shopping profile." meta={data?.meta} />
        {loading ? <AILoading /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : data ? (
          <div className="space-y-5">
            <div className="rounded-xl surface-gradient bg-slate-900 p-5 text-white">
              <p className="text-lg font-bold">{data.greeting}</p>
              <p className="mt-1 text-sm text-slate-300">{data.headline}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {(data.highlights || []).map((h, i) => (
                  <div key={i} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">{h}</div>
                ))}
              </div>
              {data.loyalty ? (
                <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs">
                  <Award size={14} /> {data.loyalty.points} points · {String(data.loyalty.tier).toUpperCase()} tier
                </div>
              ) : null}
            </div>
            {data.offerText ? <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">{data.offerText}</p> : null}
            <AiProductGrid products={data.recommendations || []} />
          </div>
        ) : null}
      </div>
    </Card>
  );
};

export default {
  AssistantFeature, SupportFeature, RecommendationsFeature, NavigatorFeature,
  VisualSearchFeature, PriceComparisonFeature, DiscountsFeature, PersonalizedFeature,
};
