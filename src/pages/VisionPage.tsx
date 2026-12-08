import { useEffect, useState } from 'react';
import { Leaf, Plus, X, Camera, ShieldAlert, Stethoscope, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { CropScan } from '@/lib/supabase';
import { SectionHeader, Spinner, ErrorState, EmptyState, StatCard } from '@/components/ui';
import { timeAgo, SEVERITY_STYLES } from '@/lib/format';

interface NewScan {
  farm_name: string;
  crop: string;
  symptoms: string;
}

const emptyForm: NewScan = { farm_name: '', crop: '', symptoms: '' };

// Lightweight on-device style "vision model": keyword-driven diagnosis engine.
// Maps observed symptoms to known diseases with confidence scoring.
const DISEASE_RULES: {
  diagnosis: string;
  keywords: string[];
  base: number;
  severity: string;
  treatment: string;
}[] = [
  {
    diagnosis: 'Early blight (Alternaria solani)',
    keywords: ['yellow ring', 'rings', 'dark spot', 'spots', 'bullseye', 'leaf curl', 'brown spot'],
    base: 88,
    severity: 'moderate',
    treatment: 'Remove affected leaves; apply copper-based fungicide weekly; improve airflow and avoid overhead watering.',
  },
  {
    diagnosis: 'Powdery mildew',
    keywords: ['white powder', 'powdery', 'white film', 'grey coating', 'dusty'],
    base: 90,
    severity: 'moderate',
    treatment: 'Apply sulphur dust at dusk; thin canopy to reduce humidity; avoid overhead irrigation.',
  },
  {
    diagnosis: 'Bacterial leaf blight',
    keywords: ['lesion', 'brown margin', 'leaf tips', 'wilt edges', 'yellow border'],
    base: 82,
    severity: 'low',
    treatment: 'Drain field for 48 hours; balance potassium; avoid excess nitrogen; use disease-free seed.',
  },
  {
    diagnosis: 'Stripe rust',
    keywords: ['yellow streak', 'streaks', 'stripes', 'rust pustules', 'orange dust'],
    base: 86,
    severity: 'moderate',
    treatment: 'Scout weekly; apply triazole fungicide if 5% of leaf area is affected.',
  },
  {
    diagnosis: 'Late blight (Phytophthora infestans)',
    keywords: ['water-soaked', 'white mold underside', 'rapid wilting', 'black patches', 'oomycete'],
    base: 91,
    severity: 'high',
    treatment: 'Act immediately: remove and destroy infected plants; apply protective fungicide (mancozeb); harvest early if spread accelerates.',
  },
  {
    diagnosis: 'Leaf rust',
    keywords: ['rust', 'orange spots', 'red-brown pustules'],
    base: 80,
    severity: 'moderate',
    treatment: 'Apply demethylation-inhibitor fungicide; plant rust-resistant varieties next season.',
  },
  {
    diagnosis: 'Downy mildew',
    keywords: ['yellow patches', 'purple-grey mold', 'underside fuzz', 'stunted'],
    base: 84,
    severity: 'moderate',
    treatment: 'Improve drainage and airflow; apply metalaxyl-based fungicide; rotate crops.',
  },
  {
    diagnosis: 'Nitrogen deficiency',
    keywords: ['pale', 'yellowing lower leaves', 'uniform yellow', 'stunted growth'],
    base: 78,
    severity: 'low',
    treatment: 'Top-dress with nitrogen-rich fertilizer; incorporate legumes in rotation.',
  },
];

function analyze(symptoms: string): { diagnosis: string; confidence: number; severity: string; treatment: string } {
  const text = symptoms.toLowerCase();
  let best: { score: number; rule: (typeof DISEASE_RULES)[number] } | null = null;
  for (const rule of DISEASE_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (text.includes(kw)) score += kw.includes(' ') ? 18 : 12;
    }
    if (!best || score > best.score) best = { score, rule };
  }
  if (!best || best.score === 0) {
    return {
      diagnosis: 'Inconclusive — rescan with clearer symptoms',
      confidence: 40,
      severity: 'low',
      treatment: 'Capture a well-lit close-up of affected and healthy tissue; include leaf underside where possible.',
    };
  }
  const confidence = Math.min(97, best.rule.base + Math.floor(best.score / 4));
  return {
    diagnosis: best.rule.diagnosis,
    confidence,
    severity: best.rule.severity,
    treatment: best.rule.treatment,
  };
}

