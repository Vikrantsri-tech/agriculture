import { useEffect, useMemo, useState } from 'react';
import { Store, Plus, X, BadgeCheck, TrendingUp, TrendingDown, Scale } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { MandiPrice } from '@/lib/supabase';
import { SectionHeader, Spinner, ErrorState, EmptyState, StatCard } from '@/components/ui';
import { fmtNum, fmtMoney, timeAgo, ChangePill } from '@/lib/format';

interface NewPrice {
  commodity: string;
  mandi: string;
  region: string;
  price_per_quintal: string;
  arrivals_tonnes: string;
}

const emptyForm: NewPrice = {
  commodity: '',
  mandi: '',
  region: '',
  price_per_quintal: '',
  arrivals_tonnes: '',
};

export default function MandiPage() {
  const [prices, setPrices] = useState<MandiPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commodity, setCommodity] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<NewPrice>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState<string | null>(null);

  const load = async () => {
    const { data, error: err } = await supabase
      .from('mandi_prices')
      .select('*')
      .order('recorded_at', { ascending: false })
      .limit(300);
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    setPrices(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    (async () => {
      await load();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commodities = useMemo(
    () => Array.from(new Set(prices.map((p) => p.commodity))).sort(),
    [prices],
  );

  const filtered = useMemo(
    () => (commodity === 'all' ? prices : prices.filter((p) => p.commodity === commodity)),
    [prices, commodity],
  );

  const summary = useMemo(() => {
    if (filtered.length === 0) return null;
    const avg =
      filtered.reduce((s, p) => s + p.price_per_quintal, 0) / filtered.length;
    const min = filtered.reduce((s, p) => (p.price_per_quintal < s.price_per_quintal ? p : s));
    const max = filtered.reduce((s, p) => (p.price_per_quintal > s.price_per_quintal ? p : s));
    const movers = [...filtered].sort((a, b) => b.change_pct - a.change_pct);
    return { avg, min, max, gainer: movers[0], loser: movers[movers.length - 1] };
  }, [filtered]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const price = Number(form.price_per_quintal);
    const arrivals = Number(form.arrivals_tonnes);
    if (
      !form.commodity.trim() ||
      !form.mandi.trim() ||
      !form.region.trim() ||
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(arrivals) ||
      arrivals < 0
    ) {
      setFormError('Please complete every field with valid values.');
      return;
    }
    setSubmitting(true);
    const { error: insErr } = await supabase
      .from('mandi_prices')
      .insert({
        commodity: form.commodity.trim(),
        mandi: form.mandi.trim(),
        region: form.region.trim(),
        price_per_quintal: Math.round(price),
        arrivals_tonnes: arrivals,
        change_pct: 0,
        is_verified: false,
        reported_by: 'community',
      });
    setSubmitting(false);
    if (insErr) {
      setFormError(insErr.message);
      return;
    }
    setForm(emptyForm);
    setShowForm(false);
    setCommodity('all');
    await load();
  };

  const toggleVerify = async (p: MandiPrice) => {
    setVerifyBusy(p.id);
    await supabase
      .from('mandi_prices')
      .update({ is_verified: !p.is_verified })
      .eq('id', p.id);
    await load();
    setVerifyBusy(null);
  };

  if (loading) return <Spinner label="Loading mandi prices" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Decentralized Mandi Pricing</h1>
          <p className="mt-1 text-sm text-stone-500">
            Crowdsourced and agent-verified wholesale prices across regional markets, updated in near real time.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Cancel' : 'Report price'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-4 p-5">
          {formError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{formError}</p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="block">
              <span className="stat-label">Commodity</span>
              <input className="input-field mt-1" value={form.commodity} placeholder="e.g. Onion"
                onChange={(e) => setForm({ ...form, commodity: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Mandi</span>
              <input className="input-field mt-1" value={form.mandi} placeholder="e.g. Lasalgaon APMC"
                onChange={(e) => setForm({ ...form, mandi: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Region</span>
              <input className="input-field mt-1" value={form.region} placeholder="e.g. Maharashtra"
                onChange={(e) => setForm({ ...form, region: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Price / quintal (₹)</span>
              <input className="input-field mt-1" type="number" min="1" step="1" value={form.price_per_quintal}
                placeholder="e.g. 1180"
                onChange={(e) => setForm({ ...form, price_per_quintal: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Arrivals (t)</span>
              <input className="input-field mt-1" type="number" min="0" step="0.1" value={form.arrivals_tonnes}
                placeholder="e.g. 450"
                onChange={(e) => setForm({ ...form, arrivals_tonnes: e.target.value })} />
            </label>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Reporting…' : 'Report price'}
          </button>
        </form>
      )}

      {/* Commodity filter */}
      <div className="flex flex-wrap gap-2">
        {['all', ...commodities].map((c) => (
          <button
            key={c}
            onClick={() => setCommodity(c)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold capitalize ring-1 transition ${
              commodity === c
                ? 'bg-green-700 text-white ring-green-700'
                : 'bg-white text-stone-600 ring-stone-300 hover:bg-stone-50'
            }`}
          >
            {c === 'all' ? 'All commodities' : c}
          </button>
        ))}
      </div>

      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Average price" value={fmtMoney(Math.round(summary.avg))} sub="per quintal, selected view" icon={<Scale size={20} />} />
          <StatCard
            label="Best market (max)"
            value={fmtMoney(summary.max.price_per_quintal)}
            sub={summary.max.mandi}
            icon={<TrendingUp size={20} />}
            tone="green"
          />
          <StatCard
            label="Lowest market (min)"
            value={fmtMoney(summary.min.price_per_quintal)}
            sub={summary.min.mandi}
            icon={<TrendingDown size={20} />}
            tone="rose"
          />
          <StatCard
            label="Top gainer"
            value={summary.gainer ? `${summary.gainer.commodity}` : '—'}
            sub={summary.gainer ? `${summary.gainer.mandi} · ${summary.gainer.change_pct > 0 ? '+' : ''}${summary.gainer.change_pct}%` : undefined}
            icon={<Store size={20} />}
            tone="amber"
          />
        </div>
      )}

      <div>
        <SectionHeader title="Price board" subtitle={`${filtered.length} listings`} />
        {filtered.length === 0 ? (
          <EmptyState message="No prices recorded for this selection yet. Report the first one." />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50 text-left">
                    <th className="px-4 py-3 stat-label">Commodity</th>
                    <th className="px-4 py-3 stat-label">Mandi</th>
                    <th className="px-4 py-3 stat-label">Region</th>
                    <th className="px-4 py-3 stat-label text-right">Price / qtl</th>
                    <th className="px-4 py-3 stat-label text-right">Change</th>
                    <th className="px-4 py-3 stat-label text-right">Arrivals</th>
                    <th className="px-4 py-3 stat-label">Source</th>
                    <th className="px-4 py-3 stat-label text-right">Reported</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filtered.map((p) => (
                    <tr key={p.id} className="transition hover:bg-stone-50/70">
                      <td className="px-4 py-3 font-semibold text-stone-900">{p.commodity}</td>
                      <td className="px-4 py-3 text-stone-700">{p.mandi}</td>
                      <td className="px-4 py-3 text-stone-500">{p.region}</td>
                      <td className="px-4 py-3 text-right font-bold text-stone-900">{fmtMoney(p.price_per_quintal)}</td>
                      <td className="px-4 py-3 text-right"><ChangePill pct={p.change_pct} /></td>
                      <td className="px-4 py-3 text-right text-stone-600">{fmtNum(p.arrivals_tonnes)} t</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleVerify(p)}
                          disabled={verifyBusy === p.id}
                          title={p.is_verified ? 'Verified — click to un-verify' : 'Unverified — click to verify'}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 transition ${
                            p.is_verified
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100'
                              : 'bg-stone-50 text-stone-500 ring-stone-200 hover:bg-stone-100'
                          }`}
                        >
                          <BadgeCheck size={12} />
                          {p.is_verified ? 'verified' : 'unverified'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-stone-400">{timeAgo(p.recorded_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
