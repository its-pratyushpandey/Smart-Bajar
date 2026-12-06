import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Undo2, ChevronDown } from 'lucide-react';
import { useFetch } from '../../hooks/useApi.js';
import { returnService } from '../../lib/services.js';
import { cn, formatCurrency, formatDate, formatDateTime, titleCase } from '../../lib/utils.js';
import { Card, Tabs, Pagination, StatusBadge, SkeletonCard, EmptyState, ErrorState } from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { RETURN_STATUSES } from '../../lib/constants.js';

const Returns = () => {
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [expanded, setExpanded] = useState(null);

  const { data, loading, error, refresh } = useFetch(
    () => returnService.myReturns({ page, limit, status: status === 'all' ? undefined : status }),
    [page, status]
  );

  const returns = data?.data || [];
  const pagination = data?.pagination;

  const tabs = [{ key: 'all', label: 'All' }, ...RETURN_STATUSES.map((s) => ({ key: s, label: titleCase(s) }))];

  return (
    <div className="space-y-6">
      <PageHeader title="Returns" subtitle="Track refunds and return requests" />

      <Tabs tabs={tabs} active={status} onChange={(s) => { setStatus(s); setPage(1); }} />

      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !returns.length ? (
        <EmptyState
          icon={Undo2}
          title="No returns found"
          description={status === 'all' ? 'You have not raised any return requests yet.' : `No returns with status "${titleCase(status)}".`}
          action={<Link to="/customer/orders" className="btn-secondary btn-sm">View orders</Link>}
        />
      ) : (
        <div className="space-y-3">
          {returns.map((r) => {
            const image = r.product?.images?.[0];
            const name = r.productName || r.product?.name || 'Product';
            const open = expanded === (r._id || r.id);
            return (
              <Card key={r._id || r.id} className="overflow-hidden">
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {image ? (
                      <img src={image} alt={name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-lg font-bold text-slate-300">{name[0]}</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{r.returnNumber}</p>
                      <StatusBadge status={r.status} type="return" />
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm text-slate-700">{name}</p>
                    <p className="text-xs text-slate-500">Qty {r.quantity} · {r.reason}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Requested {formatDate(r.createdAt)}{r.orderNumber ? ` · Order ${r.orderNumber}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <div className="sm:text-right">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Refund</p>
                      <p className="text-sm font-semibold text-slate-900 tabular-nums">{formatCurrency(r.refundAmount || 0)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpanded(open ? null : (r._id || r.id))}
                      className="btn-ghost btn-sm"
                    >
                      History <ChevronDown size={14} className={cn('transition', open && 'rotate-180')} />
                    </button>
                  </div>
                </div>

                {open ? (
                  <div className="border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5">
                    {(r.statusHistory || []).length ? (
                      <ol className="space-y-0">
                        {r.statusHistory.map((h, i, arr) => (
                          <li key={i} className="flex gap-3">
                            <div className="flex flex-col items-center">
                              <span className="mt-1 h-2.5 w-2.5 rounded-full bg-brand-600" />
                              {i < arr.length - 1 ? <span className="my-1 w-0.5 flex-1 bg-slate-200" style={{ minHeight: 20 }} /> : null}
                            </div>
                            <div className="pb-4">
                              <p className="text-sm font-semibold text-slate-800">{titleCase(h.status)}</p>
                              {h.note ? <p className="text-xs text-slate-500">{h.note}</p> : null}
                              {h.at ? <p className="text-xs text-slate-400">{formatDateTime(h.at)}</p> : null}
                            </div>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="text-sm text-slate-400">No status updates yet.</p>
                    )}

                    {r.resolutionNote ? (
                      <p className="mt-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Resolution: </span>{r.resolutionNote}
                      </p>
                    ) : null}
                    {r.refundMethod ? (
                      <p className="mt-2 text-xs text-slate-500">
                        Refund method: {titleCase(r.refundMethod)}{r.refundTransactionId ? ` · ${r.refundTransactionId}` : ''}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <Pagination page={pagination?.page || 1} pages={pagination?.pages || 1} onChange={setPage} />
    </div>
  );
};

export default Returns;
