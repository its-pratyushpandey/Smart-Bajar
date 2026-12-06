import { Fragment, useState } from 'react';
import { Undo2, ChevronDown, ChevronRight, ShieldAlert, Save } from 'lucide-react';
import { PageHeader } from '../../components/common/index.jsx';
import {
  Button,
  Card,
  StatusBadge,
  Badge,
  Tabs,
  Select,
  Textarea,
  Modal,
  Pagination,
  TableSkeleton,
  EmptyState,
  ErrorState,
} from '../../components/ui/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { returnService } from '../../lib/services.js';
import { RETURN_STATUSES } from '../../lib/constants.js';
import { formatCurrency, formatDate, formatDateTime, titleCase } from '../../lib/utils.js';

const LIMIT = 10;

const TRANSITIONS = {
  requested: ['approved', 'rejected'],
  approved: ['rejected', 'picked_up'],
  picked_up: ['refund_initiated', 'refunded'],
  refund_initiated: ['refunded'],
  refunded: ['completed'],
  rejected: [],
  completed: [],
};

const statusTabs = [{ key: '', label: 'All' }, ...RETURN_STATUSES.map((s) => ({ key: s, label: titleCase(s) }))];

const riskTone = (score = 0) => (score >= 60 ? 'danger' : score >= 30 ? 'warning' : 'success');

