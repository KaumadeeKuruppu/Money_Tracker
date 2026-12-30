export function Logo({ size = 'md', light = false }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-xl flex items-center justify-center shrink-0 shadow-sm`}
        style={{
          background: light
            ? 'linear-gradient(135deg, #14B8A6 0%, #2DD4BF 100%)'
            : 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%)',
        }}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5 text-white"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 10.5A2.5 2.5 0 0 1 5.5 8H19a2 2 0 0 1 2 2v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-7Z" />
          <path d="M3 10.5V7a2 2 0 0 1 2-2h11a1 1 0 0 1 1 1v2" />
          <path d="M16 14h2" />
          <path d="M6.5 14.5l2.2-2.2 2 1.8 2.8-3.1" />
        </svg>
      </div>
      <div className="leading-tight">
        <span
          className={`${textSize} font-bold tracking-tight block`}
          style={{ color: light ? '#FFFFFF' : 'var(--color-text)' }}
        >
          MoneyTracker
        </span>
        {size !== 'sm' && (
          <span
            className="text-[11px] font-medium block tracking-wide"
            style={{ color: light ? 'rgba(255,255,255,0.72)' : 'var(--color-text-muted)' }}
          >
            Personal Finance
          </span>
        )}
      </div>
    </div>
  );
}
