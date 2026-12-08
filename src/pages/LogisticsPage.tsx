import { useEffect, useMemo, useState } from 'react';
import { Truck, Plus, X, MapPin, Snowflake, Route as RouteIcon, IndianRupee, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { LogisticsRoute } from '@/lib/supabase';
import { SectionHeader, Spinner, ErrorState, EmptyState, StatCard } from '@/components/ui';
import { fmtNum, fmtMoney, STATUS_STYLES } from '@/lib/format';

interface NewRoute {
  origin: string;
  destination: string;
  distance_km: string;
  load_tonnes: string;
  vehicle: string;
  cold_chain: boolean;
}

const emptyForm: NewRoute = {
  origin: '',
  destination: '',
  distance_km: '',
  load_tonnes: '',
  vehicle: 'Reefer truck 10T',
  cold_chain: false,
};

const VEHICLES = [
  { name: 'Mini truck 6T', costPerTonKm: 19.5, kmPerHour: 42 },
  { name: 'Reefer truck 7T', costPerTonKm: 16.8, kmPerHour: 44 },
  { name: 'Reefer truck 10T', costPerTonKm: 14.2, kmPerHour: 45 },
  { name: 'Truck 16T', costPerTonKm: 10.1, kmPerHour: 48 },
  { name: 'Trailer 20T', costPerTonKm: 8.4, kmPerHour: 50 },
];

const CYCLE_TIMES: Record<string, number> = {
  loading: 1.0,
  unloading: 0.75,
  checkpoint: 0.5,
};

export default function LogisticsPage() {
  const [routes, setRoutes] = useState<LogisticsRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<NewRoute>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState<string | null>(null);
  const [optimizer, setOptimizer] = useState<{
    distance: string;
    load: string;
    coldChain: boolean;
    result: { vehicle: (typeof VEHICLES)[number]; eta: number; totalCost: number } | null;
  }>({ distance: '', load: '', coldChain: false, result: null });

  const load = async () => {
    const { data, error: err } = await supabase
      .from('logistics_routes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(60);
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    setRoutes(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    (async () => {
      await load();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const dist = Number(form.distance_km);
    const loadT = Number(form.load_tonnes);
    if (
      !form.origin.trim() ||
      !form.destination.trim() ||
      !Number.isFinite(dist) ||
      dist <= 0 ||
      !Number.isFinite(loadT) ||
      loadT <= 0
    ) {
      setFormError('Origin, destination, a positive distance and a positive load are required.');
      return;
    }
    setSubmitting(true);
    // pick vehicle greedily and derive cost + ETA server-side-equivalently
    const capacityFor = (name: string) => parseInt(name.match(/(\d+)T$/)?.[1] ?? '0', 10);
    const feasible = VEHICLES.filter((v) => capacityFor(v.name) >= loadT);
    const chosen = (feasible.length > 0 ? feasible : [VEHICLES[VEHICLES.length - 1]]).reduce((a, b) =>
      a.costPerTonKm <= b.costPerTonKm ? a : b,
    );
    const eta = Math.round((dist / chosen.kmPerHour + CYCLE_TIMES.loading + CYCLE_TIMES.unloading + (form.cold_chain ? 0.25 : 0)) * 10) / 10;
    const { error: insErr } = await supabase.from('logistics_routes').insert({
      origin: form.origin.trim(),
      destination: form.destination.trim(),
      distance_km: Math.round(dist),
      load_tonnes: loadT,
      vehicle: chosen.name,
      cost_per_ton_km: chosen.costPerTonKm,
      eta_hours: eta,
      cold_chain: form.cold_chain,
      status: 'scheduled',
    });
    setSubmitting(false);
    if (insErr) {
      setFormError(insErr.message);
      return;
    }
    setForm(emptyForm);
    setShowForm(false);
    await load();
  };

  const advanceStatus = async (r: LogisticsRoute) => {
    const next: Record<string, string> = {
      scheduled: 'in-transit',
      'in-transit': 'delivered',
    };
    const to = next[r.status];
    if (!to) return;
    setStatusBusy(r.id);
    await supabase.from('logistics_routes').update({ status: to }).eq('id', r.id);
    await load();
    setStatusBusy(null);
  };

  const runOptimizer = (e: React.FormEvent) => {
    e.preventDefault();
    const dist = Number(optimizer.distance);
    const loadT = Number(optimizer.load);
    if (!Number.isFinite(dist) || dist <= 0 || !Number.isFinite(loadT) || loadT <= 0) {
      setOptimizer({ ...optimizer, result: null });
      return;
    }
    const capacityFor = (name: string) => parseInt(name.match(/(\d+)T$/)?.[1] ?? '0', 10);
    const feasible = VEHICLES.filter((v) => capacityFor(v.name) >= loadT);
    const candidates = feasible.length > 0 ? feasible : [VEHICLES[VEHICLES.length - 1]];
    const best = candidates.reduce((a, b) => (a.costPerTonKm <= b.costPerTonKm ? a : b));
    const eta =
      Math.round((dist / best.kmPerHour + CYCLE_TIMES.loading + CYCLE_TIMES.unloading + (optimizer.coldChain ? 0.25 : 0)) * 10) / 10;
    const totalCost = Math.round(best.costPerTonKm * loadT * dist);
    setOptimizer({ ...optimizer, result: { vehicle: best, eta, totalCost } });
  };

  const totals = useMemo(() => {
    const active = routes.filter((r) => r.status !== 'delivered');
    const cost = (r: LogisticsRoute) => r.cost_per_ton_km * Number(r.load_tonnes) * r.distance_km;
    return {
      active: active.length,
      inFlight: routes.filter((r) => r.status === 'in-transit').length,
      coldChain: routes.filter((r) => r.cold_chain && r.status !== 'delivered').length,
      pipelineCost: routes.filter((r) => r.status !== 'delivered').reduce((s, r) => s + cost(r), 0),
    };
  }, [routes]);

  if (loading) return <Spinner label="Loading routes" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Rural Logistics Optimization</h1>
          <p className="mt-1 text-sm text-stone-500">
            Plan produce movement from farm gates and cold stores to markets — with cost and ETA optimization.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Cancel' : 'Plan route'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-4 p-5">
          {formError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{formError}</p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="stat-label">Origin</span>
              <input className="input-field mt-1" value={form.origin} placeholder="e.g. Nashik Cold Hub 1"
                onChange={(e) => setForm({ ...form, origin: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Destination</span>
              <input className="input-field mt-1" value={form.destination} placeholder="e.g. Mumbai Vashi Market"
                onChange={(e) => setForm({ ...form, destination: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Distance (km)</span>
              <input className="input-field mt-1" type="number" min="1" step="1" value={form.distance_km}
                placeholder="e.g. 210"
                onChange={(e) => setForm({ ...form, distance_km: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Load (tonnes)</span>
              <input className="input-field mt-1" type="number" min="0.1" step="0.1" value={form.load_tonnes}
                placeholder="e.g. 9.5"
                onChange={(e) => setForm({ ...form, load_tonnes: e.target.value })} />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
            <input
              type="checkbox"
              checked={form.cold_chain}
              onChange={(e) => setForm({ ...form, cold_chain: e.target.checked })}
              className="h-4 w-4 rounded border-stone-300 text-green-700 focus:ring-green-600"
            />
            Requires cold chain (reefer)
          </label>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Planning…' : 'Plan route'}
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active routes" value={totals.active} icon={<RouteIcon size={20} />} />
        <StatCard label="In transit now" value={totals.inFlight} icon={<Truck size={20} />} tone="amber" />
        <StatCard label="Cold-chain loads" value={totals.coldChain} icon={<Snowflake size={20} />} tone="sky" />
        <StatCard label="Pipeline freight cost" value={fmtMoney(Math.round(totals.pipelineCost))} icon={<IndianRupee size={20} />} tone="stone" />
      </div>

      {/* Optimizer */}
      <div className="card p-5">
        <SectionHeader title="Vehicle & cost optimizer" subtitle="Compare the fleet for a given leg and load" />
        <form onSubmit={runOptimizer} className="flex flex-wrap items-end gap-4">
          <label className="block">
            <span className="stat-label">Distance (km)</span>
            <input className="input-field mt-1 w-36" type="number" min="1" value={optimizer.distance}
              onChange={(e) => setOptimizer({ ...optimizer, distance: e.target.value, result: null })} />
          </label>
          <label className="block">
            <span className="stat-label">Load (t)</span>
            <input className="input-field mt-1 w-28" type="number" min="0.1" step="0.1" value={optimizer.load}
              onChange={(e) => setOptimizer({ ...optimizer, load: e.target.value, result: null })} />
          </label>
          <label className="flex items-center gap-2 pb-2.5 text-sm font-medium text-stone-700">
            <input
              type="checkbox"
              checked={optimizer.coldChain}
              onChange={(e) => setOptimizer({ ...optimizer, coldChain: e.target.checked, result: null })}
              className="h-4 w-4 rounded border-stone-300 text-green-700 focus:ring-green-600"
            />
            Cold chain
          </label>
          <button type="submit" className="btn-primary">Optimize</button>
        </form>

        {optimizer.result && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-green-50 p-4 ring-1 ring-green-100 sm:grid-cols-3">
            <div>
              <p className="stat-label">Recommended vehicle</p>
              <p className="mt-1 flex items-center gap-1.5 font-bold text-stone-900">
                <Truck size={16} className="text-green-700" /> {optimizer.result.vehicle.name}
              </p>
            </div>
            <div>
              <p className="stat-label">Estimated freight cost</p>
              <p className="mt-1 flex items-center gap-1.5 font-bold text-stone-900">
                <IndianRupee size={16} className="text-green-700" />
                {fmtMoney(optimizer.result.totalCost ?? 0)}
              </p>
            </div>
            <div>
              <p className="stat-label">Estimated ETA</p>
              <p className="mt-1 flex items-center gap-1.5 font-bold text-stone-900">
                <Clock size={16} className="text-green-700" /> {optimizer.result.eta} h
              </p>
            </div>
          </div>
        )}
      </div>

      <div>
        <SectionHeader title="Route board" subtitle="Advance a shipment through its lifecycle" />
        {routes.length === 0 ? (
          <EmptyState message="No routes planned yet. Plan the first shipment above." />
        ) : (
          <div className="space-y-3">
            {routes.map((r) => {
              const totalCost = Math.round(r.cost_per_ton_km * Number(r.load_tonnes) * r.distance_km);
              return (
                <div key={r.id} className="card p-5 transition hover:shadow-md">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-stone-900">
                          {r.origin} <span className="text-stone-400">→</span> {r.destination}
                        </h3>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${STATUS_STYLES[r.status] ?? 'bg-stone-100 text-stone-600 ring-stone-200'}`}>
                          {r.status}
                        </span>
                        {r.cold_chain && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200">
                            <Snowflake size={11} /> cold chain
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-stone-500">
                        <span className="flex items-center gap-1"><MapPin size={12} /> {r.distance_km} km</span>
                        <span className="flex items-center gap-1"><Truck size={12} /> {r.vehicle} · {fmtNum(r.load_tonnes)} t</span>
                        <span className="flex items-center gap-1"><Clock size={12} /> ETA {fmtNum(r.eta_hours)} h</span>
                        <span className="flex items-center gap-1"><IndianRupee size={12} /> ₹{r.cost_per_ton_km}/t-km · {fmtMoney(totalCost)} total</span>
                      </div>
                    </div>
                    {r.status !== 'delivered' && (
                      <button onClick={() => advanceStatus(r)} disabled={statusBusy === r.id} className="btn-ghost text-xs">
                        {statusBusy === r.id ? 'Updating…' : r.status === 'scheduled' ? 'Dispatch' : 'Mark delivered'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
