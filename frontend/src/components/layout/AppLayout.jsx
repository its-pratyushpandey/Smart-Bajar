import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

export const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50/70 overflow-x-clip">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setSidebarOpen(true)} />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1360px] min-w-0 animate-fade-in">
            <Outlet />
          </div>
        </main>
        <footer className="border-t border-slate-200/70 px-6 py-3.5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} Smart Mall
        </footer>
      </div>
    </div>
  );
};

export default AppLayout;
