import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { http } from '../lib/api.js';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await http.get('/notifications', { limit: 30 });
      setNotifications(res.data);
      setUnread(res.pagination?.unread ?? res.data.filter((n) => !n.isRead).length);
    } catch (err) {
      /* silent */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchNotifications();
    else {
      setNotifications([]);
      setUnread(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Realtime wiring
  useEffect(() => {
    if (!user) return undefined;
    let socket = null;
    let detach = () => {};

    const attach = (s) => {
      socket = s;
      const onNew = (payload) => {
        setNotifications((prev) => [payload, ...prev].slice(0, 50));
        setUnread((u) => u + 1);
        toast.info(payload.title, payload.message);
      };
      const onOrder = (payload) => toast.info('Order updated', `Order status is now ${String(payload.status || '').replace(/_/g, ' ')}.`);
      const onLoyalty = (payload) => {
        toast.success('Loyalty points updated', `You now have ${payload.loyaltyPoints} points.`);
      };
      s.on('notification:new', onNew);
      s.on('order:updated', onOrder);
      s.on('loyalty:updated', onLoyalty);
      detach = () => {
        s.off('notification:new', onNew);
        s.off('order:updated', onOrder);
        s.off('loyalty:updated', onLoyalty);
      };
    };

    import('../lib/socket.js').then(({ getSocket }) => {
      const s = getSocket();
      if (s) attach(s);
    });

    return () => detach();
  }, [user, toast]);

  const markRead = async (id) => {
    await http.put(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
  };

  const markAllRead = async () => {
    await http.put('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
  };

  const removeNotification = async (id) => {
    const target = notifications.find((n) => n._id === id);
    await http.delete(`/notifications/${id}`);
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    if (target && !target.isRead) setUnread((u) => Math.max(0, u - 1));
  };

  const clearAll = async () => {
    await http.delete('/notifications');
    setNotifications([]);
    setUnread(0);
  };

  const value = useMemo(
    () => ({
      notifications,
      unread,
      loading,
      fetchNotifications,
      markRead,
      markAllRead,
      removeNotification,
      clearAll,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notifications, unread, loading]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
};

export default NotificationContext;
