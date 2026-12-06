import { useEffect, useState } from 'react';
import { Users, Eye, Award, Gift, Star } from 'lucide-react';
import {
  Button, Card, Badge, Input, Select, SearchInput,
  TableSkeleton, ErrorState, EmptyState, Modal, Pagination, Avatar, Skeleton,
} from '../../components/ui/index.jsx';
import { PageHeader, SectionHeading } from '../../components/common/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { customerService, loyaltyService, reportService } from '../../lib/services.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency, formatNumber, formatDate, titleCase } from '../../lib/utils.js';

const LIMIT = 10;
const TIER_VARIANT = {
  bronze: 'neutral',
  silver: 'info',
  gold: 'warning',
  platinum: 'brand',
  diamond: 'brand',
};

const AdminCustomers = () => {
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [loyalty, setLoyalty] = useState({ points: '', action: 'earn', description: '' });

  const [loadDetail, { loading: detailLoading }] = useAsyncAction();
  const [adjust, { loading: adjusting }] = useAsyncAction();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 400);
    return () => clearTimeout(t);
  }, [q]);

  const list = useFetch(
    () => customerService.list({ page, limit: LIMIT, q: debouncedQ || undefined }),
    [page, debouncedQ]
  );
  const activity = useFetch(() => reportService.customerActivity(), []);

  const customers = list.data?.data || [];
  const pagination = list.data?.pagination || {};
  const topCustomers = (activity.data?.data || []).slice(0, 5);

  const openDetail = async (customer) => {
    setDetailOpen(true);
    setDetail(null);
    setLoyalty({ points: '', action: 'earn', description: '' });
    try {
      const res = await loadDetail(() => customerService.get(customer._id || customer.id));
      setDetail(res?.data || null);
    } catch (err) {
      toast.error('Could not load customer', err?.message);
    }
  };

  const submitLoyalty = async () => {
    const points = Number(loyalty.points);
    if (!points || points <= 0) {
      toast.error('Invalid points', 'Enter a positive number of points.');
      return;
    }
    const userId = detail?.user?._id || detail?.user || detail?._id;
    try {
      await adjust(() =>
        loyaltyService.adjust({
          userId,
          points,
          action: loyalty.action,
          description: loyalty.description || undefined,
        })
      );
      toast.success('Loyalty adjusted', `${titleCase(loyalty.action)} ${points} points.`);
      setLoyalty({ points: '', action: 'earn', description: '' });
      const res = await loadDetail(() => customerService.get(detail?._id || detail?.id));
      setDetail(res?.data || detail);
      list.refresh();
    } catch (err) {
      toast.error('Adjustment failed', err?.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Customers" subtitle="Understand and reward your mall shoppers." icon={Users} />

      <div>
        <SectionHeading title="Top customers" subtitle="Highest spenders across the mall" />
        {activity.loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
          </div>
        ) : topCustomers.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {topCustomers.map((c, i) => (
              <Card key={c.customerId} className="p-4">
                <div className="flex items-center gap-3">
                  <Avatar name={c.name} size={38} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{c.name}</p>
                    <p className="truncate text-xs text-slate-400">{formatNumber(c.orders)} orders</p>
                  </div>
                  <span className="ml-auto text-xs font-bold text-slate-300">#{i + 1}</span>
                </div>
                <p className="mt-3 text-base font-bold text-slate-900 tabular-nums">{formatCurrency(c.spent, { compact: true })}</p>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState title="No customer activity yet" description="Insights appear once customers start ordering." />
        )}
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search customers by name or email…" />
          </div>
          <div className="flex items-center justify-end sm:col-span-2">
            <span className="text-xs text-slate-400">{pagination.total ?? customers.length} customers</span>
          </div>
        </div>
      </Card>

      {list.loading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !customers.length ? (
        <EmptyState icon={Users} title="No customers found" description="Try a different search." />
      ) : (
        <Card className="overflow-hidden">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Tier</th>
                  <th className="text-right">Points</th>
                  <th className="text-right">Orders</th>
                  <th className="text-right">Spent</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c._id || c.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={c.name} src={c.avatar} size={36} />
                        <div className="min-w-0 max-w-[180px]">
                          <p className="truncate font-semibold text-slate-800">{c.name}</p>
                          <p className="truncate text-xs text-slate-400">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td><Badge variant={TIER_VARIANT[c.tier] || 'neutral'}>{titleCase(c.tier || 'member')}</Badge></td>
                    <td className="text-right tabular-nums text-slate-600">{formatNumber(c.loyaltyPoints)}</td>
                    <td className="text-right tabular-nums text-slate-600">{formatNumber(c.ordersCount)}</td>
                    <td className="text-right font-semibold tabular-nums text-slate-800">{formatCurrency(c.totalSpent)}</td>
                    <td className="whitespace-nowrap text-xs text-slate-500">{formatDate(c.createdAt)}</td>
                    <td><Badge variant={c.isActive ? 'success' : 'neutral'}>{c.isActive ? 'Active' : 'Inactive'}</Badge></td>
                    <td>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => openDetail(c)}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600"
                          title="View customer"
                        >
                          <Eye size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Pagination page={pagination.page || page} pages={pagination.pages || 0} onChange={setPage} />

      <Modal open={detailOpen} onClose={() => setDetailOpen(false)} title="Customer details" size="lg">
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 rounded-2xl" />
            <Skeleton className="h-32 rounded-2xl" />
          </div>
        ) : detail ? (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar name={detail.name || detail.user?.name} src={detail.avatar || detail.user?.avatar} size={56} />
              <div className="min-w-0">
                <p className="text-base font-bold text-slate-900">{detail.name || detail.user?.name}</p>
                <p className="truncate text-sm text-slate-500">{detail.email || detail.user?.email}</p>
                <div className="mt-1">
                  <Badge variant={TIER_VARIANT[detail.loyaltyTier || detail.tier] || 'neutral'}>
                    {titleCase(detail.loyaltyTier || detail.tier || 'member')}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-brand-50 px-4 py-3 text-brand-700">
                <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">Total spent</p>
                <p className="mt-1 text-lg font-bold tabular-nums">{formatCurrency(detail.totalSpent)}</p>
              </div>
              <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-700">
                <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">Orders</p>
                <p className="mt-1 text-lg font-bold tabular-nums">{formatNumber(detail.ordersCount)}</p>
              </div>
              <div className="rounded-xl bg-indigo-50 px-4 py-3 text-indigo-700">
                <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70">Loyalty points</p>
                <p className="mt-1 text-lg font-bold tabular-nums">{formatNumber(detail.loyaltyPoints)}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Gift size={15} className="text-brand-500" /> Adjust loyalty points
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  label="Points"
                  type="number"
                  value={loyalty.points}
                  onChange={(e) => setLoyalty((l) => ({ ...l, points: e.target.value }))}
                  placeholder="e.g. 100"
                />
                <Select
                  label="Action"
                  value={loyalty.action}
                  onChange={(e) => setLoyalty((l) => ({ ...l, action: e.target.value }))}
                >
                  <option value="earn">Earn</option>
                  <option value="redeem">Redeem</option>
                </Select>
                <Input
                  label="Description"
                  value={loyalty.description}
                  onChange={(e) => setLoyalty((l) => ({ ...l, description: e.target.value }))}
                  placeholder="Optional note"
                />
              </div>
              <div className="mt-3 flex justify-end">
                <Button icon={Award} loading={adjusting} onClick={submitLoyalty}>Apply adjustment</Button>
              </div>
            </div>

            {detail.preferences && Object.keys(detail.preferences).length ? (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Preferences</p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(detail.preferences).map(([k, v]) => (
                    <Badge key={k} variant="neutral">{titleCase(k)}: {Array.isArray(v) ? v.join(', ') : String(v)}</Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {detail.recentlyViewed?.length ? (
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <Star size={13} /> Recently viewed
                </p>
                <div className="space-y-2">
                  {detail.recentlyViewed.map((p, i) => (
                    <div key={p._id || i} className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5">
                      <span className="truncate text-sm text-slate-700">{p.name || p.product?.name || 'Product'}</span>
                      {p.price != null ? <span className="text-sm font-semibold tabular-nums text-slate-800">{formatCurrency(p.price)}</span> : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-slate-400">No details available.</p>
        )}
      </Modal>
    </div>
  );
};

export default AdminCustomers;
