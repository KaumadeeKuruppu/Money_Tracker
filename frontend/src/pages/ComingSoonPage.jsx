import { Link } from 'react-router-dom';
import { ArrowLeft, Construction } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout.jsx';

export function ComingSoonPage({ title, description, highlights = [] }) {
  return (
    <DashboardLayout pageTitle={title} pageSubtitle="Planned for the next development phase">
      <div className="surface-card p-8 sm:p-12 text-center max-w-2xl mx-auto mt-6">
        <div
          className="h-14 w-14 rounded-2xl mx-auto flex items-center justify-center mb-4"
          style={{ backgroundColor: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}
        >
          <Construction className="h-7 w-7" />
        </div>

        <span
          className="inline-block text-[11px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full mb-3"
          style={{ backgroundColor: 'var(--color-card-subtle)', color: 'var(--color-text-muted)' }}
        >
          Coming in Next Phase
        </span>

        <h2 className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>
          {title}
        </h2>
        <p className="text-sm mt-2 leading-relaxed max-w-md mx-auto" style={{ color: 'var(--color-text-muted)' }}>
          {description}
        </p>

        {highlights.length > 0 && (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left max-w-lg mx-auto">
            {highlights.map((item) => (
              <div
                key={item}
                className="px-3.5 py-2.5 rounded-xl text-xs font-medium border"
                style={{
                  backgroundColor: 'var(--color-card-subtle)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text)',
                }}
              >
                • {item}
              </div>
            ))}
          </div>
        )}

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 mt-8 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home Dashboard
        </Link>
      </div>
    </DashboardLayout>
  );
}
