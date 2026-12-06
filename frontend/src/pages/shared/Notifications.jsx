import { useMemo, useState } from 'react';
import { Bell, CheckCheck, Trash2, ShoppingBag, Undo2, Star, Tag, Wallet, Info } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { PageHeader } from '../../components/common/index.jsx';
import { Button, Card, EmptyState, Spinner, Tabs } from '../../components/ui/index.jsx';
import { cn, timeAgo, titleCase } from '../../lib/utils.js';
import { useToast } from '../../context/ToastContext.jsx';

const TYPE_META = {
  sale: { icon: Tag, tone: 'bg-fuchsia-50 text-fuchsia-600' },
  discount: { icon: Tag, tone: 'bg-amber-50 text-amber-600' },
  order: { icon: ShoppingBag, tone: 'bg-brand-50 text-brand-600' },
  return: { icon: Undo2, tone: 'bg-sky-50 text-sky-600' },
  refund: { icon: Wallet, tone: 'bg-emerald-50 text-emerald-600' },
  review: { icon: Star, tone: 'bg-amber-50 text-amber-600' },
  loyalty: { icon: Wallet, tone: 'bg-emerald-50 text-emerald-600' },
  system: { icon: Info, tone: 'bg-slate-100 text-slate-600' },
};

export default function Notifications() {
  const { notifications, unread, markRead, markAllRead, removeNotification, clearAll, loading } = useNotifications();
  const toast = useToast();
  const [tab, setTab] = useState('all');

  const filtered = useMemo(
    () => (tab === 'unread' ? notifications.filter((n) => !n.isRead) : notifications),
    [notifications, tab]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Center"
        subtitle="Sales, discounts, orders, returns, refunds and reviews — all in one place."
        icon={Bell}
        action={
          <>
            <Button variant="secondary" size="sm" icon={CheckCheck} onClick={markAllRead} disabled={!unread}>
              Mark all read
            </Button>
            <Button variant="ghost" size="sm" icon={Trash2} onClick={() => { clearAll(); toast.info('Notifications cleared'); }} disabled={!notifications.length}>
              Clear
            </Button>
          </>
        }
      />

      <Tabs
        tabs={[
          { key: 'all', label: 'All', count: notifications.length },
          { key: 'unread', label: 'Unread', count: unread },
        ]}
        active={tab}
        onChange={setTab}
      />

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size={28} />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Bell} title={tab === 'unread' ? 'No unread notifications' : 'No notifications yet'} description="You're all caught up." />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => {
            const meta = TYPE_META[n.type] || TYPE_META.system;
            const Icon = meta.icon;
            return (
              <Card key={n._id} className={cn('flex items-start gap-3.5 p-4 transition', !n.isRead && 'border-brand-200 bg-brand-50/30')}>
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', meta.tone)}>
                  <Icon size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-800">{n.title}</p>
                    {!n.isRead ? <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" /> : null}
                  </div>
                  <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="badge-neutral">{titleCase(n.type)}</span>
                    <span>{timeAgo(n.createdAt)}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!n.isRead ? (
                    <button type="button" onClick={() => markRead(n._id)} title="Mark read" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600">
                      <CheckCheck size={16} />
                    </button>
                  ) : null}
                  <button type="button" onClick={() => removeNotification(n._id)} title="Delete" className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                    <Trash2 size={16} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
