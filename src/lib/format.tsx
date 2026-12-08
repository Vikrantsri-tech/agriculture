import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

export function fmtNum(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return Number(value).toLocaleString('en-IN', {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  });
}

export function fmtMoney(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return '₹' + Number(value).toLocaleString('en-IN');
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function ChangePill({ pct }: { pct: number | string }) {
  const val = Number(pct);
  const up = val > 0.05;
  const down = val < -0.05;
  const cls = up
    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
    : down
      ? 'bg-rose-50 text-rose-700 ring-rose-200'
      : 'bg-stone-100 text-stone-500 ring-stone-200';
  const Icon = up ? ArrowUpRight : down ? ArrowDownRight : Minus;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${cls}`}
    >
      <Icon size={12} strokeWidth={2.5} />
      {Math.abs(val).toFixed(1)}%
    </span>
  );
}

export const SEVERITY_STYLES: Record<string, string> = {
  low: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  moderate: 'bg-amber-50 text-amber-700 ring-amber-200',
  high: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export const STATUS_STYLES: Record<string, string> = {
  scheduled: 'bg-sky-50 text-sky-700 ring-sky-200',
  'in-transit': 'bg-amber-50 text-amber-700 ring-amber-200',
  delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  delayed: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export const ALERT_STYLES: Record<string, string> = {
  ok: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  critical: 'bg-rose-50 text-rose-700 ring-rose-200',
};
