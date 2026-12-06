import { Fragment, useEffect, useState } from 'react';
import { Wallet, ChevronDown, ChevronRight, RotateCcw, BadgeCheck } from 'lucide-react';
import {
  Button, Card, CardHeader, Badge, StatusBadge, Input, Textarea, Select,
  TableSkeleton, ErrorState, EmptyState, Modal, Pagination, Skeleton,
} from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { paymentService } from '../../lib/services.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatCurrency, formatDateTime, titleCase } from '../../lib/utils.js';
import { PAYMENT_METHODS } from '../../lib/constants.js';

const LIMIT = 10;
const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'];

const methodLabel = (value) => PAYMENT_METHODS.find((m) => m.value === value)?.label || titleCase(value || 'unknown');

const AdminPayments = () => {
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [refund, setRefund] = useState(null);
  const [refundForm, setRefundForm] = useState({ amount: '', reason: '', method: 'card' });

  const [save, { loading: saving }] = useAsyncAction();
  const [paying, { loading: payingId }] = useAsyncAction();

  useEffect(() => {
    setExpanded(null);
  }, [page]);

  const list = useFetch(
    () => paymentService.list({ page, limit: LIMIT, status: status || undefined, method: method || undefined }),
    [page, status, method]
  );
  const summary = useFetch(() => paymentService.summary(), []);

  const payments = list.data?.data || [];
  const pagination = list.data?.pagination || {};
  const sum = summary.data?.data || {};
  const byMethod = sum.byMethod || {};

  const openRefund = (payment) => {
    setRefund(payment);
    setRefundForm({ amount: String(payment.amount ?? ''), reason: '', method: payment.method || 'card' });
  };

  const submitRefund = async () => {
    const amount = Number(refundForm.amount);
    if (!amount || amount <= 0) {
      toast.error('Invalid amount', 'Enter a positive refund amount.');
      return;
    }
    if (!refundForm.reason.trim()) {
      toast.error('Reason required', 'Please provide a refund reason.');
      return;
    }
    try {
      await save(() => paymentService.refund(refund._id, { amount, reason: refundForm.reason.trim(), method: refundForm.method }));
      toast.success('Refund processed', formatCurrency(amount));
      setRefund(null);
      list.refresh();
      summary.refresh();
    } catch (err) {
      toast.error('Refund failed', err?.message);
    }
  };

  const markPaid = async (payment) => {
    try {
      await paying(() => paymentService.markPaid(payment._id));
      toast.success('Marked as paid', payment.orderNumber || 'Payment');
      list.refresh();
      summary.refresh();
    } catch (err) {
      toast.error('Update failed', err?.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Payments" subtitle="Monitor collections, refunds and settlements." icon={Wallet} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summary.loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[120px] rounded-2xl" />)
        ) : (
          <>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Total collected</p>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{formatCurrency(sum.totalCollected)}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Total refunded</p>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{formatCurrency(sum.totalRefunded)}</p>
            </div>
            {Object.entries(byMethod).slice(0, 2).map(([key, value]) => (
              <div key={key} className="card p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{methodLabel(key)}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{formatCurrency(value)}</p>
              </div>
            ))}
          </>
        )}
      </div>

      {Object.keys(byMethod).length > 2 ? (
        <Card>
          <CardHeader title="Collections by method" subtitle="Total amount collected per payment method" icon={Wallet} />
          <div className="flex flex-wrap gap-3 p-5">
            {Object.entries(byMethod).map(([key, value]) => (
              <div key={key} className="rounded-2xl bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{methodLabel(key)}</p>
                <p className="mt-1 text-lg font-bold text-slate-800 tabular-nums">{formatCurrency(value)}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
            <option value="">All statuses</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>{titleCase(s)}</option>
            ))}
          </Select>
          <Select value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }} aria-label="Filter by method">
            <option value="">All methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </Select>
          <div className="flex items-center justify-end sm:col-span-2">
            <span className="text-xs text-slate-400">{pagination.total ?? payments.length} payments</span>
          </div>
        </div>
      </Card>

      {list.loading ? (
        <TableSkeleton rows={8} cols={6} />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.refresh} />
      ) : !payments.length ? (
        <EmptyState icon={Wallet} title="No payments found" description="Payments appear here once orders are placed." />
      ) : (
        <Card className="overflow-hidden">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="w-8" />
                  <th>Order</th>
                  <th>Customer</th>
                  <th className="text-right">Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th className="text-right">Refunded</th>
                  <th>Date</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => {
                  const hasRefunds = p.refunds?.length;
                  const isOpen = expanded === p._id;
                  return (
                    <Fragment key={p._id}>
                      <tr>
                        <td>
                          {hasRefunds ? (
                            <button
                              type="button"
                              onClick={() => setExpanded(isOpen ? null : p._id)}
                              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                              title="Toggle refunds"
                            >
                              {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </button>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap">
                          <p className="font-semibold text-slate-800">{p.orderNumber || '—'}</p>
                          {p.transactionId ? <p className="text-[11px] text-slate-400">{p.transactionId}</p> : null}
                        </td>
                        <td>
                          <div className="min-w-0 max-w-[170px]">
                            <p className="truncate text-sm text-slate-700">{p.customer?.name || '—'}</p>
                            <p className="truncate text-xs text-slate-400">{p.customer?.email}</p>
                          </div>
                        </td>
                        <td className="text-right font-semibold tabular-nums text-slate-800">{formatCurrency(p.amount)}</td>
                        <td className="whitespace-nowrap text-slate-600">{methodLabel(p.method)}</td>
                        <td><StatusBadge status={p.status} type="payment" /></td>
                        <td className="text-right tabular-nums text-slate-600">{p.refundedAmount ? formatCurrency(p.refundedAmount) : '—'}</td>
                        <td className="whitespace-nowrap text-xs text-slate-500">{formatDateTime(p.paidAt || p.createdAt)}</td>
                        <td>
                          <div className="flex items-center justify-end gap-1.5">
                            {p.status === 'pending' ? (
                              <Button
                                variant="success"
                                size="sm"
                                icon={BadgeCheck}
                                loading={payingId}
                                onClick={() => markPaid(p)}
                              >
                                Mark paid
                              </Button>
                            ) : null}
                            <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => openRefund(p)}>
                              Refund
                            </Button>
                          </div>
                        </td>
                      </tr>
                      {isOpen && hasRefunds ? (
                        <tr>
                          <td colSpan={9} className="bg-slate-50/60">
                            <div className="space-y-2 py-1">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Refunds</p>
                              {p.refunds.map((r, i) => (
                                <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-slate-700">{formatCurrency(r.amount)}</p>
                                    <p className="truncate text-xs text-slate-400">{r.reason || 'No reason provided'}</p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Badge variant="neutral">{methodLabel(r.method)}</Badge>
                                    <Badge variant={r.status === 'completed' || r.status === 'processed' ? 'success' : 'info'}>{titleCase(r.status || 'pending')}</Badge>
                                    <span className="text-xs text-slate-400">{formatDateTime(r.processedAt)}</span>
                                  </div>
                                </div>
                              ))}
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
        </Card>
      )}

      <Pagination page={pagination.page || page} pages={pagination.pages || 0} onChange={setPage} />

      <Modal
        open={Boolean(refund)}
        onClose={() => setRefund(null)}
        title={`Refund · ${refund?.orderNumber || ''}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRefund(null)}>Cancel</Button>
            <Button variant="danger" loading={saving} onClick={submitRefund}>Process refund</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Original amount</p>
            <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{formatCurrency(refund?.amount)}</p>
          </div>
          <Input
            label="Refund amount (₹)"
            type="number"
            value={refundForm.amount}
            onChange={(e) => setRefundForm((f) => ({ ...f, amount: e.target.value }))}
          />
          <Select
            label="Refund method"
            value={refundForm.method}
            onChange={(e) => setRefundForm((f) => ({ ...f, method: e.target.value }))}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </Select>
          <Textarea
            label="Reason"
            rows={3}
            value={refundForm.reason}
            onChange={(e) => setRefundForm((f) => ({ ...f, reason: e.target.value }))}
            placeholder="Reason for the refund…"
          />
        </div>
      </Modal>
    </div>
  );
};

export default AdminPayments;
