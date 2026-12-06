import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Package, ArrowRight } from 'lucide-react';
import { useFetch } from '../../hooks/useApi.js';
import { orderService } from '../../lib/services.js';
import { formatCurrency, formatDate, pluralize, titleCase } from '../../lib/utils.js';
import { Card, Tabs, Pagination, StatusBadge, SkeletonCard, EmptyState, ErrorState, Button } from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { ORDER_STATUSES } from '../../lib/constants.js';

const Orders = () => {
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  const { data, loading, error, refresh } = useFetch(
    () => orderService.myOrders({ page, limit, status: status === 'all' ? undefined : status }),
    [page, status]
  );

  const orders = data?.data || [];
  const pagination = data?.pagination;

  const tabs = [{ key: 'all', label: 'All' }, ...ORDER_STATUSES.map((s) => ({ key: s, label: titleCase(s) }))];

  return (
    <div className="space-y-6">
      <PageHeader title="My Orders" subtitle="Track and manage your purchases" icon={ShoppingBag} />

      <Tabs tabs={tabs} active={status} onChange={(s) => { setStatus(s); setPage(1); }} />

      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !orders.length ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders found"
          description={status === 'all' ? 'You have not placed any orders yet.' : `No orders with status "${titleCase(status)}".`}
          action={<Link to="/customer/catalog" className="btn-primary btn-sm">Start shopping</Link>}
        />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Card key={o._id || o.id} hover className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <span className="kpi-chip hidden bg-brand-50 text-brand-600 sm:flex"><Package size={20} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-800">{o.orderNumber}</p>
                    <StatusBadge status={o.status} />
                    <StatusBadge status={o.paymentStatus} type="payment" />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(o.placedAt)} · {pluralize(o.itemCount ?? o.items?.length ?? 0, 'item')}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wide text-slate-400">Total</p>
                    <p className="text-sm font-bold text-slate-900 tabular-nums">{formatCurrency(o.grandTotal)}</p>
                  </div>
                  <Link to={`/customer/orders/${o._id || o.id}`} className="btn-secondary btn-sm">
                    View details <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination page={pagination?.page || 1} pages={pagination?.pages || 1} onChange={setPage} />
    </div>
  );
};

export default Orders;
