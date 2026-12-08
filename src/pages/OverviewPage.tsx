import { useEffect, useState } from 'react';
import {
  Sprout,
  Snowflake,
  Leaf,
  Store,
  Truck,
  Activity,
  AlertTriangle,
  TrendingUp,
  Droplets,
  ArrowRight,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Farm, ColdStorageUnit, CropScan, MandiPrice, LogisticsRoute } from '@/lib/supabase';
import { StatCard, SectionHeader, Spinner, ErrorState } from '@/components/ui';
import { fmtNum, fmtMoney, ChangePill, timeAgo, STATUS_STYLES } from '@/lib/format';

interface Props {
  onNavigate: (id: string) => void;
}

export default function OverviewPage({ onNavigate }: Props) {
  const [data, setData] = useState<{
    farms: Farm[];
    units: ColdStorageUnit[];
    scans: CropScan[];
    prices: MandiPrice[];
    routes: LogisticsRoute[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [farms, units, scans, prices, routes] = await Promise.all([
        supabase.from('farms').select('*').order('name'),
        supabase.from('cold_storage_units').select('*').order('name'),
        supabase.from('crop_scans').select('*').order('scanned_at', { ascending: false }).limit(4),
        supabase.from('mandi_prices').select('*').order('recorded_at', { ascending: false }).limit(200),
        supabase.from('logistics_routes').select('*').order('created_at', { ascending: false }).limit(6),
      ]);
      const err = farms.error || units.error || scans.error || prices.error || routes.error;
      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }
      setData({
        farms: farms.data ?? [],
        units: units.data ?? [],
        scans: scans.data ?? [],
        prices: prices.data ?? [],
        routes: routes.data ?? [],
      });
      setLoading(false);
    })();
  }, []);

  if (loading) return <Spinner label="Loading command center" />;
  if (error || !data) return <ErrorState message={error ?? 'Unknown error'} />;

  const totalArea = data.farms.reduce((s, f) => s + Number(f.area_hectares), 0);
  const avgNdvi =
    data.farms.length > 0
      ? data.farms.reduce((s, f) => s + Number(f.ndvi), 0) / data.farms.length
      : 0;
  const alerts = data.units.filter((u) => u.alert_level !== 'ok');
  const activeRoutes = data.routes.filter((r) => r.status !== 'delivered');
  const topMover = [...data.prices].sort((a, b) => b.change_pct - a.change_pct)[0];

  const quickLinks = [
    { id: 'precision', label: 'Precision Ag', desc: `${data.farms.length} farms · ${fmtNum(totalArea, 0)} ha`, icon: Sprout, tone: 'bg-green-600' },
    { id: 'coldchain', label: 'Cold Storage', desc: `${data.units.length} units · ${alerts.length} alerts`, icon: Snowflake, tone: 'bg-sky-600' },
    { id: 'vision', label: 'Crop Vision', desc: `${data.scans.length} recent scans`, icon: Leaf, tone: 'bg-emerald-600' },
    { id: 'mandi', label: 'Mandi Prices', desc: topMover ? `Top: ${topMover.commodity} ${topMover.change_pct > 0 ? '+' : ''}${topMover.change_pct}%` : 'Live prices', icon: Store, tone: 'bg-amber-600' },
    { id: 'logistics', label: 'Logistics', desc: `${activeRoutes.length} active routes`, icon: Truck, tone: 'bg-stone-700' },
  ];

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-green-800 via-green-700 to-emerald-600 p-8 text-white shadow-lg sm:p-10">
        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-green-200">
            Climate resilience command center
          </p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">
            Farm smarter. Waste less. Sell better.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-green-100">
            One platform for precision agriculture, cold-chain telemetry, crop disease
            detection, decentralized mandi pricing and rural logistics — built for
            smallholder resilience against climate volatility.
          </p>
        </div>
        <Sprout className="absolute -right-6 -bottom-8 h-64 w-64 text-green-500/20" strokeWidth={1} />
        <Activity className="absolute right-10 top-8 h-10 w-10 text-green-300/40" strokeWidth={1.5} />
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Monitored farmland"
          value={`${fmtNum(totalArea, 1)} ha`}
          sub={`${data.farms.length} active plots`}
          icon={<Sprout size={20} />}
        />
        <StatCard
          label="Average NDVI"
          value={avgNdvi.toFixed(2)}
          sub={avgNdvi >= 0.7 ? 'Healthy canopy' : avgNdvi >= 0.5 ? 'Watch closely' : 'Stress detected'}
          icon={<TrendingUp size={20} />}
          tone={avgNdvi >= 0.7 ? 'green' : 'amber'}
        />
        <StatCard
          label="Cold-chain alerts"
          value={alerts.length}
          sub={alerts.length ? alerts.map((a) => a.name.split(' ')[0]).join(', ') : 'All units nominal'}
          icon={<AlertTriangle size={20} />}
          tone={alerts.length ? 'amber' : 'green'}
        />
        <StatCard
          label="Routes in motion"
          value={activeRoutes.length}
          sub={`${data.routes.length} in the last cycle`}
          icon={<Truck size={20} />}
          tone="stone"
        />
      </div>

      {/* Quick links */}
      <div>
        <SectionHeader title="Modules" subtitle="Jump into a capability" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {quickLinks.map((q) => (
            <button
              key={q.id}
              onClick={() => onNavigate(q.id)}
              className="card group p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className={`inline-flex rounded-xl p-2.5 text-white ${q.tone}`}>
                <q.icon size={20} />
              </div>
              <p className="mt-3 font-bold text-stone-900">{q.label}</p>
              <p className="mt-0.5 text-xs text-stone-500">{q.desc}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-green-700 opacity-0 transition group-hover:opacity-100">
                Open <ArrowRight size={12} />
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Latest scans */}
        <div>
          <SectionHeader
            title="Latest disease scans"
            subtitle="Vision model results"
            action={
              <button onClick={() => onNavigate('vision')} className="text-xs font-semibold text-green-700 hover:underline">
                View all
              </button>
            }
          />
          <div className="space-y-3">
            {data.scans.map((s) => (
              <div key={s.id} className="card flex items-center gap-4 p-4">
                <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                  <Leaf size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-stone-900">
                    {s.diagnosis} <span className="font-normal text-stone-400">· {s.crop}</span>
                  </p>
                  <p className="truncate text-xs text-stone-500">
                    {s.farm_name} · {timeAgo(s.scanned_at)} · {s.confidence}% confidence
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${
                    s.severity === 'high'
                      ? 'bg-rose-50 text-rose-700 ring-rose-200'
                      : s.severity === 'moderate'
                        ? 'bg-amber-50 text-amber-700 ring-amber-200'
                        : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                  }`}
                >
                  {s.severity}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Market movers */}
        <div>
          <SectionHeader
            title="Market movers"
            subtitle="Community-verified mandi prices"
            action={
              <button onClick={() => onNavigate('mandi')} className="text-xs font-semibold text-green-700 hover:underline">
                View all
              </button>
            }
          />
          <div className="card divide-y divide-stone-100">
            {[...data.prices]
              .sort((a, b) => Math.abs(b.change_pct) - Math.abs(a.change_pct))
              .slice(0, 5)
              .map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-stone-900">{p.commodity}</p>
                    <p className="truncate text-xs text-stone-500">{p.mandi} · {p.region}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-stone-900">{fmtMoney(p.price_per_quintal)}</span>
                    <ChangePill pct={p.change_pct} />
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Active routes */}
      <div>
        <SectionHeader
          title="Routes in motion"
          subtitle="Rural logistics pipeline"
          action={
            <button onClick={() => onNavigate('logistics')} className="text-xs font-semibold text-green-700 hover:underline">
              Plan & optimize
            </button>
          }
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.routes.slice(0, 3).map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-stone-900">
                  {r.origin.split(' ')[0]} → {r.destination.split(' ')[0]}
                </p>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${STATUS_STYLES[r.status] ?? 'bg-stone-100 text-stone-600 ring-stone-200'}`}>
                  {r.status}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-2 text-xs text-stone-500">
                <Droplets size={12} className={r.cold_chain ? 'text-sky-500' : 'text-stone-300'} />
                {r.cold_chain ? 'Cold chain' : 'Ambient'} · {r.distance_km} km · {r.load_tonnes} t
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
