import { useMemo, useState } from 'react';
import { Wallet, Gift, TrendingUp, Info, Sparkles } from 'lucide-react';
import { useFetch } from '../../hooks/useApi.js';
import { loyaltyService } from '../../lib/services.js';
import { cn, formatCurrency, formatNumber, formatDate } from '../../lib/utils.js';
import { Card, CardHeader, Badge, Progress, Tabs, Pagination, SkeletonCard, TableSkeleton, EmptyState, ErrorState } from '../../components/ui/index.jsx';
import { PageHeader, KpiCard } from '../../components/common/index.jsx';

const TYPE_VARIANT = { earn: 'success', redeem: 'warning', adjust: 'info' };

const Loyalty = () => {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [type, setType] = useState('all');

  const balanceRes = useFetch(() => loyaltyService.balance(), []);
  const historyRes = useFetch(() => loyaltyService.history({ page, limit, type: type === 'all' ? undefined : type }), [page, type]);
  const valueRes = useFetch(() => loyaltyService.value(), []);

  const balance = balanceRes.data?.data;
  const value = valueRes.data?.data;
  const transactions = historyRes.data?.data || [];
  const pagination = historyRes.data?.pagination;

  const tiers = balance?.tiers || [];
  const tierInfo = useMemo(() => {
    if (!balance || !tiers.length) return null;
    const sorted = [...tiers].sort((a, b) => (a.threshold || 0) - (b.threshold || 0));
    const idx = sorted.findIndex((t) => t.name === balance.tier);
    const current = sorted[idx < 0 ? 0 : idx];
    const next = idx >= 0 ? sorted[idx + 1] : sorted[1];
    const span = next ? (next.threshold - (current?.threshold || 0)) : 1;
    const progress = next ? Math.min(100, Math.max(0, ((balance.points - (current?.threshold || 0)) / span) * 100)) : 100;
    return { current, next, progress };
  }, [balance, tiers]);

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'earn', label: 'Earned' },
    { key: 'redeem', label: 'Redeemed' },
    { key: 'adjust', label: 'Adjusted' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Loyalty & Rewards" subtitle="Earn points, unlock tiers and redeem rewards" icon={Wallet} />

      {balanceRes.loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : balanceRes.error ? (
        <ErrorState message={balanceRes.error} onRetry={balanceRes.refresh} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Available points" value={formatNumber(balance?.points)} icon={Wallet} tone="brand" />
            <KpiCard label="Point value" value={formatCurrency(balance?.monetaryValue || 0)} icon={Gift} tone="success" hint="Redeemable now" />
            <KpiCard label="Lifetime points" value={formatNumber(balance?.lifetimePoints)} icon={TrendingUp} tone="accent" />
            <KpiCard label="Current tier" value={balance?.tier ? String(balance.tier).toUpperCase() : '—'} icon={Sparkles} tone="info" />
          </div>

          <Card>
            <CardHeader title="Tier progress" subtitle="Spend more to unlock the next tier" icon={Sparkles} />
            <div className="p-5">
              {tierInfo?.current ? (
                <>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{String(tierInfo.current.name).toUpperCase()}</span>
                    {tierInfo.next ? (
                      <span className="text-slate-500">
                        {formatNumber(Math.max(0, tierInfo.next.threshold - (balance?.points || 0)))} points to <strong className="text-slate-700">{String(tierInfo.next.name).toUpperCase()}</strong>
                      </span>
                    ) : <span className="text-emerald-600">Top tier reached</span>}
                  </div>
                  <Progress value={tierInfo.progress} className="mt-3" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {tiers.map((t) => (
                      <Badge key={t.name} variant={t.name === balance?.tier ? 'brand' : 'neutral'}>
                        {String(t.name).toUpperCase()} · {formatNumber(t.threshold)} pts
                      </Badge>
                    ))}
                  </div>
                </>
              ) : <p className="text-sm text-slate-400">Tier information unavailable.</p>}
            </div>
          </Card>
        </>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* History */}
        <Card className="lg:col-span-2">
          <CardHeader title="Points history" subtitle="Every earn and redemption" icon={TrendingUp} />
          <div className="px-5 pt-4"><Tabs tabs={tabs} active={type} onChange={(t) => { setType(t); setPage(1); }} /></div>
          <div className="p-5">
            {historyRes.loading ? (
              <TableSkeleton rows={6} cols={4} />
            ) : historyRes.error ? (
              <ErrorState message={historyRes.error} onRetry={historyRes.refresh} />
            ) : !transactions.length ? (
              <EmptyState icon={Wallet} title="No transactions yet" description="Your loyalty activity will appear here." />
            ) : (
              <>
                <div className="hidden md:block table-wrap rounded-xl border border-slate-200">
                  <table className="table">
                    <thead>
                      <tr><th>Type</th><th>Points</th><th>Balance</th><th>Description</th><th>Date</th></tr>
                    </thead>
                    <tbody>
                      {transactions.map((t) => (
                        <tr key={t._id || t.id}>
                          <td><Badge variant={TYPE_VARIANT[t.type] || 'neutral'}>{String(t.type || '').toUpperCase()}</Badge></td>
                          <td className={cn('font-semibold tabular-nums', t.points >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
                            {t.points >= 0 ? '+' : ''}{formatNumber(t.points)}
                          </td>
                          <td className="tabular-nums text-slate-600">{formatNumber(t.balanceAfter)}</td>
                          <td className="text-slate-600">{t.description || '—'}</td>
                          <td className="whitespace-nowrap text-slate-500">{formatDate(t.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-2.5 md:hidden">
                  {transactions.map((t) => (
                    <div key={t._id || t.id} className="rounded-xl border border-slate-200 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={TYPE_VARIANT[t.type] || 'neutral'}>{String(t.type || '').toUpperCase()}</Badge>
                        <span className={cn('text-sm font-semibold tabular-nums', t.points >= 0 ? 'text-emerald-600' : 'text-rose-600')}>
                          {t.points >= 0 ? '+' : ''}{formatNumber(t.points)} pts
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-600">{t.description || '—'}</p>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                        <span>Balance: {formatNumber(t.balanceAfter)}</span>
                        <span>{formatDate(t.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            <Pagination page={pagination?.page || 1} pages={pagination?.pages || 1} onChange={setPage} className="mt-4" />
          </div>
        </Card>

        {/* Explainer */}
        <Card>
          <CardHeader title="How it works" subtitle="Earning & redeeming rewards" icon={Info} />
          <div className="space-y-3 p-5 text-sm text-slate-600">
            <div className="rounded-2xl bg-brand-50/60 px-3.5 py-3">
              <p className="font-semibold text-brand-800">Earn</p>
              <p className="mt-0.5 text-xs text-brand-700">Collect points on every completed order across all mall shops.</p>
            </div>
            <div className="rounded-2xl bg-emerald-50/60 px-3.5 py-3">
              <p className="font-semibold text-emerald-800">Redeem</p>
              <p className="mt-0.5 text-xs text-emerald-700">Apply your points at checkout for instant discounts.</p>
            </div>
            <div className="rounded-2xl bg-slate-50 px-3.5 py-3">
              <p className="font-semibold text-slate-800">Value</p>
              <p className="mt-0.5 text-xs text-slate-600">
                {value?.pointsPerUnit
                  ? `Every ${formatNumber(value.pointsPerUnit)} points = ${formatCurrency(1)} in savings.`
                  : 'Points convert to savings at checkout.'}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Loyalty;
