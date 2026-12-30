import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Menu,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { Sidebar, NAV_ITEMS } from './Sidebar.jsx';
import { Logo } from '../common/Logo.jsx';
import { ThemeToggle } from '../common/ThemeToggle.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function DashboardLayout({
  children,
  headerRight,
  notifications = [],
  pageTitle = 'Home Dashboard',
  pageSubtitle,
}) {
  const { user, isSampleMode, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--color-bg)' }}>
      {/* Desktop Left Sidebar */}
      <div className="hidden lg:block fixed inset-y-0 left-0 z-30 w-64">
        <Sidebar user={user} isSampleMode={isSampleMode} onLogout={handleLogout} />
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 -right-11 h-9 w-9 rounded-full bg-white text-slate-800 flex items-center justify-center shadow-lg"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <Sidebar
              user={user}
              isSampleMode={isSampleMode}
              onLogout={handleLogout}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header
          className="sticky top-0 z-20 border-b backdrop-blur-md"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--color-card) 88%, transparent)',
            borderColor: 'var(--color-border)',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden h-9 w-9 rounded-xl border flex items-center justify-center shrink-0"
                style={{
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                }}
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="lg:hidden shrink-0">
                <Logo size="sm" />
              </div>
              <div className="hidden lg:block min-w-0">
                <h1 className="text-lg font-bold truncate" style={{ color: 'var(--color-text)' }}>
                  {pageTitle}
                </h1>
                {pageSubtitle && (
                  <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>
                    {pageSubtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Online / Offline status indicator (PDF Section 5.6 & 10) */}
              <div
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border"
                style={{
                  borderColor: 'var(--color-border)',
                  backgroundColor: isOnline ? 'var(--color-income-soft)' : 'var(--color-expense-soft)',
                  color: isOnline ? 'var(--color-income)' : 'var(--color-expense)',
                }}
                title={isOnline ? 'Connected' : 'Offline — local sync coming in a later phase'}
              >
                {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                <span>{isOnline ? 'Online' : 'Offline'}</span>
              </div>

              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative h-9 w-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors"
                  style={{
                    backgroundColor: 'var(--color-card)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text)',
                  }}
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.length > 0 && (
                    <span
                      className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full"
                      style={{ backgroundColor: 'var(--color-accent)' }}
                    />
                  )}
                </button>

                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                    <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] z-20 surface-card p-3">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b" style={{ borderColor: 'var(--color-border)' }}>
                        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
                          Alerts & Reminders
                        </span>
                        <span className="text-xs font-semibold" style={{ color: 'var(--color-accent)' }}>
                          {notifications.length}
                        </span>
                      </div>
                      {notifications.length === 0 ? (
                        <p className="text-xs py-4 text-center" style={{ color: 'var(--color-text-muted)' }}>
                          No new alerts right now.
                        </p>
                      ) : (
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {notifications.map((n) => (
                            <div
                              key={n.id}
                              className="p-2.5 rounded-xl"
                              style={{ backgroundColor: 'var(--color-card-subtle)' }}
                            >
                              <p className="text-xs font-semibold" style={{ color: 'var(--color-text)' }}>
                                {n.title}
                              </p>
                              <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                                {n.detail}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div className="hidden md:block">
                <ThemeToggle />
              </div>
              <div className="md:hidden">
                <ThemeToggle compact />
              </div>

              {headerRight}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (PDF Section 10: Home, Income, Expense, Report, Other) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--color-card) 94%, transparent)',
          borderColor: 'var(--color-border)',
        }}
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors"
              style={({ isActive }) => ({
                color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
              })}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
