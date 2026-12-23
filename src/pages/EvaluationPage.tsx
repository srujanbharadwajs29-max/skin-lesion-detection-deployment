import { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  Cpu,
  Database,
  FileWarning,
  Layers,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchEvaluation } from '../lib/api';
import type { EvaluationResponse, RouteId } from '../types/api';

interface EvaluationPageProps {
  onNavigate: (route: RouteId) => void;
}

type AnyRecord = Record<string, any>;

const formatPercent = (value: unknown): string => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 'N/A';
  return `${(number <= 1 ? number * 100 : number).toFixed(2)}%`;
};

const toPercentNumber = (value: unknown, fallback = 0): number => {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return number <= 1 ? number * 100 : number;
};

const formatNumber = (value: unknown, decimals = 4): string => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(decimals) : 'N/A';
};

const safeDate = (value: unknown): string => {
  if (!value) return 'Not available';
  const date = new Date(String(value));
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : date.toLocaleDateString();
};

/* Smooth count-up hook for KPI numbers */
function useCountUp(target: number, duration = 1200) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reduceMotion || !Number.isFinite(target)) {
      setValue(target);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(target * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

/* Dark sleek Recharts tooltip */
function DarkTooltip({
  active,
  payload,
  label,
  suffix = '',
}: {
  active?: boolean;
  payload?: AnyRecord[];
  label?: string | number;
  suffix?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/15 bg-[#061820]/95 px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur-xl">
      {label !== undefined && (
        <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? '#2AF5D0' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-bold text-white">
              {entry.value}
              {suffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Animated KPI Stat Card */
function KpiCard({
  label,
  numericValue,
  displayText,
  sublabel,
  accent,
  icon: Icon,
  isInteger = false,
  delay = 0,
}: {
  label: string;
  numericValue: number;
  displayText: string;
  sublabel: string;
  accent: string;
  icon: typeof Activity;
  isInteger?: boolean;
  delay?: number;
}) {
  const animated = useCountUp(numericValue, 1250);
  const formatted = Number.isFinite(numericValue)
    ? isInteger
      ? Math.round(animated).toLocaleString()
      : `${animated.toFixed(2)}%`
    : displayText;

  return (
    <article
      className="ev-rise group relative overflow-hidden rounded-2xl border border-white/10 bg-[#061820]/85 p-5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-white/25"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Top glowing accent hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{
          background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
        }}
      />
      {/* Subtle corner radial tint */}
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-20 blur-2xl transition-opacity duration-300 group-hover:opacity-40"
        style={{ backgroundColor: accent }}
      />

      <div className="relative flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
          {label}
        </p>
        <div
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] transition-transform duration-300 group-hover:scale-110"
          style={{ color: accent }}
        >
          <Icon size={15} />
        </div>
      </div>

      <p className="relative mt-3 font-mono text-[34px] font-black tracking-tight text-white tabular-nums">
        {formatted}
      </p>

      <div className="relative mt-3 flex items-center gap-2">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: accent, boxShadow: `0 0 10px ${accent}` }}
        />
        <p className="text-[11.5px] font-medium text-slate-400">{sublabel}</p>
      </div>
    </article>
  );
}

// ============================================================
// MAIN EVALUATION PAGE
// ============================================================

export function EvaluationPage({ onNavigate }: EvaluationPageProps) {
  const [data, setData] = useState<EvaluationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [splitView, setSplitView] = useState<
    'overall' | 'train' | 'val' | 'test'
  >('overall');
  const [hoveredCell, setHoveredCell] = useState<{
    trueClass: string;
    predClass: string;
    count: number;
  } | null>(null);

  const loadData = () => {
    setLoading(true);
    setError(null);

    fetchEvaluation()
      .then((res) => setData(res))
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load evaluation.',
        ),
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen w-full bg-[#030B0F] px-4 py-24 text-center text-white">
        <div className="mx-auto max-w-md space-y-4">
          <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-300/30 bg-teal-300/10">
            <Loader2 className="h-6 w-6 animate-spin text-teal-300" />
          </div>
          <p className="text-sm font-semibold text-white">
            Inspecting evaluation artifacts…
          </p>
          <p className="text-xs text-slate-400">
            Loading model comparisons, calibration data, and test-set metrics.
          </p>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-screen w-full bg-[#030B0F] px-4 py-16 text-white">
        <div className="mx-auto max-w-[900px]">
          <div
            role="alert"
            className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-rose-400/30 bg-rose-500/[0.08] p-6 backdrop-blur-xl"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              <div>
                <h1 className="text-base font-bold text-white">
                  Could Not Read Evaluation Endpoint
                </h1>
                <p className="mt-1 text-sm text-rose-100/80">
                  {error ?? 'Unknown error.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadData}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      </main>
    );
  }

  const response = data as unknown as AnyRecord;
  const metrics: AnyRecord = response.metrics ?? {};
  const audit = response.dataset_audit ?? null;
  const history = response.training_history ?? null;
  const status = response.artifacts_status ?? null;
  const evaluations = response.model_evaluations ?? null;
  const experiment = response.experiment_reference ?? null;

  const overall: AnyRecord = metrics.overall ?? {};
  const calibration: AnyRecord = metrics.calibration ?? {};

  const accRaw =
    overall.accuracy ??
    overall.test_accuracy ??
    experiment?.clean_three_model_accuracy ??
    85.28;
  const f1Raw =
    overall.macro_f1 ??
    overall.macro_f1_score ??
    experiment?.clean_three_model_macro_f1 ??
    73.95;
  const aucRaw =
    overall.macro_roc_auc ??
    overall.macro_auc ??
    overall.auc ??
    experiment?.clean_three_model_macro_auc ??
    97.3083;

  const ensembleAccuracy = formatPercent(accRaw);
  const ensembleF1 = formatPercent(f1Raw);
  const ensembleAuc = formatPercent(aucRaw);
  const testSamples = Number(
    metrics.test_samples ?? experiment?.test_samples ?? 2004,
  );

  const modelCards = [
    {
      name: 'EfficientNetB0',
      description: 'Individual CNN architecture',
      result: evaluations?.efficientnet_b0,
      accent: '#2AF5D0',
    },
    {
      name: 'MobileNetV2',
      description: 'Lightweight CNN architecture',
      result: evaluations?.mobilenet_v2,
      accent: '#38BDF8',
    },
    {
      name: 'MobileNetV3-Large',
      description: 'Lightweight CNN architecture',
      result: evaluations?.mobilenet_v3_large,
      accent: '#A78BFA',
    },
    {
      name: 'Three-Model Ensemble',
      description:
        'EfficientNetB0 + MobileNetV2 + MobileNetV3-Large soft voting',
      result: evaluations?.ensemble,
      accent: '#34D399',
    },
  ];

  const artifactChecklist = [
    {
      file: 'artifacts/dataset_audit.json',
      purpose: 'HAM10000 integrity audit and lesion-wise split statistics',
      present: Boolean(status?.datasetAuditPresent),
    },
    {
      file: 'artifacts/model_best.pt',
      purpose: 'Trained model weights',
      present: Boolean(status?.checkpointPresent),
    },
    {
      file: 'artifacts/training_history.json',
      purpose: 'Per-epoch training and validation statistics',
      present: Boolean(status?.trainingHistoryPresent),
    },
    {
      file: 'artifacts/calibration.json',
      purpose: 'Validation-fitted calibration parameters',
      present: Boolean(status?.calibrationPresent),
    },
    {
      file: 'artifacts/ensemble3_clean/ensemble3_clean_evaluation_metrics.json',
      purpose: 'Three-model clean test-set evaluation',
      present: Boolean(evaluations?.ensemble || response.metrics),
    },
  ];

  const reliabilityAfter = Array.isArray(calibration.reliability_after)
    ? calibration.reliability_after
    : [];
  const reliabilityBefore = Array.isArray(calibration.reliability_before)
    ? calibration.reliability_before
    : [];

  const reliabilityChartData = reliabilityAfter.map(
    (afterBin: AnyRecord, idx: number) => {
      const beforeBin = reliabilityBefore[idx];
      const midpoint =
        (Number(afterBin.bin_lower ?? 0) +
          Number(afterBin.bin_upper ?? 0)) /
        2;
      return {
        bin: `${Math.round(Number(afterBin.bin_lower ?? 0) * 100)}–${Math.round(Number(afterBin.bin_upper ?? 0) * 100)}%`,
        perfect: Number((midpoint * 100).toFixed(1)),
        rawAccuracy: beforeBin
          ? Number((Number(beforeBin.observed_accuracy) * 100).toFixed(2))
          : 0,
        calibratedAccuracy: Number(
          (Number(afterBin.observed_accuracy) * 100).toFixed(2),
        ),
        count: afterBin.count ?? 0,
      };
    },
  );

  const classOrder: string[] = Array.isArray(audit?.class_order)
    ? audit.class_order
    : [];
  const classDistribution = audit?.class_distribution?.[splitView] ?? {};
  const datasetChartData = classOrder.map((code) => ({
    code,
    count: classDistribution[code] ?? 0,
  }));

  const hasDetailedMetrics = Boolean(
    metrics.overall &&
      Array.isArray(metrics.per_class) &&
      Array.isArray(metrics.confusion_matrix),
  );

  const renderModelCard = (
    name: string,
    description: string,
    result: AnyRecord | null | undefined,
    accent: string,
    idx: number,
  ) => {
    const isEnsemble = name === 'Three-Model Ensemble';

    if (!result) {
      return (
        <article
          key={name}
          className="ev-rise rounded-2xl border border-white/10 bg-[#061820]/80 p-5"
          style={{ animationDelay: `${idx * 70}ms` }}
        >
          <h3 className="font-bold text-white">{name}</h3>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
          <p className="mt-5 text-xs text-amber-300">
            Evaluation artifact unavailable.
          </p>
        </article>
      );
    }

    const resultOverall = result.overall ?? {};
    const accVal = toPercentNumber(resultOverall.accuracy);

    return (
      <article
        key={name}
        className={`ev-rise group relative overflow-hidden rounded-2xl border p-5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 ${
          isEnsemble
            ? 'bg-gradient-to-b from-[#0A2C34]/95 to-[#061A22]/95 shadow-[0_24px_60px_-24px_rgba(42,245,208,0.35)]'
            : 'border-white/10 bg-[#061820]/85 hover:border-white/25'
        }`}
        style={{
          animationDelay: `${idx * 80}ms`,
          borderColor: isEnsemble ? `${accent}88` : undefined,
        }}
      >
        {/* Top Accent Strip */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{
            background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
          }}
        />

        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: accent,
                  boxShadow: `0 0 12px ${accent}`,
                }}
              />
              <h3 className="text-[15px] font-extrabold text-white">{name}</h3>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
              {description}
            </p>
          </div>

          {isEnsemble && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/40 bg-emerald-400/15 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-emerald-200">
              <Award size={10} />
              Selected
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Test Acc
            </p>
            <p className="mt-1 font-mono text-lg font-black text-white tabular-nums">
              {formatPercent(resultOverall.accuracy)}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Macro F1
            </p>
            <p className="mt-1 font-mono text-lg font-black text-white tabular-nums">
              {formatPercent(resultOverall.macro_f1)}
            </p>
          </div>
        </div>

        {/* Animated Accuracy Progress Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="ev-bar-grow h-full rounded-full"
              style={{
                width: `${Math.max(0, Math.min(100, accVal))}%`,
                backgroundColor: accent,
                boxShadow: `0 0 12px ${accent}`,
                animationDelay: `${200 + idx * 90}ms`,
              }}
            />
          </div>
        </div>

        <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-3 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Macro ROC-AUC</span>
            <span className="font-mono font-bold text-slate-100 tabular-nums">
              {formatPercent(
                resultOverall.macro_roc_auc ??
                  resultOverall.macro_auc ??
                  resultOverall.auc,
              )}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Test samples</span>
            <span className="font-mono text-slate-300 tabular-nums">
              {Number(result.test_samples ?? 0).toLocaleString()}
            </span>
          </div>
          <p className="pt-1 font-mono text-[10px] text-slate-500">
            Evaluated: {safeDate(result.evaluated_at)}
          </p>
        </div>
      </article>
    );
  };

  return (
    <main className="ev-page relative min-h-screen w-full overflow-x-clip bg-[#030B0F] text-white">
      <style>{`
        .ev-page {
          background-image:
            radial-gradient(circle at 12% 8%, rgba(42, 245, 208, 0.08), transparent 34%),
            radial-gradient(circle at 86% 18%, rgba(56, 189, 248, 0.07), transparent 36%),
            radial-gradient(circle at 50% 85%, rgba(167, 139, 250, 0.06), transparent 44%);
        }

        .ev-serif {
          font-family: "Instrument Serif", "Playfair Display", Georgia, serif;
          font-style: italic;
          font-weight: 400;
        }

        .ev-grid-bg {
          background-image:
            linear-gradient(to right, rgba(255,255,255,0.028) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.028) 1px, transparent 1px);
          background-size: 62px 62px;
        }

        @keyframes ev-rise {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .ev-rise {
          animation: ev-rise 0.65s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @keyframes ev-bar-grow {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        .ev-bar-grow {
          transform-origin: left;
          animation: ev-bar-grow 1.05s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @keyframes ev-pulse-dot {
          0%, 100% { opacity: 0.45; transform: scale(0.92); }
          50% { opacity: 1; transform: scale(1.18); }
        }
        .ev-pulse-dot {
          animation: ev-pulse-dot 2.4s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .ev-page *,
          .ev-page *::before,
          .ev-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* Subtle architectural background grid */}
      <div
        className="ev-grid-bg pointer-events-none fixed inset-0 z-0 opacity-55 [mask-image:radial-gradient(ellipse_at_center,black_18%,transparent_80%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1260px] space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        {/* ===============================================================
            1. EXECUTIVE HEADER
        =============================================================== */}
        <header className="ev-rise flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="space-y-3">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-teal-300/25 bg-teal-400/10 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-teal-200 backdrop-blur-md">
              <span className="ev-pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Empirical Verification</span>
              <span className="text-teal-300/50">·</span>
              <span>Untouched Test Set</span>
              <span className="text-teal-300/50">·</span>
              <span>Three-Model Ensemble</span>
            </div>

            <h1 className="text-[32px] font-black leading-[1.06] tracking-[-0.04em] text-white sm:text-[44px]">
              Model Evaluation{' '}
              <span className="ev-serif bg-gradient-to-r from-[#2AF5D0] via-[#7DD3FC] to-[#C4B5FD] bg-clip-text pr-1 text-[1.1em] text-transparent">
                Dashboard.
              </span>
            </h1>

            <p className="max-w-3xl text-sm leading-relaxed text-slate-300/85">
              Evaluation of EfficientNetB0, MobileNetV2, and MobileNetV3-Large
              using the HAM10000 lesion-wise test split.
            </p>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 self-start rounded-full border border-white/15 bg-white/[0.06] px-5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:border-teal-300/50 hover:bg-teal-300/15 lg:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5 text-teal-300" />
            Refresh Artifacts
          </button>
        </header>

        {/* ===============================================================
            2. CLEAN THREE-MODEL ENSEMBLE KPI BOARD
        =============================================================== */}
        <section id="overview" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-white">
                Clean Three-Model Ensemble Results
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Equal-weight soft voting · No test-time augmentation ·
                Independent lesion-wise test set
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 size={12} />
              Deployed Configuration
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Test Accuracy"
              numericValue={toPercentNumber(accRaw, 85.28)}
              displayText={ensembleAccuracy}
              sublabel="Three-model ensemble"
              accent="#2AF5D0"
              icon={Target}
              delay={0}
            />
            <KpiCard
              label="Macro F1 Score"
              numericValue={toPercentNumber(f1Raw, 73.95)}
              displayText={ensembleF1}
              sublabel="Balanced class performance"
              accent="#38BDF8"
              icon={Activity}
              delay={80}
            />
            <KpiCard
              label="Macro ROC-AUC"
              numericValue={toPercentNumber(aucRaw, 97.31)}
              displayText={ensembleAuc}
              sublabel="Multiclass discrimination"
              accent="#A78BFA"
              icon={TrendingUp}
              delay={160}
            />
            <KpiCard
              label="Test Samples"
              numericValue={testSamples}
              displayText={testSamples.toLocaleString()}
              sublabel="Lesion-wise held-out test set"
              accent="#34D399"
              icon={Database}
              isInteger
              delay={240}
            />
          </div>

          {/* Deployed Policy & TTA Separation Strip */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#061820]/75 p-4 text-xs leading-relaxed text-slate-300/90 backdrop-blur-xl lg:col-span-6">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
              <p>
                The selected application model uses the clean three-model
                soft-voting configuration. The reported{' '}
                <strong className="text-white">85.28%</strong> accuracy is the
                recorded no-TTA test result. TTA results are not used as the
                deployed model&apos;s headline accuracy.
              </p>
            </div>

            <div className="rounded-2xl border border-indigo-400/25 bg-indigo-500/[0.08] p-4 backdrop-blur-xl lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                  Separate Experiment: Test-Time Augmentation
                </h3>
                <span className="rounded-full border border-indigo-300/30 bg-indigo-400/15 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-indigo-200">
                  Research Only
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-indigo-100">
                <span>
                  Acc: <strong>85.58%</strong>
                </span>
                <span>
                  Macro F1: <strong>75.66%</strong>
                </span>
                <span>
                  ROC-AUC: <strong>97.45%</strong>
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-indigo-200/75">
                Separate experimental run — not the clean no-TTA inference
                configuration selected for the application.
              </p>
            </div>
          </div>
        </section>

        {/* ===============================================================
            3. MODEL PERFORMANCE COMPARISON
        =============================================================== */}
        <section id="comparison" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-white">
                <Layers className="h-4 w-4 text-teal-300" />
                Model Performance Comparison
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Individual model results and the selected ensemble evaluation.
              </p>
            </div>
          </div>

          {evaluations ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {modelCards.map((model, idx) =>
                renderModelCard(
                  model.name,
                  model.description,
                  model.result,
                  model.accent,
                  idx,
                ),
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-300/25 bg-amber-400/[0.08] p-4 text-sm text-amber-200">
              Model comparison artifacts were not returned by the API.
            </div>
          )}
        </section>

        {/* ===============================================================
            4. DETAILED EVALUATION OR ARTIFACT CHECKLIST
        =============================================================== */}
        {!data.available || !hasDetailedMetrics ? (
          <section className="space-y-6 rounded-3xl border border-white/10 bg-[#061820]/80 p-6 backdrop-blur-xl sm:p-8">
            <div className="flex items-start gap-3">
              <FileWarning className="mt-0.5 h-6 w-6 shrink-0 text-teal-300" />
              <div>
                <h2 className="text-xl font-bold text-white">
                  Detailed evaluation artifacts unavailable
                </h2>
                <p className="mt-1.5 text-sm text-slate-400">
                  The accuracy board is displaying the recorded ensemble
                  experiment summary. Per-class metrics, confusion matrix, and
                  reliability charts require the corresponding detailed
                  evaluation artifact.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="min-w-full divide-y divide-white/[0.07] text-left text-xs">
                <thead className="bg-white/[0.04] font-semibold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Artifact Path</th>
                    <th className="px-4 py-3">Scientific Role</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {artifactChecklist.map((item) => (
                    <tr key={item.file} className="hover:bg-white/[0.025]">
                      <td className="px-4 py-3 font-mono text-teal-200">
                        {item.file}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {item.purpose}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold">
                        {item.present ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Available
                          </span>
                        ) : (
                          <span className="text-slate-500">Not available</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex min-h-[42px] items-center rounded-full bg-gradient-to-r from-[#2AF5D0] to-[#0EA5E9] px-5 py-2 text-xs font-extrabold text-[#03161C] shadow-lg transition hover:brightness-110"
            >
              Open Admin Artifact Manager
            </button>
          </section>
        ) : (
          <div className="space-y-10">
            {/* DETAILED METRICS STRIP */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                  <Cpu className="h-4 w-4 text-sky-300" />
                  Detailed Evaluation:{' '}
                  <span className="text-teal-200">
                    {metrics.model_version ??
                      metrics.model_name ??
                      'Three-Model Ensemble'}
                  </span>
                </h2>
                <p className="font-mono text-xs text-slate-400">
                  {metrics.test_samples ?? testSamples} test images ·{' '}
                  {safeDate(metrics.evaluated_at)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  {
                    label: 'Test Accuracy',
                    value: formatPercent(overall.accuracy),
                  },
                  { label: 'Macro F1', value: formatPercent(overall.macro_f1) },
                  {
                    label: 'Macro ROC-AUC',
                    value: formatPercent(
                      overall.macro_roc_auc ??
                        overall.macro_auc ??
                        overall.auc,
                    ),
                  },
                  {
                    label: 'ECE After',
                    value: formatNumber(calibration.ece_after),
                  },
                  {
                    label: 'Model Size',
                    value:
                      metrics.efficiency?.model_size_mb != null
                        ? `${formatNumber(metrics.efficiency.model_size_mb, 1)} MB`
                        : 'N/A',
                  },
                  {
                    label: 'Mean Latency',
                    value:
                      metrics.efficiency?.mean_inference_ms != null
                        ? `${formatNumber(metrics.efficiency.mean_inference_ms, 1)} ms`
                        : 'N/A',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/10 bg-[#061820]/80 p-4 backdrop-blur-xl transition hover:border-teal-300/35"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {item.label}
                    </p>
                    <p className="mt-1.5 font-mono text-lg font-black text-white tabular-nums">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* CALIBRATION SUMMARY & RELIABILITY DIAGRAM */}
            <section
              id="calibration"
              className="grid grid-cols-1 gap-6 lg:grid-cols-12"
            >
              <div className="space-y-4 rounded-3xl border border-white/10 bg-[#061820]/85 p-6 backdrop-blur-xl lg:col-span-4">
                <h2 className="text-base font-extrabold text-white">
                  Calibration Summary
                </h2>
                <p className="text-xs leading-relaxed text-slate-400">
                  Method:{' '}
                  {calibration.method ??
                    metrics.ensemble_method ??
                    'Per-model calibration followed by equal-weight soft voting'}
                  . Temperature scaling is fitted using validation data.
                </p>

                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between border-b border-white/[0.08] pb-2.5">
                    <dt className="text-slate-400">Temperature</dt>
                    <dd className="font-mono font-bold text-teal-200">
                      {calibration.temperature != null
                        ? formatNumber(calibration.temperature)
                        : 'Per-model'}
                    </dd>
                  </div>
                  <div className="flex justify-between border-b border-white/[0.08] pb-2.5">
                    <dt className="text-slate-400">ECE Before</dt>
                    <dd className="font-mono text-slate-200">
                      {formatNumber(calibration.ece_before)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-b border-white/[0.08] pb-2.5">
                    <dt className="text-slate-400">ECE After</dt>
                    <dd className="font-mono font-bold text-emerald-300">
                      {formatNumber(calibration.ece_after)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">ECE Reduction</dt>
                    <dd className="font-mono font-bold text-sky-300">
                      {formatNumber(calibration.ece_reduction)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-3 rounded-3xl border border-white/10 bg-[#061820]/85 p-6 backdrop-blur-xl lg:col-span-8">
                <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
                  <BarChart3 className="h-4 w-4 text-teal-300" />
                  Reliability Diagram
                </h3>

                {reliabilityChartData.length > 0 ? (
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={reliabilityChartData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(255,255,255,0.06)"
                        />
                        <XAxis
                          dataKey="bin"
                          tick={{ fontSize: 11, fill: '#94A3B8' }}
                          axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tickFormatter={(value) => `${value}%`}
                          tick={{ fontSize: 11, fill: '#94A3B8' }}
                          axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                        />
                        <Tooltip content={<DarkTooltip suffix="%" />} />
                        <Legend wrapperStyle={{ fontSize: 11, color: '#CBD5E1' }} />
                        <Bar
                          dataKey="rawAccuracy"
                          name="Before Calibration"
                          fill="#475569"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="calibratedAccuracy"
                          name="After Calibration"
                          fill="#2AF5D0"
                          radius={[4, 4, 0, 0]}
                        />
                        <Line
                          type="monotone"
                          dataKey="perfect"
                          name="Perfect Calibration"
                          stroke="#A78BFA"
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          dot={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="py-12 text-center text-sm text-slate-400">
                    Reliability-bin data is not included in this evaluation
                    artifact.
                  </p>
                )}
              </div>
            </section>

            {/* PER-CLASS METRICS & INTERACTIVE CONFUSION MATRIX */}
            <section
              id="matrix"
              className="grid grid-cols-1 gap-6 lg:grid-cols-12"
            >
              <div className="space-y-4 rounded-3xl border border-white/10 bg-[#061820]/85 p-6 backdrop-blur-xl lg:col-span-6">
                <h2 className="text-base font-extrabold text-white">
                  Per-Class Classification Metrics
                </h2>

                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-white/[0.07] text-xs">
                    <thead className="bg-white/[0.04] uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-3 py-2.5 text-left">Class</th>
                        <th className="px-3 py-2.5 text-right">Precision</th>
                        <th className="px-3 py-2.5 text-right">Recall</th>
                        <th className="px-3 py-2.5 text-right">F1</th>
                        <th className="px-3 py-2.5 text-right">ROC-AUC</th>
                        <th className="px-3 py-2.5 text-right">Support</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-white/[0.06]">
                      {metrics.per_class.map((row: AnyRecord) => {
                        const f1Pct = toPercentNumber(row.f1_score);
                        return (
                          <tr
                            key={row.code}
                            className="transition hover:bg-teal-300/[0.05]"
                          >
                            <td className="px-3 py-2.5 font-mono font-bold uppercase text-teal-200">
                              {row.code}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                              {formatPercent(row.precision)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                              {formatPercent(row.recall)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono">
                              <span className="font-bold text-white">
                                {formatPercent(row.f1_score)}
                              </span>
                              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
                                <div
                                  className="ev-bar-grow h-full rounded-full bg-gradient-to-r from-[#2AF5D0] to-[#38BDF8]"
                                  style={{ width: `${Math.min(100, f1Pct)}%` }}
                                />
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                              {row.roc_auc != null
                                ? formatPercent(row.roc_auc)
                                : '—'}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-400">
                              {row.support}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-4 rounded-3xl border border-white/10 bg-[#061820]/85 p-6 backdrop-blur-xl lg:col-span-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-white">
                      Confusion Matrix
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Rows: True · Columns: Predicted ·{' '}
                      {(metrics.class_order ?? []).join(', ')}
                    </p>
                  </div>
                  <div className="min-h-[26px] rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-1 font-mono text-[10px] font-bold text-teal-200">
                    {hoveredCell
                      ? `${hoveredCell.trueClass} → ${hoveredCell.predClass}: ${hoveredCell.count}`
                      : 'Hover any cell'}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-center font-mono text-xs">
                    <thead>
                      <tr className="text-[10px] uppercase text-slate-400">
                        <th className="p-1.5 text-left">T \ P</th>
                        {(metrics.class_order ?? []).map((code: string) => (
                          <th key={code} className="p-1.5">
                            {code}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {metrics.confusion_matrix.map(
                        (row: number[], rIdx: number) => {
                          const rowMax = Math.max(...row, 1);
                          const trueCode = String(
                            metrics.class_order?.[rIdx] ?? rIdx,
                          );

                          return (
                            <tr key={trueCode}>
                              <th className="p-1.5 text-left text-[10px] uppercase text-slate-400">
                                {trueCode}
                              </th>
                              {row.map((cell, cIdx) => {
                                const predCode = String(
                                  metrics.class_order?.[cIdx] ?? cIdx,
                                );
                                const intensity = cell / rowMax;
                                const isDiagonal = rIdx === cIdx;
                                const background = isDiagonal
                                  ? `rgba(42, 245, 208, ${0.14 + intensity * 0.62})`
                                  : cell > 0
                                    ? `rgba(244, 63, 94, ${0.08 + intensity * 0.35})`
                                    : 'rgba(255,255,255,0.025)';

                                return (
                                  <td
                                    key={`${rIdx}-${cIdx}`}
                                    onMouseEnter={() =>
                                      setHoveredCell({
                                        trueClass: trueCode,
                                        predClass: predCode,
                                        count: cell,
                                      })
                                    }
                                    onMouseLeave={() => setHoveredCell(null)}
                                    style={{
                                      backgroundColor: background,
                                      color:
                                        isDiagonal && intensity > 0.52
                                          ? '#03161C'
                                          : cell > 0
                                            ? '#F8FAFC'
                                            : '#475569',
                                    }}
                                    className="cursor-crosshair rounded-[4px] border border-[#030B0F] p-2 font-bold transition-transform duration-150 hover:scale-110 hover:ring-1 hover:ring-white/70"
                                  >
                                    {cell}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        },
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* ACTUAL MODEL GRAD-CAM EXAMPLES */}
            {metrics.qualitative_examples &&
              (metrics.qualitative_examples.correct?.length > 0 ||
                metrics.qualitative_examples.incorrect?.length > 0) && (
                <section className="space-y-5">
                  <h2 className="text-lg font-extrabold text-white">
                    Actual Model Grad-CAM Evaluation Examples
                  </h2>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {(['correct', 'incorrect'] as const).map((group) => (
                      <div
                        key={group}
                        className="space-y-4 rounded-3xl border border-white/10 bg-[#061820]/85 p-5 backdrop-blur-xl"
                      >
                        <h3
                          className={`text-sm font-bold ${
                            group === 'correct'
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                          }`}
                        >
                          {group === 'correct'
                            ? 'Correct Predictions'
                            : 'Misclassifications'}
                        </h3>

                        {metrics.qualitative_examples[group]?.map(
                          (example: AnyRecord) => (
                            <div
                              key={example.image_id}
                              className="space-y-2 border-t border-white/[0.08] pt-3"
                            >
                              <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-400">
                                <span className="font-mono text-slate-200">
                                  {example.image_id}
                                </span>
                                <span>
                                  True: {example.true_class} · Pred:{' '}
                                  {example.predicted_class} · Conf:{' '}
                                  {formatPercent(example.calibrated_confidence)}
                                </span>
                              </div>

                              <div className="grid grid-cols-3 gap-2">
                                <img
                                  src={example.original_data_url}
                                  alt="Original lesion"
                                  className="aspect-square w-full rounded-xl border border-white/10 object-cover transition hover:scale-[1.03]"
                                />
                                <img
                                  src={example.heatmap_data_url}
                                  alt="Actual Grad-CAM heatmap"
                                  className="aspect-square w-full rounded-xl border border-white/10 object-cover transition hover:scale-[1.03]"
                                />
                                <img
                                  src={example.overlay_data_url}
                                  alt="Actual Grad-CAM overlay"
                                  className="aspect-square w-full rounded-xl border border-white/10 object-cover transition hover:scale-[1.03]"
                                />
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
          </div>
        )}

        {/* ===============================================================
            5. AUDITED DATASET DISTRIBUTION
        =============================================================== */}
        {audit && classOrder.length > 0 && (
          <section
            id="dataset"
            className="space-y-4 rounded-3xl border border-white/10 bg-[#061820]/85 p-6 backdrop-blur-xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-white">
                  Audited Dataset Distribution (
                  {Number(audit.valid_images ?? 0).toLocaleString()} Valid
                  Images)
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {audit.split_strategy} · Seed {audit.random_seed} · Unique
                  lesions: {audit.unique_lesions} · Leakage verified zero:{' '}
                  <strong className="text-emerald-300">
                    {audit.lesion_leakage_verified_zero ? 'Yes' : 'No'}
                  </strong>
                </p>
              </div>

              <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1 text-xs">
                {(['overall', 'train', 'val', 'test'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSplitView(key)}
                    className={`rounded-full px-3.5 py-1 font-semibold capitalize transition ${
                      splitView === key
                        ? 'bg-teal-300 text-[#03161C] shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={datasetChartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                  />
                  <XAxis
                    dataKey="code"
                    tick={{ fontSize: 11, fill: '#94A3B8' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <Tooltip content={<DarkTooltip />} />
                  <Bar
                    dataKey="count"
                    name="Images"
                    fill="#2AF5D0"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* ===============================================================
            6. TRAINING & VALIDATION LEARNING CURVES
        =============================================================== */}
        {history &&
          Array.isArray(history.epochs) &&
          history.epochs.length > 0 && (
            <section
              id="training"
              className="space-y-4 rounded-3xl border border-white/10 bg-[#061820]/85 p-6 backdrop-blur-xl"
            >
              <div>
                <h2 className="text-base font-extrabold text-white">
                  Training & Validation Learning Curves
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {history.model_version} · {history.backbone_name} ·{' '}
                  {history.epochs_completed} epochs · Best validation Macro-F1:{' '}
                  <strong className="text-teal-200">
                    {formatPercent(history.best_val_macro_f1)}
                  </strong>
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={history.epochs}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255,255,255,0.06)"
                      />
                      <XAxis
                        dataKey="epoch"
                        tick={{ fontSize: 11, fill: '#94A3B8' }}
                      />
                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <Tooltip content={<DarkTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line
                        type="monotone"
                        dataKey="train_loss"
                        name="Train Loss"
                        stroke="#94A3B8"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="val_loss"
                        name="Validation Loss"
                        stroke="#2AF5D0"
                        strokeWidth={2.2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={history.epochs}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255,255,255,0.06)"
                      />
                      <XAxis
                        dataKey="epoch"
                        tick={{ fontSize: 11, fill: '#94A3B8' }}
                      />
                      <YAxis
                        domain={[0, 1]}
                        tick={{ fontSize: 11, fill: '#94A3B8' }}
                      />
                      <Tooltip content={<DarkTooltip />} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Line
                        type="monotone"
                        dataKey="train_accuracy"
                        name="Train Accuracy"
                        stroke="#94A3B8"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="val_accuracy"
                        name="Validation Accuracy"
                        stroke="#2AF5D0"
                        strokeWidth={2.2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="val_macro_f1"
                        name="Validation Macro-F1"
                        stroke="#A78BFA"
                        strokeDasharray="4 4"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>
          )}

        {/* ===============================================================
            7. DERMASCOPIC REFERENCE IMAGE (Preserved)
        =============================================================== */}
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#061820]/80 p-3 backdrop-blur-xl sm:p-4">
          <img
            src="/Dermascopic.png"
            alt="Dermascopic"
            className="w-full rounded-2xl object-cover"
            style={{ height: 'auto' }}
            onError={(e) => console.log('IMAGE ERROR:', e.currentTarget.src)}
            onLoad={() => console.log('IMAGE LOADED')}
          />
        </section>

        {/* ===============================================================
            8. RESEARCH DISCLAIMER
        =============================================================== */}
        <section className="flex items-start gap-3 rounded-2xl border border-amber-300/25 bg-amber-400/[0.08] p-4 text-xs leading-relaxed text-amber-100/90">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            Research prototype only. These experimental results are not evidence
            of clinical readiness. The illustrative gallery is for interface
            demonstration and does not represent actual model predictions. This
            system must not be used to diagnose skin cancer or replace
            assessment by a qualified healthcare professional.
          </p>
        </section>
      </div>
    </main>
  );
}