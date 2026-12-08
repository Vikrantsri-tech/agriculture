import type { ReactNode } from 'react';

export function StatCard({
  label,
  value,
  sub,
  icon,
  tone = 'green',
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  icon: ReactNode;
  tone?: 'green' | 'amber' | 'sky' | 'rose' | 'stone';
}) {
  const tones: Record<string, string> = {
    green: 'bg-green-50 text-green-700',
    amber: 'bg-amber-50 text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    rose: 'bg-rose-50 text-rose-700',
    stone: 'bg-stone-100 text-stone-600',
  };
  return (
    <div className="card p-5 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="stat-label">{label}</p>
          <p className="mt-1.5 truncate text-2xl font-bold text-stone-900">{value}</p>
          {sub && <p className="mt-1 truncate text-xs text-stone-500">{sub}</p>}
        </div>
        <div className={`shrink-0 rounded-xl p-2.5 ${tones[tone]}`}>{icon}</div>
      </div>
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-stone-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-stone-400">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-stone-300 border-t-green-700" />
      <span className="text-sm font-medium">{label}…</span>
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="card border-rose-200 bg-rose-50 p-6 text-center">
      <p className="font-semibold text-rose-800">Something went wrong</p>
      <p className="mt-1 text-sm text-rose-600">{message}</p>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="card p-10 text-center text-sm text-stone-500">{message}</div>
  );
}
