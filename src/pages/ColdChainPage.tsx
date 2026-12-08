import { useEffect, useState } from 'react';
import {
  Snowflake,
  Thermometer,
  DoorOpen,
  Zap,
  Package,
  AlertTriangle,
  MinusCircle,
  PlusCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { ColdStorageUnit } from '@/lib/supabase';
import { SectionHeader, Spinner, ErrorState, EmptyState, StatCard } from '@/components/ui';
import { fmtNum, timeAgo, ALERT_STYLES } from '@/lib/format';

export default function ColdChainPage() {
  const [units, setUnits] = useState<ColdStorageUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    const { data, error: err } = await supabase
      .from('cold_storage_units')
      .select('*')
      .order('name');
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    setUnits(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    (async () => {
      await load();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const adjustTemp = async (unit: ColdStorageUnit, delta: number) => {
    setBusyId(unit.id);
    const next = Math.max(-30, Math.min(25, Number(unit.temperature_c) + delta));
    await supabase
      .from('cold_storage_units')
      .update({
        temperature_c: Math.round(next * 10) / 10,
        updated_at: new Date().toISOString(),
        alert_level:
          Math.abs(next - unit.target_temp_c) > 3
            ? 'critical'
            : Math.abs(next - unit.target_temp_c) > 1.5
              ? 'warning'
              : 'ok',
      })
      .eq('id', unit.id);
    await load();
    setBusyId(null);
  };

  if (loading) return <Spinner label="Loading cold storage" />;
  if (error) return <ErrorState message={error} />;

  const alerts = units.filter((u) => u.alert_level !== 'ok');
  const totalPower = units.reduce((s, u) => s + Number(u.power_kwh_today), 0);
  const totalLoad = units.reduce((s, u) => s + u.capacity_kg, 0);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Cold Storage Telemetry</h1>
          <p className="mt-1 text-sm text-stone-500">
            Live temperature, humidity, compressor and energy monitoring across the post-harvest chain.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-500" />
          </span>
          Telemetry live
        </div>
      </div>

      {units.length === 0 ? (
        <EmptyState message="No cold storage units registered yet." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Units online" value={units.length} icon={<Snowflake size={20} />} tone="sky" />
            <StatCard
              label="Active alerts"
              value={alerts.length}
              sub={alerts.length ? alerts.map((a) => a.name).join(', ') : 'All nominal'}
              icon={<AlertTriangle size={20} />}
              tone={alerts.length ? 'amber' : 'green'}
            />
            <StatCard label="Energy today" value={`${fmtNum(totalPower, 0)} kWh`} icon={<Zap size={20} />} tone="amber" />
            <StatCard label="Total capacity" value={`${fmtNum(totalLoad / 1000, 1)} t`} icon={<Package size={20} />} tone="stone" />
          </div>

          <div>
            <SectionHeader title="Storage units" subtitle="Adjust temperature to simulate sensor drift and watch alerts re-grade" />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {units.map((u) => {
                const drift = Number(u.temperature_c) - Number(u.target_temp_c);
                const driftCls =
                  Math.abs(drift) <= 1.5
                    ? 'text-emerald-600'
                    : Math.abs(drift) <= 3
                      ? 'text-amber-600'
                      : 'text-rose-600';
                return (
                  <div key={u.id} className="card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-stone-900">{u.name}</h3>
                        <p className="mt-0.5 text-xs text-stone-500">{u.location} · {u.produce}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ring-1 ${ALERT_STYLES[u.alert_level] ?? ALERT_STYLES.ok}`}>
                        {u.alert_level}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-center gap-6 rounded-2xl bg-gradient-to-b from-sky-50 to-white py-5 ring-1 ring-sky-100">
                      <button
                        onClick={() => adjustTemp(u, -0.5)}
                        disabled={busyId === u.id}
                        className="rounded-full bg-white p-2 text-sky-600 shadow-sm ring-1 ring-sky-200 transition hover:bg-sky-50 disabled:opacity-40"
                        aria-label="Decrease temperature"
                      >
                        <MinusCircle size={20} />
                      </button>
                      <div className="text-center">
                        <p className="flex items-center justify-center gap-1.5 text-3xl font-extrabold text-stone-900">
                          <Thermometer size={22} className="text-sky-500" />
                          {Number(u.temperature_c).toFixed(1)}°C
                        </p>
                        <p className={`mt-1 text-xs font-semibold ${driftCls}`}>
                          {drift >= 0 ? '+' : ''}{drift.toFixed(1)}° vs target {Number(u.target_temp_c).toFixed(1)}°C
                        </p>
                      </div>
                      <button
                        onClick={() => adjustTemp(u, 0.5)}
                        disabled={busyId === u.id}
                        className="rounded-full bg-white p-2 text-amber-600 shadow-sm ring-1 ring-amber-200 transition hover:bg-amber-50 disabled:opacity-40"
                        aria-label="Increase temperature"
                      >
                        <PlusCircle size={20} />
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                      <MiniStat label="Humidity" value={`${fmtNum(u.humidity_pct, 0)}%`} />
                      <MiniStat label="Compressor" value={u.compressor_status} />
                      <MiniStat label="Door opens" value={`${u.door_opens_today}`} icon={<DoorOpen size={12} />} />
                      <MiniStat label="Energy" value={`${fmtNum(u.power_kwh_today)} kWh`} icon={<Zap size={12} />} />
                    </div>
                    <p className="mt-3 text-[11px] text-stone-400">Updated {timeAgo(u.updated_at)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MiniStat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-stone-50 px-3 py-2 ring-1 ring-stone-100">
      <p className="stat-label flex items-center gap-1">{icon} {label}</p>
      <p className="mt-0.5 font-semibold capitalize text-stone-800">{value}</p>
    </div>
  );
}
