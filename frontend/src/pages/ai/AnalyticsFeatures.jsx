import { useState } from 'react';
import { TrendingUp, AlertTriangle, PackageX, Boxes, Users, MessageSquare, ThumbsUp, ThumbsDown, Undo2, Activity, Gauge } from 'lucide-react';
import { Button, Card, Textarea, Badge, Spinner } from '../../components/ui/index.jsx';
import { AreaTrend, BarsChart, DonutChart, CHART_COLORS } from '../../components/charts/index.jsx';
import { useFetch } from '../../hooks/useApi.js';
import { aiService } from '../../lib/services.js';
import { formatCurrency, cn, titleCase } from '../../lib/utils.js';
import { AILoading, AiHeader, ProductPicker, StatTile, InfoList } from './shared.jsx';
import { KpiCard } from '../../components/common/index.jsx';

/* 7. AI Demand Forecasting */
export const DemandFeature = () => {
  const [productId, setProductId] = useState('');
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = async () => {
    if (!productId) return;
    setLoading(true);
    setError(null);
    try {
      setData(await aiService.demand(productId, days));
    } catch (err) {
      setError(err?.message || 'Forecast failed.');
    } finally {
      setLoading(false);
    }
  };

  const chartData = (data?.forecast || []).map((f) => ({ name: `Day ${f.day}`, units: f.units }));

  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Demand Forecasting" description="Predict future product demand and reorder needs." />
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-72"><ProductPicker value={productId} onChange={setProductId} /></div>
          <div className="w-full sm:w-32">
            <label className="label">Horizon (days)</label>
            <select className="select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {[7, 14, 21, 30].map((d) => <option key={d} value={d}>{d} days</option>)}
            </select>
          </div>
          <Button onClick={run} loading={loading} disabled={!productId}>Forecast</Button>
        </div>

        {loading ? <AILoading label="Forecasting demand…" /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : data ? (
          <div className="mt-5 space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile label="Forecast total" value={`${data.totalForecast} units`} tone="bg-brand-50 text-brand-700" />
              <StatTile label="Avg daily" value={`${data.avgDaily} units`} tone="bg-sky-50 text-sky-700" />
              <StatTile label="Days of cover" value={data.daysOfCover ?? '—'} tone={cn(data.riskLevel === 'high' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700')} />
              <StatTile label="Reorder qty" value={`${data.recommendedReorderQty}`} tone="bg-indigo-50 text-indigo-700" />
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-700">{data.product?.name}</p>
                <Badge variant={data.riskLevel === 'high' ? 'danger' : data.riskLevel === 'medium' ? 'warning' : 'success'}>{titleCase(data.riskLevel)} risk</Badge>
              </div>
              <BarsChart data={chartData} yKey="units" xKey="name" color={CHART_COLORS[0]} />
            </div>
            <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">{data.summary}</p>
            <InfoList items={data.insights} icon={TrendingUp} />
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* 8. Inventory Intelligence */
export const InventoryFeature = () => {
  const { data, loading, error } = useFetch(() => aiService.inventoryIntelligence(), []);
  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Inventory Intelligence" description="Detect stock shortages and overstocking across your catalog." />
        {loading ? <AILoading /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : data ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <StatTile label="Analysed" value={data.totalAnalysed} tone="bg-slate-100 text-slate-700" />
              <StatTile label="Need restock" value={data.critical?.length || 0} tone="bg-rose-50 text-rose-700" />
              <StatTile label="Overstocked" value={data.overstocked?.length || 0} tone="bg-amber-50 text-amber-700" />
            </div>
            <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">{data.summary}</p>
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-rose-600"><PackageX size={14} /> Restock priority</p>
                <div className="space-y-2">
                  {(data.critical || []).map((c) => (
                    <div key={c.product.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{c.product.name}</p>
                        <p className="text-xs text-slate-400">{c.dailyVelocity}/day · cover {c.daysOfCover ?? '—'}d</p>
                      </div>
                      <Badge variant={c.status === 'critical' ? 'danger' : 'warning'}>{c.product.stock} left</Badge>
                    </div>
                  ))}
                  {!data.critical?.length ? <p className="text-sm text-slate-400">No critical items.</p> : null}
                </div>
              </div>
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-600"><Boxes size={14} /> Overstocked</p>
                <div className="space-y-2">
                  {(data.overstocked || []).map((o) => (
                    <div key={o.product.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5">
                      <p className="truncate text-sm font-medium text-slate-800">{o.product.name}</p>
                      <Badge variant="neutral">{o.product.stock} in stock</Badge>
                    </div>
                  ))}
                  {!data.overstocked?.length ? <p className="text-sm text-slate-400">No overstocked items.</p> : null}
                </div>
              </div>
            </div>
            <InfoList items={data.actions} icon={Gauge} />
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* 9. AI Sales Prediction */
export const SalesForecastFeature = () => {
  const { data, loading, error } = useFetch(() => aiService.salesForecast({ days: 14 }), []);
  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Sales Prediction" description="Forecast shop and mall-wide revenue." />
        {loading ? <AILoading /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : data ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <StatTile label={`Next ${data.horizonDays}-day forecast`} value={formatCurrency(data.expectedTotal, { compact: true })} tone="bg-brand-50 text-brand-700" />
              <StatTile label="Recent revenue" value={formatCurrency(data.recentRevenue, { compact: true })} tone="bg-emerald-50 text-emerald-700" />
              <StatTile label="Confidence" value={`${data.confidence}%`} tone="bg-indigo-50 text-indigo-700" />
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="mb-3 text-sm font-semibold text-slate-700">Daily forecast</p>
              <AreaTrend data={data.forecast} xKey="date" yKey="revenue" formatter={(v) => formatCurrency(v, { compact: true })} />
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Key drivers</p>
                <InfoList items={data.drivers} icon={TrendingUp} />
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Recommendations</p>
                <InfoList items={data.recommendations} icon={Activity} />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* 10. Customer Behaviour Analytics */
export const BehaviorFeature = () => {
  const { data, loading, error } = useFetch(() => aiService.behavior(), []);
  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Customer Behaviour" description="Discover purchasing patterns and customer segments." />
        {loading ? <AILoading /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : data ? (
          <div className="space-y-5">
            <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">{data.summary}</p>
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Segments</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {(data.segments || []).map((s) => (
                    <div key={s.name} className="rounded-2xl border border-slate-200 p-3.5">
                      <p className="text-lg font-bold text-slate-900">{s.size}</p>
                      <p className="text-xs font-semibold text-slate-700">{s.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{s.description}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Category revenue</p>
                  {data.categories?.length ? (
                    <DonutChart data={data.categories.slice(0, 6).map((c) => ({ name: c._id || 'Other', value: Math.round(c.revenue) }))} height={220} />
                  ) : <p className="text-sm text-slate-400">No data.</p>}
                </div>
              </div>
              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400"><Users size={14} /> Top customers</p>
                <div className="space-y-2">
                  {(data.topCustomers || []).map((c) => (
                    <div key={c.customerId} className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{c.name}</p>
                        <p className="truncate text-xs text-slate-400">{c.email}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-800">{formatCurrency(c.spent, { compact: true })}</p>
                        <p className="text-[11px] text-slate-400">{c.orders} orders</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* 11. AI Review Sentiment Analysis */
export const SentimentFeature = () => {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = async () => {
    if (text.trim().length < 3) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await aiService.sentiment(text));
    } catch (err) {
      setError(err?.message || 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const tone = result?.label === 'positive' ? 'success' : result?.label === 'negative' ? 'danger' : 'neutral';

  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Review Sentiment" description="Classify customer feedback as positive, neutral or negative." />
        <Textarea label="Review text" rows={4} placeholder="Paste a customer review…" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="mt-3"><Button onClick={run} loading={loading} disabled={text.trim().length < 3}>Analyse sentiment</Button></div>

        {loading ? <AILoading label="Classifying sentiment…" /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : result ? (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 p-4">
              <span className={cn('flex h-14 w-14 items-center justify-center rounded-2xl', tone === 'success' ? 'bg-emerald-50 text-emerald-600' : tone === 'danger' ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-600')}>
                {result.label === 'positive' ? <ThumbsUp size={24} /> : result.label === 'negative' ? <ThumbsDown size={24} /> : <MessageSquare size={24} />}
              </span>
              <div>
                <Badge variant={tone}>{titleCase(result.label)}</Badge>
                <p className="mt-1 text-2xl font-bold text-slate-900">{result.score}</p>
                <p className="text-xs text-slate-400">sentiment score (−1 to 1)</p>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-sm text-slate-700">{result.explanation}</p>
              {result.keywords?.length ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {result.keywords.map((k) => <Badge key={k} variant="neutral">{k}</Badge>)}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* 12. AI Review Summariser */
export const ReviewSummaryFeature = () => {
  const [productId, setProductId] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = async () => {
    if (!productId) return;
    setLoading(true);
    setError(null);
    try {
      setData(await aiService.reviewSummary(productId));
    } catch (err) {
      setError(err?.message || 'Summary failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Review Summariser" description="Concise summaries of customer feedback per product." />
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-80"><ProductPicker value={productId} onChange={setProductId} /></div>
          <Button onClick={run} loading={loading} disabled={!productId}>Summarise</Button>
        </div>
        {loading ? <AILoading label="Summarising reviews…" /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : data ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <p className="text-3xl font-bold text-slate-900">{data.averageRating}</p>
                <p className="text-xs text-slate-400">{data.reviewCount} reviews</p>
              </div>
              {data.verdict ? <Badge variant={data.averageRating >= 4 ? 'success' : data.averageRating >= 3 ? 'warning' : 'danger'}>{data.verdict}</Badge> : null}
            </div>
            <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">{data.summary}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-600"><ThumbsUp size={13} /> Positives</p>
                {data.positives?.length ? <div className="flex flex-wrap gap-1.5">{data.positives.map((p) => <Badge key={p} variant="success">{p}</Badge>)}</div> : <p className="text-sm text-slate-400">—</p>}
              </div>
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-rose-600"><ThumbsDown size={13} /> Negatives</p>
                {data.negatives?.length ? <div className="flex flex-wrap gap-1.5">{data.negatives.map((p) => <Badge key={p} variant="danger">{p}</Badge>)}</div> : <p className="text-sm text-slate-400">—</p>}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
};

/* 13. Intelligent Return Assistant */
export const ReturnsFeature = () => {
  const { data, loading, error } = useFetch(() => aiService.returns(), []);
  const tone = data?.riskLevel === 'high' ? 'danger' : data?.riskLevel === 'medium' ? 'warning' : 'success';
  return (
    <Card>
      <div className="p-5">
        <AiHeader title="Return Analysis" description="Analyse return reasons and detect unusual patterns." />
        {loading ? <AILoading /> : error ? <p className="py-6 text-sm text-rose-600">{error}</p> : data ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <StatTile label="Returns analysed" value={data.analysed || 0} tone="bg-slate-100 text-slate-700" />
              <StatTile label="Risk level" value={titleCase(data.riskLevel || 'low')} tone={cn(tone === 'danger' ? 'bg-rose-50 text-rose-700' : tone === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700')} />
              <StatTile label="Unusual patterns" value={data.suspiciousReturnIds?.length || 0} tone="bg-indigo-50 text-indigo-700" />
            </div>
            <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">{data.summary}</p>
            {data.reasonDistribution?.length ? (
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="mb-3 text-sm font-semibold text-slate-700">Return reason distribution</p>
                <BarsChart data={data.reasonDistribution.map((r) => ({ name: r.reason, count: r.count }))} xKey="name" yKey="count" vertical height={Math.max(220, (data.reasonDistribution.length || 1) * 40)} />
              </div>
            ) : null}
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-600"><AlertTriangle size={13} /> Flags</p>
                <InfoList items={data.flags} icon={AlertTriangle} />
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Recommendations</p>
                <InfoList items={data.recommendations} icon={Undo2} />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
};

export default {
  DemandFeature, InventoryFeature, SalesForecastFeature, BehaviorFeature,
  SentimentFeature, ReviewSummaryFeature, ReturnsFeature,
};
