import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

const OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

export function ThemeToggle({ compact = false }) {
  const { theme, resolvedTheme, setTheme } = useTheme();

  if (compact) {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    const Icon = resolvedTheme === 'dark' ? Sun : Moon;
    return (
      <button
        type="button"
        onClick={() => setTheme(nextTheme)}
        className="h-9 w-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer hover:opacity-90"
        style={{
          backgroundColor: 'var(--color-card)',
          borderColor: 'var(--color-border)',
          color: 'var(--color-text)',
        }}
        title={`Switch to ${nextTheme} mode`}
        aria-label={`Switch to ${nextTheme} mode`}
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div
      className="inline-flex items-center p-1 rounded-xl border"
      style={{
        backgroundColor: 'var(--color-card-subtle)',
        borderColor: 'var(--color-border)',
      }}
      role="group"
      aria-label="Theme selection"
    >
      {OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = theme === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setTheme(id)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer"
            style={{
              backgroundColor: active ? 'var(--color-card)' : 'transparent',
              color: active ? 'var(--color-primary)' : 'var(--color-text-muted)',
              boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
            }}
            title={`${label} theme`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
