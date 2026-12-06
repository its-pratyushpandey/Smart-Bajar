import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router-dom';
import { X, LogOut } from 'lucide-react';
import { cn } from '../../lib/utils.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { NAV_GROUPS } from '../../lib/nav.js';
import { ROLES } from '../../lib/constants.js';
import { Avatar } from '../ui/index.jsx';

const WORKSPACE_TAG = {
  [ROLES.ADMIN]: 'Admin',
  [ROLES.SHOP_OWNER]: 'Merchant',
  [ROLES.CUSTOMER]: 'Shopper',
};

const Logo = ({ role }) => (
  <div className="flex items-center gap-2.5">
    <img src="/logo.svg" alt="Smart Mall" className="h-8 w-8 rounded-lg shadow-soft" />
    <div className="flex items-center gap-2">
      <span className="text-sm font-bold tracking-tight text-slate-900">Smart Mall</span>
      {WORKSPACE_TAG[role] ? (
        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
          {WORKSPACE_TAG[role]}
        </span>
      ) : null}
    </div>
  </div>
);

export const Sidebar = ({ open, onClose }) => {
  const { user, logout } = useAuth();
  const groups = NAV_GROUPS[user?.role] || [];

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handle = (e) => {
      if (e.matches && open) onClose();
    };
    mq.addEventListener('change', handle);
    return () => mq.removeEventListener('change', handle);
  }, [open, onClose]);

  const content = (
    <div className="flex h-full flex-col border-r border-slate-200/80 bg-white">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-4">
        <Logo role={user?.role} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto scrollbar-thin px-3 py-4">
        {groups.map((group) => (
          <div key={group.heading}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group.heading}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) => cn('nav-item', isActive && 'nav-item-active')}
                >
                  <item.icon size={17} className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-100 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2">
          <Avatar name={user?.name} src={user?.avatar} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-800">{user?.name}</p>
            <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0">
        {content}
      </aside>

      {open
        ? createPortal(
            <div className="fixed inset-0 z-[95] lg:hidden">
              <div
                className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
                onClick={onClose}
              />
              <div
                className="fixed inset-y-0 left-0 z-10 w-72 max-w-[82vw] bg-white shadow-2xl"
                style={{ backgroundColor: '#ffffff' }}
              >
                {content}
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
};

export default Sidebar;
