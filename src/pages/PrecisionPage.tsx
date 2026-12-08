import { useEffect, useMemo, useState } from 'react';
import { Droplets, Thermometer, Wind, Plus, X, MapPin, Ruler, Leaf, Gauge } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Farm, SensorReading } from '@/lib/supabase';
import { SectionHeader, Spinner, ErrorState, EmptyState, StatCard } from '@/components/ui';
import { fmtNum, timeAgo } from '@/lib/format';

interface NewFarm {
  name: string;
  location: string;
  area_hectares: string;
  crop: string;
  irrigation_mode: string;
}

const emptyForm: NewFarm = {
  name: '',
  location: '',
  area_hectares: '',
  crop: '',
  irrigation_mode: 'drip',
};

const IRRIGATION_MODES = ['drip', 'sprinkler', 'flood', 'pivot', 'rainfed'];

function Sparkline({ values, color = '#15803d' }: { values: number[]; color?: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 160;
  const h = 40;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline
        points={pts.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={pts[pts.length - 1].split(',')[0]} cy={pts[pts.length - 1].split(',')[1]} r={3} fill={color} />
    </svg>
  );
}

function HealthBar({ score }: { score: number }) {
  const color =
    score >= 80 ? 'bg-emerald-500' : score >= 65 ? 'bg-amber-500' : 'bg-rose-500';
  return (
    <div className="h-2 w-24 overflow-hidden rounded-full bg-stone-200">
      <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${score}%` }} />
    </div>
  );
}

export default function PrecisionPage() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<NewFarm>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    const [farmsRes, readingsRes] = await Promise.all([
      supabase.from('farms').select('*').order('name'),
      supabase
        .from('farm_sensor_readings')
        .select('*')
        .order('recorded_at', { ascending: false })
        .limit(500),
    ]);
    if (farmsRes.error || readingsRes.error) {
      setError((farmsRes.error ?? readingsRes.error)?.message ?? 'Failed to load farms');
      setLoading(false);
      return;
    }
    setFarms(farmsRes.data ?? []);
    setReadings(readingsRes.data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    (async () => {
      await load();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const readingsByFarm = useMemo(() => {
    const map = new Map<string, SensorReading[]>();
    for (const r of readings) {
      const list = map.get(r.farm_id) ?? [];
      list.push(r);
      map.set(r.farm_id, list);
    }
    return map;
  }, [readings]);

  const latest = useMemo(() => {
    const map = new Map<string, SensorReading>();
    for (const r of readings) {
      if (!map.has(r.farm_id) || new Date(r.recorded_at) > new Date(map.get(r.farm_id)!.recorded_at)) {
        map.set(r.farm_id, r);
      }
    }
    return map;
  }, [readings]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const area = Number(form.area_hectares);
    if (!form.name.trim() || !form.location.trim() || !form.crop.trim() || !Number.isFinite(area) || area <= 0) {
      setFormError('Please fill every field with valid values.');
      return;
    }
    setSubmitting(true);
    const { error: insErr } = await supabase
      .from('farms')
      .insert({
        name: form.name.trim(),
        location: form.location.trim(),
        crop: form.crop.trim(),
        area_hectares: area,
        irrigation_mode: form.irrigation_mode,
        soil_health_score: 70,
        ndvi: 0.6,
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

  const simulateReading = async (farm: Farm) => {
    const base = latest.get(farm.id);
    const jitter = (delta: number) => Math.round((Math.random() - 0.5) * 2 * delta * 100) / 100;
    const { error: insErr } = await supabase.from('farm_sensor_readings').insert({
      farm_id: farm.id,
      temperature_c: Math.round(((base?.temperature_c ?? 26) + jitter(2)) * 10) / 10,
      humidity_pct: Math.round(Math.min(98, Math.max(20, (base?.humidity_pct ?? 60) + jitter(6)))),
      soil_moisture_pct: Math.round(Math.min(95, Math.max(5, (base?.soil_moisture_pct ?? 50) + jitter(5))) * 10) / 10,
      ph: Math.round(((base?.ph ?? 6.5) + jitter(0.2)) * 10) / 10,
      ndvi: Math.round(Math.min(0.95, Math.max(0.1, (base?.ndvi ?? farm.ndvi) + jitter(0.04))) * 100) / 100,
      light_lux: Math.round(32000 + Math.random() * 20000),
    });
    if (!insErr) await load();
  };

  if (loading) return <Spinner label="Loading farms" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Precision Agriculture</h1>
          <p className="mt-1 text-sm text-stone-500">
            Field-level telemetry: soil, canopy vigor, irrigation and climate conditions.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Cancel' : 'Register farm'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-4 p-5">
          {formError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="block">
              <span className="stat-label">Farm name</span>
              <input className="input-field mt-1" value={form.name} placeholder="e.g. Greenfields Plot B"
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Location</span>
              <input className="input-field mt-1" value={form.location} placeholder="e.g. Nashik, Maharashtra"
                onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Crop</span>
              <input className="input-field mt-1" value={form.crop} placeholder="e.g. Cotton"
                onChange={(e) => setForm({ ...form, crop: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Area (hectares)</span>
              <input className="input-field mt-1" type="number" min="0.1" step="0.1" value={form.area_hectares}
                placeholder="e.g. 8.5"
                onChange={(e) => setForm({ ...form, area_hectares: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Irrigation</span>
              <select className="input-field mt-1" value={form.irrigation_mode}
                onChange={(e) => setForm({ ...form, irrigation_mode: e.target.value })}>
                {IRRIGATION_MODES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Registering…' : 'Register farm'}
          </button>
        </form>
      )}

      {farms.length === 0 ? (
        <EmptyState message="No farms registered yet. Register your first plot to start collecting telemetry." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total area" value={`${fmtNum(farms.reduce((s, f) => s + Number(f.area_hectares), 0), 1)} ha`} icon={<Ruler size={20} />} />
            <StatCard
              label="Avg soil health"
              value={Math.round(farms.reduce((s, f) => s + f.soil_health_score, 0) / farms.length)}
              icon={<Gauge size={20} />}
              tone="amber"
            />
            <StatCard
              label="Avg NDVI"
              value={(farms.reduce((s, f) => s + Number(f.ndvi), 0) / farms.length).toFixed(2)}
              icon={<Leaf size={20} />}
              tone="green"
            />
            <StatCard label="Telemetry points" value={readings.length} icon={<Wind size={20} />} tone="sky" />
          </div>

          <div className="space-y-4">
            {farms.map((farm) => {
              const rs = (readingsByFarm.get(farm.id) ?? [])
                .slice()
                .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());
              const cur = latest.get(farm.id);
              return (
                <div key={farm.id} className="card p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-stone-900">{farm.name}</h3>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600 ring-1 ring-stone-200">
                          {farm.crop}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-stone-500">
                        <MapPin size={12} /> {farm.location} · {fmtNum(farm.area_hectares, 1)} ha · {farm.irrigation_mode} irrigation
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div>
                        <p className="stat-label">Soil health</p>
                        <div className="mt-1 flex items-center gap-2">
                          <HealthBar score={farm.soil_health_score} />
                          <span className="text-sm font-bold text-stone-700">{farm.soil_health_score}</span>
                        </div>
                      </div>
                      <button onClick={() => simulateReading(farm)} className="btn-ghost text-xs">
                        Simulate ping
                      </button>
                    </div>
                  </div>

                  {cur ? (
                    <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                      <Metric icon={<Thermometer size={14} />} label="Air temp" value={`${fmtNum(cur.temperature_c)}°C`} spark={rs.map((r) => Number(r.temperature_c))} color="#d97706" />
                      <Metric icon={<Wind size={14} />} label="Humidity" value={`${fmtNum(cur.humidity_pct, 0)}%`} spark={rs.map((r) => Number(r.humidity_pct))} color="#0284c7" />
                      <Metric icon={<Droplets size={14} />} label="Soil moisture" value={`${fmtNum(cur.soil_moisture_pct)}%`} spark={rs.map((r) => Number(r.soil_moisture_pct))} color="#0e7490" />
                      <Metric label="pH" value={fmtNum(cur.ph)} spark={rs.map((r) => Number(r.ph))} color="#7c3aed" />
                      <Metric label="NDVI" value={Number(cur.ndvi).toFixed(2)} spark={rs.map((r) => Number(r.ndvi))} color="#15803d" />
                      <Metric label="Light" value={`${fmtNum(cur.light_lux, 0)} lx`} spark={rs.map((r) => r.light_lux)} color="#a16207" />
                      <p className="col-span-2 text-[11px] text-stone-400 sm:col-span-3 lg:col-span-6">
                        Last reading {timeAgo(cur.recorded_at)} · {rs.length} points in window
                      </p>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-stone-400">No telemetry yet — press “Simulate ping” to record a reading.</p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  spark,
  color,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  spark: number[];
  color: string;
}) {
  return (
    <div className="rounded-xl border border-stone-100 bg-stone-50/60 p-3">
      <p className="stat-label flex items-center gap-1">{icon} {label}</p>
      <p className="mt-1 text-base font-bold text-stone-900">{value}</p>
      {spark.length > 1 && (
        <div className="mt-1">
          <Sparkline values={spark} color={color} />
        </div>
      )}
    </div>
  );
}
