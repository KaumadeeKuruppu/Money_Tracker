import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Home,
  Layers,
  LogOut,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Logo } from '../common/Logo.jsx';
import { getUserInitials } from '../../utils/formatters.js';

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Home', icon: Home, phase: 1 },
  { to: '/income', label: 'Income', icon: TrendingUp, phase: 2 },
  { to: '/expense', label: 'Expense', icon: TrendingDown, phase: 2 },
  { to: '/reports', label: 'Report', icon: BarChart3, phase: 2 },
  { to: '/other', label: 'Other', icon: Layers, phase: 2 },
];

export function Sidebar({ user, isSampleMode, onLogout, onNavigate }) {
  return (
    <aside
      className="h-full w-64 flex flex-col border-r"
      style={{
        backgroundColor: 'var(--color-card)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="px-5 py-5 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <Logo size="md" />
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
        <p
          className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--color-text-muted)' }}
        >
          Menu
        </p>
        {NAV_ITEMS.map(({ to, label, icon: Icon, phase }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
            style={({ isActive }) => ({
              backgroundColor: isActive ? 'var(--color-accent-soft)' : 'transparent',
              color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
            })}
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </span>
            {phase > 1 && (
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                style={{
                  backgroundColor: 'var(--color-card-subtle)',
                  color: 'var(--color-text-muted)',
                }}
              >
                Soon
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User profile section at bottom of sidebar */}
      <div className="p-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <div
          className="p-3 rounded-xl flex items-center gap-3 mb-2"
          style={{ backgroundColor: 'var(--color-card-subtle)' }}
        >
          <div
            className="h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            {getUserInitials(user?.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className="text-sm font-semibold truncate"
              style={{ color: 'var(--color-text)' }}
            >
              {user?.fullName || 'User'}
            </p>
            <p
              className="text-[11px] truncate"
              style={{ color: 'var(--color-text-muted)' }}
            >
              {isSampleMode ? 'Sample Preview Mode' : user?.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium border transition-colors cursor-pointer hover:opacity-90"
          style={{
            borderColor: 'var(--color-border)',
            color: 'var(--color-expense)',
            backgroundColor: 'transparent',
          }}
        >
          <LogOut className="h-4 w-4" />
          <span>{isSampleMode ? 'Exit Preview / Sign In' : 'Sign Out'}</span>
        </button>
      </div>
    </aside>
  );
}