export default function ShopReturns() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [expanded, setExpanded] = useState(null);

  const [target, setTarget] = useState(null);
  const [selected, setSelected] = useState('');
  const [note, setNote] = useState('');
  const [saving, savingAction] = useAsyncAction();

  const { data, loading, error, refresh } = useFetch(
    () => returnService.allReturns({ page, limit: LIMIT, status: status || undefined }),
    [page, status]
  );

  const returns = data?.data || [];
  const pagination = data?.pagination;

  const options = target ? TRANSITIONS[target.status] || [] : [];

  const openUpdate = (ret, preset) => {
    const opts = TRANSITIONS[ret.status] || [];
    setTarget(ret);
    setSelected(preset || opts[0] || '');
    setNote('');
  };

  const submit = async () => {
    if (!selected) {
      toast.error('Select a status', 'Choose the next status for this return.');
      return;
    }
    if (selected === 'rejected' && !note.trim()) {
      toast.error('Note required', 'Please add a reason for rejecting this return.');
      return;
    }
    await saving(async () => {
      await returnService.updateStatus(target._id, { status: selected, note: note.trim() });
      toast.success('Return updated', `Marked as ${titleCase(selected)}.`);
      setTarget(null);
      await refresh();
    }).catch((err) => toast.error('Update failed', err?.message || savingAction.error));
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Returns" subtitle="Review and process return requests" icon={Undo2} />

      <Tabs tabs={statusTabs} active={status} onChange={(key) => { setStatus(key); setPage(1); }} />

      <Card>
        {loading ? (
          <div className="p-5"><TableSkeleton rows={6} cols={6} /></div>
        ) : error ? (
          <div className="p-5"><ErrorState message={error} onRetry={refresh} /></div>
        ) : returns.length === 0 ? (
          <div className="p-5"><EmptyState icon={Undo2} title="No return requests" description="Return requests from customers will appear here." /></div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="w-8" />
                  <th>Return</th>
                  <th>Product</th>
                  <th>Customer</th>
                  <th className="text-right">Qty</th>
                  <th>Reason</th>
                  <th className="text-right">Refund</th>
                  <th>Risk</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {returns.map((r) => {
                  const opts = TRANSITIONS[r.status] || [];
                  const isOpen = expanded === r._id;
                  return (
                    <Fragment key={r._id}>
                      <tr>
                        <td>
                          <button
                            type="button"
                            onClick={() => setExpanded(isOpen ? null : r._id)}
                            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                            aria-label="Toggle history"
                          >
                            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </button>
                        </td>
                        <td className="font-semibold text-slate-800">{r.returnNumber}</td>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                              {r.product?.images?.[0] ? (
                                <img src={r.product.images[0]} alt={r.productName} className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-sm font-bold text-slate-300">{(r.productName || 'P')[0]}</div>
                              )}
                            </div>
                            <p className="line-clamp-2 max-w-[180px] text-slate-700">{r.productName}</p>
                          </div>
                        </td>
                        <td>
                          <p className="font-medium text-slate-700">{r.customer?.name || '—'}</p>
                          <p className="text-xs text-slate-400">{r.customer?.email}</p>
                        </td>
                        <td className="text-right tabular-nums">{r.quantity}</td>
                        <td className="max-w-[180px]"><span className="line-clamp-2 text-slate-600">{r.reason}</span></td>
                        <td className="text-right font-semibold tabular-nums">{formatCurrency(r.refundAmount)}</td>
                        <td>
                          <div className="flex flex-col items-start gap-1">
                            <Badge variant={riskTone(r.aiRiskScore)}>Risk {r.aiRiskScore ?? 0}</Badge>
                            {r.isSuspicious ? <Badge variant="danger"><ShieldAlert size={11} /> Suspicious</Badge> : null}
                          </div>
                        </td>
                        <td><StatusBadge status={r.status} type="return" /></td>
                        <td className="text-xs text-slate-500">{formatDate(r.createdAt)}</td>
                        <td>
                          <div className="flex flex-wrap justify-end gap-1">
                            {opts.length ? (
                              opts.map((s) => (
                                <Button
                                  key={s}
                                  size="sm"
                                  variant={s === 'rejected' ? 'danger' : s === 'approved' ? 'success' : 'secondary'}
                                  onClick={() => openUpdate(r, s)}
                                >
                                  {titleCase(s)}
                                </Button>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400">No action</span>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isOpen ? (
                        <tr key={`${r._id}-history`} className="bg-slate-50/60">
                          <td colSpan={11} className="px-4 py-4">
                            <div className="grid gap-4 lg:grid-cols-2">
                              <div>
                                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Status history</p>
                                <ol className="space-y-3">
                                  {(r.statusHistory || []).map((h, i) => (
                                    <li key={i} className="flex gap-3">
                                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                                      <div>
                                        <p className="text-sm font-medium text-slate-700">{titleCase(h.status)}</p>
                                        {h.note ? <p className="text-xs text-slate-500">{h.note}</p> : null}
                                        <p className="text-[11px] text-slate-400">{formatDateTime(h.at || h.createdAt)}</p>
                                      </div>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                              <div className="space-y-3">
                                {r.description ? (
                                  <div>
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Customer notes</p>
                                    <p className="text-sm text-slate-600">{r.description}</p>
                                  </div>
                                ) : null}
                                {r.aiFlags?.length ? (
                                  <div>
                                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Flags</p>
                                    <div className="flex flex-wrap gap-1.5">
                                      {r.aiFlags.map((f) => <Badge key={f} variant="warning">{f}</Badge>)}
                                    </div>
                                  </div>
                                ) : null}
                                {r.resolutionNote ? (
                                  <div>
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Resolution note</p>
                                    <p className="text-sm text-slate-600">{r.resolutionNote}</p>
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pagination && returns.length ? (
          <div className="border-t border-slate-100 px-5 py-4">
            <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
          </div>
        ) : null}
      </Card>

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title="Update return status"
        footer={<><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button icon={Save} loading={saving} onClick={submit}>Confirm</Button></>}
      >
        {target ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
              <span>{target.returnNumber}</span>
              <span>·</span>
              <StatusBadge status={target.status} type="return" />
            </div>
            <Select label="Next status" value={selected} onChange={(e) => setSelected(e.target.value)}>
              {options.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
            </Select>
            <Textarea
              label={selected === 'rejected' ? 'Reason (required)' : 'Note (optional)'}
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={selected === 'rejected' ? 'Explain why this return is being rejected…' : 'Add a note for the customer…'}
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
