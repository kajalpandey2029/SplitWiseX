import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  FileDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Receipt,
  Scale,
  ScanLine,
  Search,
  Settings,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { notificationsApi } from '@/api/endpoints';
import { cn } from '@/utils/format';
import { Button } from '@/components/ui/Button';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/groups', label: 'Groups', icon: Users },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/settlements', label: 'Settlements', icon: Scale },
  { to: '/scanner', label: 'Receipt OCR', icon: ScanLine },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/reports', label: 'Reports', icon: FileDown },
  { to: '/notifications', label: 'Activity', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('splitwisex_sidebar_collapsed') === 'true';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('splitwisex_sidebar_collapsed', String(collapsed));
  }, [collapsed]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    if (notifOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('keydown', handleKey);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [notifOpen]);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.list,
    refetchInterval: 30000,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const currentNav = NAV_ITEMS.find((n) => location.pathname.startsWith(n.to));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    navigate(q ? `/expenses?search=${encodeURIComponent(q)}` : '/expenses');
  };

  return (
    <div className="min-h-screen bg-[#F5F7FF] text-[#080D1B] dark:bg-navy-midnight dark:text-navy-softwhite flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-30 border-r border-slate-200/80 bg-white transition-all duration-200 dark:border-navy-border dark:bg-navy-elevated',
          collapsed ? 'lg:w-20' : 'lg:w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100 dark:border-navy-border">
          <Link to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="text-base font-bold tracking-tight text-[#080D1B] dark:text-navy-softwhite">
                  SplitWise<span className="text-brand-600 dark:text-brand-400">X</span>
                </span>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-navy-muted">
                  Command Center
                </p>
              </div>
            )}
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-navy-muted dark:hover:bg-navy-card dark:hover:text-navy-softwhite"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                    collapsed ? 'justify-center' : 'justify-between',
                    isActive
                      ? 'bg-brand-600/10 text-brand-600 dark:bg-brand-600/20 dark:text-brand-400'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#080D1B] dark:text-navy-muted dark:hover:bg-navy-card dark:hover:text-navy-softwhite'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-600 dark:bg-brand-400" />
                    )}
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.label}</span>}
                    </span>
                    {!collapsed && item.to === '/notifications' && unreadCount > 0 && (
                      <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-3 dark:border-navy-border">
          <div
            className={cn(
              'flex items-center rounded-xl bg-slate-50 p-2 dark:bg-navy-card border border-slate-100 dark:border-navy-border',
              collapsed ? 'justify-center' : 'gap-2.5'
            )}
          >
            <div
              title={user?.name}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white"
            >
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#080D1B] dark:text-navy-softwhite">
                    {user?.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-navy-muted">
                    {user?.email}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:text-navy-muted dark:hover:bg-navy-elevated dark:hover:text-rose-400"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-[#040812]/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="fixed inset-y-0 left-0 w-72 bg-white dark:bg-navy-elevated p-4 flex flex-col shadow-2xl border-r dark:border-navy-border">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-navy-border">
              <Link to="/dashboard" className="flex items-center gap-2 font-bold">
                <Sparkles className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                SplitWiseX
              </Link>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-slate-500 dark:text-navy-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                        isActive
                          ? 'bg-brand-600/15 text-brand-600 dark:text-brand-400'
                          : 'text-slate-600 dark:text-navy-muted'
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <Button variant="outline" onClick={handleLogout} className="mt-4 w-full">
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={cn(
          'flex flex-1 flex-col min-w-0 transition-all duration-200 pb-20 lg:pb-0',
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        )}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 dark:border-navy-border dark:bg-navy-elevated/85">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-navy-muted dark:hover:bg-navy-card"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-[#080D1B] dark:text-navy-softwhite sm:text-lg">
                {currentNav?.label || 'SplitWiseX'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <form onSubmit={handleQuickSearch} className="hidden md:block relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-navy-muted" />
              <input
                type="search"
                placeholder="Search expenses..."
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                className="h-8.5 w-48 lg:w-64 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none dark:border-navy-border dark:bg-navy-card dark:text-navy-softwhite dark:placeholder:text-navy-muted"
              />
            </form>

            <Button
              size="sm"
              onClick={() => navigate('/expenses?new=1')}
              className="hidden sm:inline-flex"
            >
              <Plus className="h-4 w-4" /> Add Expense
            </Button>

            <button
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle theme"
              title="Toggle light/dark theme"
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:text-navy-muted dark:hover:bg-navy-card dark:hover:text-navy-softwhite"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((p) => !p)}
                aria-label="Notifications"
                className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:text-navy-muted dark:hover:bg-navy-card dark:hover:text-navy-softwhite"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-navy-border dark:bg-navy-elevated">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-navy-border">
                    <span className="text-xs font-semibold text-[#080D1B] dark:text-navy-softwhite">
                      Activity Center
                    </span>
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400 dark:text-navy-muted">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            if (!n.is_read) markReadMutation.mutate(n.id);
                          }}
                          className={cn(
                            'w-full rounded-xl p-2.5 text-left transition-colors',
                            n.is_read
                              ? 'hover:bg-slate-50 dark:hover:bg-navy-card'
                              : 'bg-brand-600/10 dark:bg-brand-600/20'
                          )}
                        >
                          <p className="text-xs font-semibold text-[#080D1B] dark:text-navy-softwhite">
                            {n.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-navy-muted">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 py-2 backdrop-blur-md lg:hidden dark:border-navy-border dark:bg-navy-elevated/95">
        {[
          { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/groups', label: 'Groups', icon: Users },
          { to: '/expenses', label: 'Expenses', icon: Receipt },
          { to: '/scanner', label: 'OCR', icon: ScanLine },
          { to: '/settlements', label: 'Settle', icon: Scale },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-medium',
                  isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500 dark:text-navy-muted'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
