import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  ShoppingBag,
  Undo2,
  Star,
  Tag,
  Wallet,
  Info,
  X,
} from 'lucide-react';
import { cn, timeAgo } from '../../lib/utils.js';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { EmptyState, Spinner } from '../ui/index.jsx';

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

export const NotificationPanel = ({ onClose, viewAllTo }) => {
  const { notifications, unread, markRead, markAllRead, removeNotification, clearAll, loading } = useNotifications();
  const navigate = useNavigate();

  return (
    <>
      <div className="fixed inset-0 z-[70]" onClick={onClose} />
      <div className="absolute right-0 top-12 z-[75] w-[360px] max-w-[calc(100vw-2rem)] animate-slide-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-slate-800">Notifications</p>
            {unread ? <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">{unread}</span> : null}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={markAllRead} title="Mark all read" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
              <CheckCheck size={16} />
            </button>
            <button type="button" onClick={clearAll} title="Clear all" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600">
              <Trash2 size={16} />
            </button>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="max-h-[380px] overflow-y-auto scrollbar-thin">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Spinner />
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-4">
              <EmptyState icon={Bell} title="No notifications" description="You're all caught up." />
            </div>
          ) : (
            notifications.map((n) => {
              const meta = TYPE_META[n.type] || TYPE_META.system;
              const Icon = meta.icon;
              return (
                <div
                  key={n._id}
                  className={cn('group flex gap-3 border-b border-slate-50 px-4 py-3 transition hover:bg-slate-50', !n.isRead && 'bg-brand-50/40')}
                >
                  <span className={cn('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', meta.tone)}>
                    <Icon size={16} />
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (!n.isRead) markRead(n._id);
                      if (n.link) navigate(n.link);
                      onClose();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-semibold text-slate-800">{n.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{n.message}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeNotification(n._id)}
                    className="shrink-0 self-start rounded-lg p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100"
                  >
                    <X size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {viewAllTo ? (
          <button
            type="button"
            onClick={() => {
              navigate(viewAllTo);
              onClose();
            }}
            className="block w-full border-t border-slate-100 bg-slate-50/70 py-3 text-center text-xs font-semibold text-brand-600 hover:bg-slate-100"
          >
            View all notifications
          </button>
        ) : null}
      </div>
    </>
  );
};

export default NotificationPanel;
