import { useState } from 'react';
import { Star, MessageSquare, ThumbsUp, BadgeCheck, Save } from 'lucide-react';
import { PageHeader } from '../../components/common/index.jsx';
import {
  Button,
  Card,
  Badge,
  Avatar,
  RatingStars,
  Textarea,
  Modal,
  Tabs,
  Pagination,
  EmptyState,
  ErrorState,
  Skeleton,
} from '../../components/ui/index.jsx';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { reviewService } from '../../lib/services.js';
import { formatDate, formatNumber, titleCase } from '../../lib/utils.js';

const LIMIT = 8;

const SENTIMENT_VARIANTS = { positive: 'success', neutral: 'neutral', negative: 'danger', unknown: 'neutral' };

const SENTIMENT_TABS = [
  { key: '', label: 'All' },
  { key: 'positive', label: 'Positive' },
  { key: 'neutral', label: 'Neutral' },
  { key: 'negative', label: 'Negative' },
];

export default function ShopReviews() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [sentiment, setSentiment] = useState('');
  const [target, setTarget] = useState(null);
  const [text, setText] = useState('');
  const [saving, savingAction] = useAsyncAction();

  const { data, loading, error, refresh } = useFetch(
    () => reviewService.shopReviews({ page, limit: LIMIT, sentiment: sentiment || undefined }),
    [page, sentiment]
  );

  const reviews = data?.data || [];
  const pagination = data?.pagination;

  const openRespond = (review) => {
    setTarget(review);
    setText('');
  };

  const submit = async () => {
    if (!text.trim()) {
      toast.error('Response required', 'Please write a reply before sending.');
      return;
    }
    await saving(async () => {
      await reviewService.respond(target._id, text.trim());
      toast.success('Response posted', 'The customer will be notified.');
      setTarget(null);
      await refresh();
    }).catch((err) => toast.error('Could not post response', err?.message || savingAction.error));
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Reviews" subtitle="Read and respond to customer feedback" icon={Star} />

      <Tabs tabs={SENTIMENT_TABS} active={sentiment} onChange={(key) => { setSentiment(key); setPage(1); }} />

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-xl" />
                <div className="flex-1 space-y-2"><Skeleton className="h-3 w-1/3" /><Skeleton className="h-4 w-2/3" /></div>
              </div>
              <Skeleton className="mt-4 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-4/5" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : reviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet" description="Customer reviews for your products will appear here." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {reviews.map((r) => (
            <Card key={r._id} className="flex h-full flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {r.product?.images?.[0] ? (
                      <img src={r.product.images[0]} alt={r.product?.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-sm font-bold text-slate-300">{(r.product?.name || 'P')[0]}</div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{r.product?.name || 'Product'}</p>
                    <p className="text-xs text-slate-400">{formatDate(r.createdAt)}</p>
                  </div>
                </div>
                <Badge variant={SENTIMENT_VARIANTS[r.sentiment] || 'neutral'}>{titleCase(r.sentiment || 'unknown')}</Badge>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <RatingStars value={r.rating} size={15} />
                {r.isVerifiedPurchase ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                    <BadgeCheck size={13} /> Verified
                  </span>
                ) : null}
              </div>

              {r.title ? <p className="mt-3 text-sm font-semibold text-slate-800">{r.title}</p> : null}
              <p className="mt-1 line-clamp-3 text-sm text-slate-600">{r.comment}</p>

              {r.keywords?.length ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {r.keywords.map((k) => <Badge key={k} variant="neutral">{k}</Badge>)}
                </div>
              ) : null}

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <Avatar name={r.customer?.name} size={28} />
                  <span className="text-xs font-medium text-slate-600">{r.customer?.name || 'Customer'}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                  <ThumbsUp size={13} /> {formatNumber(r.helpfulCount || 0)} found helpful
                </span>
              </div>

              {r.ownerResponse?.text ? (
                <div className="mt-3 rounded-xl bg-brand-50/70 px-3.5 py-3">
                  <p className="text-xs font-semibold text-brand-700">Your response</p>
                  <p className="mt-1 text-sm text-slate-700">{r.ownerResponse.text}</p>
                  {r.ownerResponse.respondedAt ? <p className="mt-1 text-[11px] text-slate-400">{formatDate(r.ownerResponse.respondedAt)}</p> : null}
                </div>
              ) : (
                <div className="mt-3">
                  <Button size="sm" variant="secondary" icon={MessageSquare} onClick={() => openRespond(r)}>Respond</Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {pagination && reviews.length ? (
        <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
      ) : null}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title="Respond to review"
        footer={<><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button icon={Save} loading={saving} onClick={submit}>Post response</Button></>}
      >
        {target ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 px-3.5 py-3">
              <div className="flex items-center gap-2">
                <RatingStars value={target.rating} size={14} />
                <span className="text-xs font-medium text-slate-500">{target.customer?.name}</span>
              </div>
              {target.title ? <p className="mt-1.5 text-sm font-semibold text-slate-800">{target.title}</p> : null}
              <p className="mt-0.5 text-sm text-slate-600">{target.comment}</p>
            </div>
            <Textarea label="Your response" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Thank the customer and address their feedback…" />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
