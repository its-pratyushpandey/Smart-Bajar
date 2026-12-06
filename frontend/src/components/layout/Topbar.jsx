import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Menu, Bell, Search, ShoppingCart, LogOut, User, Sparkles, ChevronDown, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useNotifications } from '../../context/NotificationContext.jsx';
import { ROLES, ROLE_LABELS } from '../../lib/constants.js';
import { Avatar } from '../ui/index.jsx';
import { NotificationPanel } from './NotificationPanel.jsx';
import { roleHome } from '../../lib/nav.js';

export const Topbar = ({ onMenu }) => {
  const { user, logout } = useAuth();
  const { totals } = useCart();
  const { unread } = useNotifications();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [query, setQuery] = useState('');

  const isCustomer = user?.role === ROLES.CUSTOMER;
  const onCatalogPage = pathname === '/customer/catalog';
  const notifTo = user ? `${roleHome(user.role).replace(/\/[^/]+$/, '')}/notifications` : undefined;

  const submitSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/customer/catalog?q=${encodeURIComponent(trimmed)}`);
    setMobileSearch(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden"
        >
          <Menu size={20} />
        </button>

        <Link to={roleHome(user?.role)} className="flex items-center gap-2 lg:hidden">
          <img src="/logo.svg" alt="Smart Mall" className="h-7 w-7 rounded-lg" />
          <span className="text-sm font-bold tracking-tight text-slate-900">Smart Mall</span>
        </Link>

        {isCustomer && !onCatalogPage ? (
          <form onSubmit={submitSearch} className="relative hidden max-w-md flex-1 md:block">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, brands, shops…"
              className="input pl-9"
            />
          </form>
        ) : (
          <div className="flex-1" />
        )}

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          {isCustomer ? (
            <>
              {!onCatalogPage ? (
                <button
                  type="button"
                  onClick={() => setMobileSearch((s) => !s)}
                  aria-label="Search catalog"
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 md:hidden"
                >
                  {mobileSearch ? <X size={19} /> : <Search size={19} />}
                </button>
              ) : null}

              <Link
                to="/customer/ai"
                className="hidden items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 sm:inline-flex"
              >
                <Sparkles size={13} /> Assistant
              </Link>

              <Link
                to="/customer/cart"
                aria-label="Shopping cart"
                className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <ShoppingCart size={19} />
                {totals.count > 0 ? (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {totals.count}
                  </span>
                ) : null}
              </Link>
            </>
          ) : null}

          <div className="relative">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => {
                setShowNotif((s) => !s);
                setShowProfile(false);
              }}
              className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <Bell size={19} />
              {unread > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {unread > 9 ? '9+' : unread}
                </span>
              ) : null}
            </button>
            {showNotif ? <NotificationPanel onClose={() => setShowNotif(false)} viewAllTo={notifTo} /> : null}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowProfile((s) => !s);
                setShowNotif(false);
              }}
              className="flex items-center gap-2 rounded-lg p-1 pr-2 transition hover:bg-slate-100"
            >
              <Avatar name={user?.name} src={user?.avatar} size={30} />
              <span className="hidden text-left lg:block">
                <span className="block text-xs font-semibold text-slate-800">{user?.name?.split(' ')[0]}</span>
                <span className="block text-[10px] text-slate-400">{ROLE_LABELS[user?.role]}</span>
              </span>
              <ChevronDown size={14} className="hidden text-slate-400 lg:block" />
            </button>

            {showProfile ? (
              <>
                <div className="fixed inset-0 z-[70]" onClick={() => setShowProfile(false)} />
                <div className="absolute right-0 top-12 z-[75] w-56 animate-slide-up overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                    <p className="truncate text-xs text-slate-500">{user?.email}</p>
                  </div>
                  <div className="p-1.5">
                    <Link
                      to={`${user ? roleHome(user.role).replace(/\/[^/]+$/, '') : ''}/profile`}
                      onClick={() => setShowProfile(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      <User size={15} /> Profile & Settings
                    </Link>
                    <button
                      type="button"
                      onClick={logout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <LogOut size={15} /> Sign out
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {isCustomer && !onCatalogPage && mobileSearch ? (
        <form onSubmit={submitSearch} className="border-t border-slate-100 px-4 py-2.5 md:hidden">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products, brands, shops…"
              className="input pl-9"
              autoFocus
            />
          </div>
        </form>
      ) : null}
    </header>
  );
};

export default Topbar;
