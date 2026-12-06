import { useState } from 'react';
import { Undo2, ShieldAlert } from 'lucide-react';
import {
  Button, Card, Badge, StatusBadge, Textarea, Select,
  TableSkeleton, ErrorState, EmptyState, Modal, Pagination, Tabs,
} from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { returnService } from '../../lib/services.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency, formatDateTime, titleCase } from '../../lib/utils.js';
import { RETURN_STATUSES } from '../../lib/constants.js';

const LIMIT = 10;

const RETURN_TRANSITIONS = {
  requested: ['approved', 'rejected'],
  approved: ['rejected', 'picked_up'],
  picked_up: ['refund_initiated', 'refunded'],
  refund_initiated: ['refunded'],
  refunded: ['completed'],
  rejected: [],
  completed: [],
};

const riskPct = (score = 0) => (score <= 1 ? Math.round(score * 100) : Math.round(score));

const riskTone = (r) => {
  const pct = riskPct(r.aiRiskScore ?? 0);
  if (r.isSuspicious || pct >= 60) return 'danger';
  if (pct >= 30) return 'warning';
  return 'success';
};

const AdminReturns = () => {
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');

  const [target, setTarget] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');

  const [save, { loading: saving }] = useAsyncAction();

  const list = useFetch(
    () => returnService.allReturns({ page, limit: LIMIT, status: status === 'all' ? undefined : status }),
    [page, status]
  );

  const returns = list.data?.data || [];
  const pagination = list.data?.pagination || {};

  const tabs = [{ key: 'all', label: 'All' }, ...RETURN_STATUSES.map((s) => ({ key: s, label: titleCase(s) }))];

  const openUpdate = (ret) => {
    const options = RETURN_TRANSITIONS[ret.status] || [];
    setTarget(ret);
    setNewStatus(options[0] || '');
    setNote('');
  };

  const submit = async () => {
    if (!newStatus) {
      toast.error('No transition available', 'This return cannot be progressed further.');
      return;
    }
    if (newStatus === 'rejected' && !note.trim()) {
      toast.error('Note required', 'A note is required when rejecting a return.');
      return;
    }
    try {
      await save(() => returnService.updateStatus(target._id, { status: newStatus, note: note || undefined }));
      toast.success('Return updated', `Status set to ${titleCase(newStatus)}.`);
      setTarget(null);
      list.refresh();
    } catch (err) {
      toast.error('Update failed', err?.message);
    }
  };

  const options = target ? RETURN_TRANSITIONS[target.status] || [] : [];
  const rejectNeedsNote = newStatus === 'rejected' && !note.trim();

  return (
    <div className="space-y-5">
      <PageHeader title="Returns" subtitle="Review and resolve return requests across the mall." icon={Undo2} />

      <Card className="p-4">
        <Tabs tabs={tabs} active={status} onChange={(k) => { setStatus(k); setPage(1); }} />
      </Card>

      {list.loading ? (
        <TableSkeleton rows={8} cols={7} />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !returns.length ? (
        <EmptyState icon={Undo2} title="No returns found" description="Return requests will appear here once raised." />
      ) : (
        <Card className="overflow-hidden">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Return</th>
                  <th>Product</th>
                  <th>Customer</th>
                  <th className="text-center">Qty</th>
                  <th>Reason</th>
                  <th className="text-right">Refund</th>
                  <th>Risk</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {returns.map((r) => (
                  <tr key={r._id}>
                    <td className="whitespace-nowrap">
                      <p className="font-semibold text-slate-800">{r.returnNumber}</p>
                      <p className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</p>
                    </td>
                    <td>
                      <div className="flex items-center gap-3">
                        {r.product?.images?.[0] ? (
                          <img src={r.product.images[0]} alt={r.productName} className="h-9 w-9 rounded-lg object-cover" />
                        ) : null}
                        <span className="text-sm text-slate-700">{r.product?.name || r.productName || '—'}</span>
                      </div>
                    </td>
                    <td>
                      <div className="min-w-0">
                        <p className="truncate text-sm text-slate-700">{r.customer?.name || '—'}</p>
                        <p className="truncate text-xs text-slate-400">{r.customer?.email}</p>
                      </div>
                    </td>
                    <td className="text-center tabular-nums text-slate-600">{r.quantity ?? 1}</td>
                    <td className="max-w-[180px] text-sm text-slate-500">
                      <span className="line-clamp-2">{r.reason || '—'}</span>
                    </td>
                    <td className="text-right font-semibold tabular-nums text-slate-800">{formatCurrency(r.refundAmount)}</td>
                    <td>
                      {r.aiRiskScore != null ? (
                        <Badge variant={riskTone(r)}>
                          <ShieldAlert size={12} /> {riskPct(r.aiRiskScore)}%
                        </Badge>
                      ) : (
                        <Badge variant="neutral">—</Badge>
                      )}
                    </td>
                    <td><StatusBadge status={r.status} type="return" /></td>
                    <td>
                      <div className="flex justify-end">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={!(RETURN_TRANSITIONS[r.status] || []).length}
                          onClick={() => openUpdate(r)}
                        >
                          Update
                        </Button>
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

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={`Return ${target?.returnNumber || ''}`}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button>
            <Button loading={saving} onClick={submit} disabled={!newStatus || rejectNeedsNote}>Update status</Button>
          </>
        }
      >
        {target ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={target.status} type="return" />
              <Badge variant={riskTone(target)}>
                <ShieldAlert size={12} /> Risk {riskPct(target.aiRiskScore || 0)}%
              </Badge>
              {target.isSuspicious ? <Badge variant="danger">Suspicious</Badge> : null}
            </div>

            {target.aiFlags?.length ? (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Flags</p>
                <div className="flex flex-wrap gap-1.5">
                  {target.aiFlags.map((f, i) => (
                    <Badge key={i} variant="warning">{typeof f === 'string' ? f : f.label || f.reason}</Badge>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="New status" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                {options.length ? (
                  options.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)
                ) : (
                  <option value="">No transitions available</option>
                )}
              </Select>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Refund amount</p>
                <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{formatCurrency(target.refundAmount)}</p>
              </div>
            </div>

            <Textarea
              label="Note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={newStatus === 'rejected' ? 'Reason for rejection (required)…' : 'Optional note…'}
              error={rejectNeedsNote ? 'A note is required when rejecting.' : undefined}
            />

            {target.statusHistory?.length ? (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Status history</p>
                <ol className="space-y-3 border-l border-slate-200 pl-4">
                  {target.statusHistory.map((h, i) => (
                    <li key={i} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-500" />
                      <p className="text-sm font-medium text-slate-700">{titleCase(h.status || h.value || '—')}</p>
                      {h.note ? <p className="text-xs text-slate-500">{h.note}</p> : null}
                      <p className="text-[11px] text-slate-400">{formatDateTime(h.at || h.createdAt || h.date)}</p>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default AdminReturns;
