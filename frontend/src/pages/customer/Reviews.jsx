import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Pencil, Trash2, ThumbsUp } from 'lucide-react';
import { useFetch, useAsyncAction } from '../../hooks/useApi.js';
import { reviewService } from '../../lib/services.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, titleCase } from '../../lib/utils.js';
import { Button, Card, Badge, RatingStars, Modal, ConfirmDialog, Textarea, Input, SkeletonCard, EmptyState, ErrorState } from '../../components/ui/index.jsx';
import { PageHeader } from '../../components/common/index.jsx';

const sentimentVariant = (s) => (s === 'positive' ? 'success' : s === 'negative' ? 'danger' : 'neutral');

const CustomerReviews = () => {
  const toast = useToast();
  const { data, loading, error, refresh } = useFetch(() => reviewService.myReviews(), []);

  const reviews = data?.data || [];

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ rating: 5, title: '', comment: '' });
  const [confirmDel, setConfirmDel] = useState(null);
  const [save, { loading: saving }] = useAsyncAction();
  const [remove, { loading: removing }] = useAsyncAction();

  const openEdit = (r) => {
    setEditing(r);
    setForm({ rating: r.rating, title: r.title || '', comment: r.comment || '' });
  };

  const submitEdit = async () => {
    try {
      await save(() => reviewService.update(editing._id || editing.id, form));
      toast.success('Review updated');
      setEditing(null);
      refresh();
    } catch (err) {
      toast.error('Could not update review', err?.message);
    }
  };

  const deleteReview = async () => {
    try {
      await remove(() => reviewService.remove(confirmDel._id || confirmDel.id));
      toast.success('Review deleted');
      setConfirmDel(null);
      refresh();
    } catch (err) {
      toast.error('Could not delete review', err?.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="My Reviews" subtitle="Manage the feedback you have shared" icon={Star} />

      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : !reviews.length ? (
        <EmptyState
          icon={Star}
          title="No reviews yet"
          description="Reviews you write for products will appear here."
          action={<Link to="/customer/orders" className="btn-primary btn-sm">View my orders</Link>}
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => {
            const p = r.product || {};
            const pid = p._id || p.id;
            return (
              <Card key={r._id || r.id} className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <Link to={pid ? `/customer/products/${pid}` : '/customer/catalog'} className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {p.images?.[0] ? <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-lg font-bold text-slate-300">{(p.name || 'P')[0]}</div>}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link to={pid ? `/customer/products/${pid}` : '#'} className="text-sm font-semibold text-slate-800 hover:text-brand-700">{p.name || 'Product'}</Link>
                      <div className="flex items-center gap-2">
                        {r.sentiment ? <Badge variant={sentimentVariant(r.sentiment)}>{titleCase(r.sentiment)}</Badge> : null}
                        <span className="text-xs text-slate-400">{formatDate(r.createdAt)}</span>
                      </div>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <RatingStars value={r.rating} />
                      {r.isVerifiedPurchase ? <Badge variant="success">Verified</Badge> : null}
                    </div>
                    {r.title ? <p className="mt-2 text-sm font-semibold text-slate-800">{r.title}</p> : null}
                    {r.comment ? <p className="mt-1 text-sm text-slate-600">{r.comment}</p> : null}
                    {r.ownerResponse?.text ? (
                      <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Store response: </span>{r.ownerResponse.text}
                      </div>
                    ) : null}
                    <div className="mt-3 flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-400"><ThumbsUp size={13} /> {r.helpfulCount || 0} helpful</span>
                      <div className="ml-auto flex gap-2">
                        <Button size="sm" variant="ghost" icon={Pencil} onClick={() => openEdit(r)}>Edit</Button>
                        <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" icon={Trash2} onClick={() => setConfirmDel(r)}>Delete</Button>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit review"
        footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button loading={saving} onClick={submitEdit}>Save changes</Button></>}
      >
        <div className="space-y-4">
          <div>
            <label className="label">Your rating</label>
            <RatingStars value={form.rating} size={26} onChange={(v) => setForm({ ...form, rating: v })} />
          </div>
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Textarea label="Comment" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDel)}
        onClose={() => setConfirmDel(null)}
        onConfirm={deleteReview}
        loading={removing}
        title="Delete review?"
        message="This review will be permanently removed and cannot be undone."
        confirmLabel="Delete"
      />
    </div>
  );
};

export default CustomerReviews;
