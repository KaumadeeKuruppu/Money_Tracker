export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'primary',
  badge,
  progress,
}) {
  const toneStyles = {
    primary: {
      iconBg: 'var(--color-accent-soft)',
      iconColor: 'var(--color-primary)',
      valueColor: 'var(--color-text)',
    },
    accent: {
      iconBg: 'var(--color-accent-soft)',
      iconColor: 'var(--color-accent)',
      valueColor: 'var(--color-text)',
    },
    income: {
      iconBg: 'var(--color-income-soft)',
      iconColor: 'var(--color-income)',
      valueColor: 'var(--color-income)',
    },
    expense: {
      iconBg: 'var(--color-expense-soft)',
      iconColor: 'var(--color-expense)',
      valueColor: 'var(--color-expense)',
    },
    warning: {
      iconBg: 'var(--color-warning-soft)',
      iconColor: 'var(--color-warning)',
      valueColor: 'var(--color-text)',
    },
  };

  const style = toneStyles[tone] || toneStyles.primary;

  return (
    <div className="surface-card p-5 flex flex-col justify-between gap-3 transition-transform duration-150 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
            {title}
          </p>
          {badge && (
            <span
              className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: style.iconBg,
                color: style.iconColor,
              }}
            >
              {badge}
            </span>
          )}
        </div>
        {Icon && (
          <div
            className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: style.iconBg, color: style.iconColor }}
          >
            <Icon className="h-4.5 w-4.5" />
          </div>
        )}
      </div>

      <div>
        <p
          className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums break-words"
          style={{ color: style.valueColor }}
        >
          {value}
        </p>
        {subtitle && (
          <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
            {subtitle}
          </p>
        )}

        {progress && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span style={{ color: 'var(--color-text-muted)' }}>{progress.label}</span>
              <span className="font-semibold tabular-nums" style={{ color: progress.color || 'var(--color-accent)' }}>
                {progress.value}%
              </span>
            </div>
            <div
              className="h-1.5 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--color-card-subtle)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(0, progress.value))}%`,
                  backgroundColor: progress.color || 'var(--color-accent)',
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