export default function VisionPage() {
  const [scans, setScans] = useState<CropScan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<NewScan>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [preview, setPreview] = useState<CropScan | null>(null);

  const load = async () => {
    const { data, error: err } = await supabase
      .from('crop_scans')
      .select('*')
      .order('scanned_at', { ascending: false })
      .limit(50);
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    setScans(data ?? []);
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
    if (!form.farm_name.trim() || !form.crop.trim() || !form.symptoms.trim()) {
      setFormError('Farm, crop and symptom description are all required.');
      return;
    }
    setSubmitting(true);
    const result = analyze(form.symptoms);
    const { data, error: insErr } = await supabase
      .from('crop_scans')
      .insert({
        farm_name: form.farm_name.trim(),
        crop: form.crop.trim(),
        symptoms: form.symptoms.trim(),
        diagnosis: result.diagnosis,
        confidence: result.confidence,
        severity: result.severity,
        treatment: result.treatment,
      })
      .select()
      .single();
    setSubmitting(false);
    if (insErr) {
      setFormError(insErr.message);
      return;
    }
    setForm(emptyForm);
    setShowForm(false);
    if (data) setPreview(data);
    await load();
  };

  if (loading) return <Spinner label="Loading scans" />;
  if (error) return <ErrorState message={error} />;

  const highSeverity = scans.filter((s) => s.severity === 'high').length;
  const avgConfidence =
    scans.length > 0 ? Math.round(scans.reduce((s, x) => s + x.confidence, 0) / scans.length) : 0;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900">Crop Disease Vision</h1>
          <p className="mt-1 text-sm text-stone-500">
            Describe what you see on the plant — the diagnostic model matches symptoms to known diseases and prescribes treatment.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Cancel' : 'New scan'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Scans on record" value={scans.length} icon={<Camera size={20} />} tone="green" />
        <StatCard label="High-severity findings" value={highSeverity} icon={<ShieldAlert size={20} />} tone={highSeverity ? 'rose' : 'green'} />
        <StatCard label="Avg model confidence" value={`${avgConfidence}%`} icon={<Sparkles size={20} />} tone="sky" />
      </div>

      {showForm && (
        <form onSubmit={submit} className="card space-y-4 p-5">
          {formError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{formError}</p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="stat-label">Farm</span>
              <input className="input-field mt-1" value={form.farm_name} placeholder="e.g. Kaveri Vegetable Farm"
                onChange={(e) => setForm({ ...form, farm_name: e.target.value })} />
            </label>
            <label className="block">
              <span className="stat-label">Crop</span>
              <input className="input-field mt-1" value={form.crop} placeholder="e.g. Tomato"
                onChange={(e) => setForm({ ...form, crop: e.target.value })} />
            </label>
          </div>
          <label className="block">
            <span className="stat-label">Observed symptoms</span>
            <textarea
              className="input-field mt-1 min-h-[90px]"
              value={form.symptoms}
              placeholder="e.g. yellow rings with dark spots on leaves, some leaf curl"
              onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
            />
            <span className="mt-1 block text-[11px] text-stone-400">
              Try phrases like “white powdery film”, “yellow streaks”, “water-soaked patches”, “rust pustules”.
            </span>
          </label>
          <button type="submit" disabled={submitting} className="btn-primary">
            <Leaf size={16} />
            {submitting ? 'Analyzing…' : 'Run diagnosis'}
          </button>
        </form>
      )}

      {preview && (
        <div className="card border-emerald-200 bg-emerald-50/60 p-5">
          <p className="stat-label flex items-center gap-1.5 text-emerald-700">
            <Stethoscope size={14} /> Latest diagnosis
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <p className="text-lg font-bold text-stone-900">{preview.diagnosis}</p>
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${SEVERITY_STYLES[preview.severity]}`}>
              {preview.severity} · {preview.confidence}%
            </span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-stone-700">{preview.treatment}</p>
        </div>
      )}

      <div>
        <SectionHeader title="Scan history" subtitle="Most recent first" />
        {scans.length === 0 ? (
          <EmptyState message="No scans yet. Run your first diagnosis above." />
        ) : (
          <div className="space-y-3">
            {scans.map((s) => (
              <div key={s.id} className="card p-5 transition hover:shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-stone-900">{s.diagnosis}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ring-1 ${SEVERITY_STYLES[s.severity] ?? SEVERITY_STYLES.low}`}>
                        {s.severity}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {s.crop} · {s.farm_name} · {timeAgo(s.scanned_at)}
                    </p>
                    <p className="mt-2 text-sm text-stone-600">
                      <span className="font-semibold text-stone-700">Symptoms:</span> {s.symptoms}
                    </p>
                    <p className="mt-1 text-sm text-stone-600">
                      <span className="font-semibold text-stone-700">Treatment:</span> {s.treatment}
                    </p>
                  </div>
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full bg-green-50 ring-2 ring-green-100">
                    <span className="text-sm font-extrabold text-green-700">{s.confidence}%</span>
                    <span className="text-[9px] font-semibold uppercase text-green-500">conf.</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
