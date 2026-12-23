import { type MouseEvent as ReactMouseEvent, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  ChevronDown,
  Cpu,
  Eye,
  FileCheck2,
  Fingerprint,
  Layers,
  Pause,
  Play,
  ScanLine,
  ShieldAlert,
  Sparkles,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import type { RouteId } from '../types/api';

interface HowItWorksPageProps {
  onNavigate: (route: RouteId) => void;
}

interface PipelineStage {
  id: number;
  title: string;
  subtitle: string;
  overview: string;
  technicalDetails: string[];
  implementationModule: string;
  caveat: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 1,
    title: '01. Dermoscopic Image Input',
    subtitle: 'Polarized and non-polarized dermoscopy acquisition',
    overview:
      'Users supply a single skin lesion dermoscopic photograph in JPEG, PNG, or WEBP format through the web workspace or preserved Streamlit prototype.',
    technicalDetails: [
      'Designed specifically for dermoscopic magnification matching the HAM10000 imaging domain.',
      'Uploaded bytes are read into volatile memory only and never persisted to server storage.',
      'Duplicate rapid submissions are detected via SHA-256 content hashing within a configurable window.',
    ],
    implementationModule: 'src/pages/AnalyzePage.tsx · server.ts (multer memoryStorage)',
    caveat:
      'Ordinary smartphone photos differ in lighting, scale, and specular glare and should not be treated as equivalent to dermoscopy.',
  },
  {
    id: 2,
    title: '02. Image Validation',
    subtitle: 'Binary signature verification and resolution safety bounds',
    overview:
      'Before any tensor preprocessing occurs, the backend validates binary magic bytes, payload size, and decoded pixel dimensions.',
    technicalDetails: [
      'Inspects raw JPEG (FF D8 FF), PNG (89 50 4E 47), and WEBP (RIFF/WEBP) signatures rather than trusting filenames.',
      'Enforces configurable upload size ceiling (default 10 MB) and resolution bounds (64×64 to 6000×6000 px).',
      'Safely handles EXIF orientation and rejects truncated or corrupted headers with structured HTTP 400 errors.',
    ],
    implementationModule: 'server/imageValidator.ts · ml/preprocessing.py',
    caveat:
      'Format validation confirms structural image integrity; it cannot automatically guarantee clinical dermoscopic quality or absence of hair/ruler artifacts.',
  },
  {
    id: 3,
    title: '03. Deterministic Preprocessing',
    subtitle: 'Identical inference normalization across training, FastAPI, and Streamlit',
    overview:
      'Validated RGB images are resized to 224×224 pixels and standardized using ImageNet channel statistics.',
    technicalDetails: [
      'Shared single-source preprocessing function imported identically by training, evaluation, FastAPI, and Streamlit.',
      'Training-only augmentations (random flips, ±20° rotation, subtle color jitter) are strictly excluded from validation, testing, and live inference.',
      'RGB channel normalization: mean = (0.485, 0.456, 0.406), std = (0.229, 0.224, 0.225).',
    ],
    implementationModule: 'ml/preprocessing.py',
    caveat:
      'Centering and color standardization preserve relative lesion structure, but extreme cropping or heavy vignette borders may still influence feature maps.',
  },
  {
    id: 4,
    title: '04. Optional Lesion Segmentation',
    subtitle: 'Reserved U-Net component contingent on annotated masks',
    overview:
      'Lesion boundary segmentation via U-Net is documented as an optional modular stage that activates only when compatible pixel-level lesion masks exist.',
    technicalDetails: [
      'Evaluated with Dice similarity coefficient and Intersection over Union (IoU) when ground-truth masks are available.',
      'In the standard HAM10000 classification distribution without bundled masks, this stage remains explicitly disabled.',
      'The system never synthesizes fake lesion contours and never labels Grad-CAM maps as segmentation masks.',
    ],
    implementationModule: 'Documented optional extension (segmentation_enabled = false)',
    caveat:
      'Omission of pixel-level segmentation is reported transparently across API responses and evaluation artifacts.',
  },
  {
    id: 5,
    title: '05. Lightweight CNN Classification',
    subtitle: 'Transfer learning on canonical HAM10000 7-class taxonomy',
    overview:
      'A compact pretrained convolutional neural network (EfficientNetB0 or MobileNetV2) extracts spatial dermatological features and produces seven raw class logits.',
    technicalDetails: [
      'Canonical class index order strictly fixed across every module: [nv, mel, bkl, bcc, akiec, vasc, df].',
      'Addresses severe HAM10000 class imbalance (~67% nv) using inverse-frequency class-weighted cross-entropy or focal loss chosen via validation macro-F1.',
      'Trained on lesion-wise StratifiedGroupKFold splits so multiple images of the same lesion never leak across train/val/test.',
    ],
    implementationModule: 'ml/model.py · ml/train.py · ml/dataset_audit.py',
    caveat:
      'Compact transfer-learning models balance student-laptop efficiency and reproducibility, but remain constrained by HAM10000 skin-tone and demographic representation.',
  },
  {
    id: 6,
    title: '06. Post-Hoc Confidence Calibration',
    subtitle: 'Validation-only Temperature Scaling to curb overconfidence',
    overview:
      'Modern neural networks frequently output overconfident softmax probabilities. Post-hoc Temperature Scaling divides raw logits by a learned scalar T > 0 before softmax.',
    technicalDetails: [
      'Calibrated probability vector: p_cal = softmax(z / T), preserving top-1 class accuracy while aligning confidence with empirical accuracy.',
      'Scalar temperature T is optimized via L-BFGS minimizing Negative Log-Likelihood (NLL) exclusively on the validation split, then frozen in artifacts/calibration.json.',
      'Both raw confidence and calibrated confidence are presented side by side alongside the calibration method and model version.',
    ],
    implementationModule: 'ml/calibrate.py · artifacts/calibration.json',
    caveat:
      'Calibrated confidence is a statistical aggregate measured on a held-out dataset and is not an established individual clinical probability.',
  },
  {
    id: 7,
    title: '07. Genuine Grad-CAM Explainability',
    subtitle: 'Gradient-weighted Class Activation Mapping on the final conv block',
    overview:
      'Grad-CAM computes gradients of the predicted class score with respect to activations in the trained CNN’s final convolutional block, visualizing regions that drove the prediction.',
    technicalDetails: [
      'Channel weights alpha_k = global average pooling of d(y_c) / d(A_k); heatmap = ReLU(sum_k alpha_k * A_k).',
      'Upsampled bilinearly to match input dimensions, mapped to a JET colormap, and blended with user-adjustable overlay opacity (10%–90%).',
      'Generated strictly from real model hooks; never approximated or fabricated when weights are absent.',
    ],
    implementationModule: 'ml/gradcam.py · ml/inference.py',
    caveat:
      'Grad-CAM highlights regions influencing model logits—including potential artifacts such as rulers or gel bubbles—and does not prove medical correctness.',
  },
  {
    id: 8,
    title: '08. Scientific Model Evaluation',
    subtitle: 'Untouched test-set benchmarking and reliability auditing',
    overview:
      'Final performance is measured once on the untouched test split covering discrimination, calibration quality, computational efficiency, and qualitative error inspection.',
    technicalDetails: [
      'Classification: Accuracy, per-class Precision/Recall/F1, 7×7 Confusion Matrix, and One-vs-Rest ROC-AUC.',
      'Calibration: 10-bin Reliability Diagram and Expected Calibration Error (ECE) comparing raw vs temperature-scaled outputs.',
      'Efficiency & Error Analysis: Model checkpoint size (MB), measured inference latency (ms), and representative correct/incorrect Grad-CAM samples.',
    ],
    implementationModule: 'ml/evaluate.py · src/pages/EvaluationPage.tsx',
    caveat:
      'The test split is never used for hyperparameter tuning or temperature fitting; dashboard metrics remain unavailable until real evaluation artifacts are generated.',
  },
];

const STAGE_META = [
  { icon: Upload, accent: '#2AF5D0', badge: 'Input' },
  { icon: FileCheck2, accent: '#22D3EE', badge: 'Security' },
  { icon: SlidersHorizontal, accent: '#38BDF8', badge: 'Normalize' },
  { icon: Layers, accent: '#818CF8', badge: 'Optional' },
  { icon: BrainCircuit, accent: '#A78BFA', badge: 'Inference' },
  { icon: Activity, accent: '#C084FC', badge: 'Calibration' },
  { icon: Eye, accent: '#FB923C', badge: 'Grad-CAM' },
  { icon: BarChart3, accent: '#34D399', badge: 'Benchmark' },
];

const HAM_CLASSES = ['nv', 'mel', 'bkl', 'bcc', 'akiec', 'vasc', 'df'];

/* Lightweight 2D animated illustration per stage (no 3D) */
function StageVisual({
  stageId,
  accent,
  tempValue,
  onTempChange,
}: {
  stageId: number;
  accent: string;
  tempValue: number;
  onTempChange: (v: number) => void;
}) {
  if (stageId === 1) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
        <div className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-teal-300/35 bg-teal-300/10">
          <ScanLine size={20} className="text-teal-300" />
          <span className="hw-pulse-ring pointer-events-none absolute inset-0 rounded-xl border border-teal-300/40" />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          {['JPEG', 'PNG', 'WEBP'].map((fmt, i) => (
            <span
              key={fmt}
              className="hw-chip-float rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-1 font-mono text-teal-200"
              style={{ animationDelay: `${i * 0.25}s` }}
            >
              {fmt}
            </span>
          ))}
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-slate-300">
            Memory only · SHA-256 dedupe
          </span>
        </div>
      </div>
    );
  }

  if (stageId === 2) {
    return (
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 font-mono text-[11px]">
        {[
          { label: 'JPG', sig: 'FF D8 FF' },
          { label: 'PNG', sig: '89 50 4E 47' },
          { label: 'WEBP', sig: 'RIFF/WEBP' },
        ].map((item, i) => (
          <div
            key={item.label}
            className="flex items-center gap-2 rounded-xl border border-cyan-300/25 bg-cyan-400/[0.08] px-3 py-1.5"
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-cyan-300 hw-blink"
              style={{ animationDelay: `${i * 0.35}s` }}
            />
            <span className="text-slate-400">{item.label}</span>
            <span className="font-bold text-cyan-200">{item.sig}</span>
          </div>
        ))}
        <span className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-slate-300">
          64×64 — 6000×6000 px
        </span>
      </div>
    );
  }

  if (stageId === 3) {
    const channels = [
      { name: 'R', mean: '0.485', std: '0.229', pct: 68, color: '#FB7185' },
      { name: 'G', mean: '0.456', std: '0.224', pct: 62, color: '#34D399' },
      { name: 'B', mean: '0.406', std: '0.225', pct: 55, color: '#38BDF8' },
    ];
    return (
      <div className="grid gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:grid-cols-4 sm:items-center">
        <div className="flex items-center gap-2">
          <div className="grid h-11 w-11 grid-cols-3 gap-0.5 rounded-lg border border-sky-300/35 bg-sky-400/10 p-1">
            {Array.from({ length: 9 }).map((_, idx) => (
              <span
                key={idx}
                className="hw-tile-pulse rounded-[2px] bg-sky-300/60"
                style={{ animationDelay: `${idx * 0.12}s` }}
              />
            ))}
          </div>
          <div className="font-mono text-[10px] leading-tight text-sky-200">
            <p className="font-bold">224×224</p>
            <p className="text-slate-400">RGB Tensor</p>
          </div>
        </div>
        {channels.map((ch) => (
          <div key={ch.name} className="space-y-1">
            <div className="flex justify-between font-mono text-[10px]">
              <span style={{ color: ch.color }} className="font-bold">
                {ch.name} μ={ch.mean}
              </span>
              <span className="text-slate-400">σ={ch.std}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="hw-bar-grow h-full rounded-full"
                style={{ width: `${ch.pct}%`, backgroundColor: ch.color }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (stageId === 4) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-indigo-300/30 bg-indigo-400/[0.05] p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-dashed border-indigo-300/40 bg-indigo-400/10 text-indigo-300">
            <Layers size={18} />
          </span>
          <div>
            <p className="text-xs font-bold text-indigo-200">
              U-Net Lesion Masking (Optional Extension)
            </p>
            <p className="text-[10.5px] text-slate-400">
              Metrics when active: Dice · IoU
            </p>
          </div>
        </div>
        <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-200">
          segmentation_enabled = false
        </span>
      </div>
    );
  }

  if (stageId === 5) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
        <div className="mb-2.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
          <span>Fixed HAM10000 7-Class Order</span>
          <span className="text-violet-300">StratifiedGroupKFold</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {HAM_CLASSES.map((cls, i) => (
            <span
              key={cls}
              className="hw-chip-float inline-flex items-center gap-1.5 rounded-xl border border-violet-300/25 bg-violet-400/10 px-3 py-1.5 font-mono text-xs font-bold text-violet-100"
              style={{ animationDelay: `${i * 0.14}s` }}
            >
              <span className="text-[9px] text-violet-300/70">{i}</span>
              {cls}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (stageId === 6) {
    // Pure illustrative softmax(z / T) intuition preview with fixed sample logits
    const logits = [3.2, 1.4, 0.5];
    const softmax = (T: number) => {
      const exps = logits.map((z) => Math.exp(z / T));
      const sum = exps.reduce((a, b) => a + b, 0);
      return exps.map((e) => (e / sum) * 100);
    };
    const raw = softmax(1);
    const cal = softmax(tempValue);

    return (
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-purple-300/30 bg-purple-400/10 px-2.5 py-1 font-mono text-[11px] font-bold text-purple-200">
              p_cal = softmax(z / T)
            </span>
            <span className="text-[10px] text-slate-400">
              Interactive concept preview
            </span>
          </div>
          <label className="flex items-center gap-2 font-mono text-[11px] text-purple-200">
            <span>T = {tempValue.toFixed(1)}</span>
            <input
              type="range"
              min={0.8}
              max={3.0}
              step={0.1}
              value={tempValue}
              onChange={(e) => onTempChange(parseFloat(e.target.value))}
              className="h-1.5 w-28 cursor-pointer accent-purple-400"
              aria-label="Conceptual temperature scaling slider"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-[11px]">
          <div className="rounded-xl border border-white/[0.06] bg-black/20 p-3">
            <div className="mb-1.5 flex justify-between font-mono text-[10px] text-slate-400">
              <span>Raw (T = 1.0)</span>
              <span className="text-slate-200">Top: {raw[0].toFixed(1)}%</span>
            </div>
            <div className="flex h-2 overflow-hidden rounded-full bg-white/10">
              <div className="bg-slate-400 transition-all duration-300" style={{ width: `${raw[0]}%` }} />
              <div className="bg-slate-500 transition-all duration-300" style={{ width: `${raw[1]}%` }} />
              <div className="bg-slate-600 transition-all duration-300" style={{ width: `${raw[2]}%` }} />
            </div>
          </div>

          <div className="rounded-xl border border-purple-300/20 bg-purple-500/[0.06] p-3">
            <div className="mb-1.5 flex justify-between font-mono text-[10px] text-purple-200">
              <span>Scaled (T = {tempValue.toFixed(1)})</span>
              <span>Top: {cal[0].toFixed(1)}%</span>
            </div>
            <div className="flex h-2 overflow-hidden rounded-full bg-white/10">
              <div className="bg-purple-400 transition-all duration-300" style={{ width: `${cal[0]}%` }} />
              <div className="bg-teal-300 transition-all duration-300" style={{ width: `${cal[1]}%` }} />
              <div className="bg-sky-400 transition-all duration-300" style={{ width: `${cal[2]}%` }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (stageId === 7) {
    return (
      <div className="space-y-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
          <span className="text-orange-200">
            JET Colormap · ReLU(Σ αₖ · Aₖ)
          </span>
          <span className="text-slate-400">Opacity slider: 10% – 90%</span>
        </div>
        <div className="relative h-6 overflow-hidden rounded-full border border-white/10">
          <div
            className="h-full w-full"
            style={{
              background:
                'linear-gradient(90deg, #1E3A8A 0%, #06B6D4 28%, #22C55E 52%, #FACC15 76%, #EF4444 100%)',
            }}
          />
          <div className="hw-scan-x pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/65 to-transparent" />
        </div>
      </div>
    );
  }

  // Stage 8
  return (
    <div className="grid gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:grid-cols-4">
      {[
        { label: 'Discrimination', sub: 'Acc · F1 · ROC-AUC', pct: 88 },
        { label: 'Confusion Matrix', sub: '7×7 Per-Class', pct: 74 },
        { label: 'Calibration', sub: '10-bin ECE', pct: 80 },
        { label: 'Efficiency', sub: 'Size MB · Latency ms', pct: 92 },
      ].map((item, i) => (
        <div key={item.label} className="space-y-1.5">
          <p className="text-[11px] font-bold text-white">{item.label}</p>
          <p className="font-mono text-[9.5px] text-slate-400">{item.sub}</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
            <div
              className="hw-bar-grow h-full rounded-full"
              style={{
                width: `${item.pct}%`,
                backgroundColor: accent,
                animationDelay: `${i * 0.12}s`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HowItWorksPage({ onNavigate }: HowItWorksPageProps) {
  const [expandedIds, setExpandedIds] = useState<number[]>([1, 5, 6, 7]);
  const [activeStage, setActiveStage] = useState<number>(1);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isTouring, setIsTouring] = useState(false);
  const [tempValue, setTempValue] = useState(1.6);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 15 });

  const stageRefs = useRef<Record<number, HTMLElement | null>>({});

  // Live top reading progress bar
  useEffect(() => {
    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      setScrollProgress(pct);
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);

  // Scroll-triggered stage reveal & active stepper tracking
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      Object.values(stageRefs.current).forEach((el) =>
        el?.classList.add('is-visible'),
      );
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = Number(entry.target.getAttribute('data-stage-id'));
            if (id) setActiveStage(id);
          }
        });
      },
      { threshold: 0.35, rootMargin: '-18% 0px -45% 0px' },
    );

    PIPELINE_STAGES.forEach((stage) => {
      const node = stageRefs.current[stage.id];
      if (node) {
        revealObserver.observe(node);
        activeObserver.observe(node);
      }
    });

    return () => {
      revealObserver.disconnect();
      activeObserver.disconnect();
    };
  }, []);

  // Guided Auto-Play Walkthrough timer
  useEffect(() => {
    if (!isTouring) return;

    const timer = window.setInterval(() => {
      setActiveStage((prev) => {
        const next = prev >= PIPELINE_STAGES.length ? 1 : prev + 1;
        setExpandedIds([next]);
        stageRefs.current[next]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        return next;
      });
    }, 3600);

    return () => window.clearInterval(timer);
  }, [isTouring]);

  const toggleStage = (id: number) => {
    setIsTouring(false);
    setActiveStage(id);
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const jumpToStage = (id: number) => {
    setIsTouring(false);
    setActiveStage(id);
    setExpandedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    stageRefs.current[id]?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const toggleTour = () => {
    if (isTouring) {
      setIsTouring(false);
      return;
    }
    setActiveStage(1);
    setExpandedIds([1]);
    stageRefs.current[1]?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
    setIsTouring(true);
  };

  const expandAll = () => {
    setIsTouring(false);
    setExpandedIds(PIPELINE_STAGES.map((s) => s.id));
  };

  const collapseAll = () => {
    setIsTouring(false);
    setExpandedIds([]);
  };

  const handleGlobalMouse = (e: ReactMouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <main
      onMouseMove={handleGlobalMouse}
      className="hw-page relative min-h-screen w-full overflow-x-clip bg-[#030B0F] text-white"
    >
      <style>{`
        .hw-page {
          background-image:
            radial-gradient(circle at 12% 6%, rgba(42, 245, 208, 0.08), transparent 34%),
            radial-gradient(circle at 88% 18%, rgba(56, 189, 248, 0.08), transparent 38%),
            radial-gradient(circle at 50% 85%, rgba(167, 139, 250, 0.07), transparent 44%);
        }

        .hw-serif {
          font-family: "Instrument Serif", "Playfair Display", Georgia, serif;
          font-style: italic;
          font-weight: 400;
        }

        .hw-grid-bg {
          background-image:
            linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px);
          background-size: 62px 62px;
        }

        /* Smooth scroll reveal */
        .hw-stage-card {
          opacity: 0;
          transform: translateY(28px);
          transition:
            opacity 0.75s cubic-bezier(0.16, 1, 0.3, 1),
            transform 0.75s cubic-bezier(0.16, 1, 0.3, 1),
            border-color 0.35s ease,
            box-shadow 0.35s ease;
        }
        .hw-stage-card.is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        /* Smooth CSS grid accordion (no jump!) */
        .hw-accordion-content {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition:
            grid-template-rows 0.48s cubic-bezier(0.16, 1, 0.3, 1),
            opacity 0.38s ease;
        }
        .hw-accordion-content[data-open="true"] {
          grid-template-rows: 1fr;
          opacity: 1;
        }
        .hw-accordion-inner {
          overflow: hidden;
        }

        /* Staggered child cascade inside open stage */
        @keyframes hw-cascade {
          from { opacity: 0; transform: translateX(-10px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .hw-accordion-content[data-open="true"] .hw-cascade-item {
          animation: hw-cascade 0.48s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        /* Vertical flowing energy pulse along spine */
        @keyframes hw-spine-flow {
          0% { transform: translateY(-30%); opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { transform: translateY(115%); opacity: 0; }
        }
        .hw-spine-pulse {
          animation: hw-spine-flow 4.2s ease-in-out infinite;
        }

        /* Horizontal light packet traveling across hero flow */
        @keyframes hw-flow-x {
          0% { transform: translateX(-100%); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { transform: translateX(1000%); opacity: 0; }
        }
        .hw-flow-packet {
          animation: hw-flow-x 3.8s linear infinite;
        }

        /* Tour countdown progress bar */
        @keyframes hw-tour-bar {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        .hw-tour-progress {
          transform-origin: left;
          animation: hw-tour-bar 3.6s linear forwards;
        }

        @keyframes hw-pulse-ring {
          0% { transform: scale(1); opacity: 0.7; }
          100% { transform: scale(1.42); opacity: 0; }
        }
        .hw-pulse-ring { animation: hw-pulse-ring 2.2s ease-out infinite; }

        @keyframes hw-chip-float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }
        .hw-chip-float { animation: hw-chip-float 3.2s ease-in-out infinite; }

        @keyframes hw-blink {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 1; }
        }
        .hw-blink { animation: hw-blink 1.8s ease-in-out infinite; }

        @keyframes hw-tile-pulse {
          0%, 100% { opacity: 0.25; }
          50% { opacity: 0.9; }
        }
        .hw-tile-pulse { animation: hw-tile-pulse 2.2s ease-in-out infinite; }

        @keyframes hw-bar-grow {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        .hw-bar-grow {
          transform-origin: left;
          animation: hw-bar-grow 1s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @keyframes hw-scan-x {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(650%); }
        }
        .hw-scan-x { animation: hw-scan-x 2.8s ease-in-out infinite; }

        @keyframes hw-hero-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .hw-hero-in { animation: hw-hero-in 0.8s cubic-bezier(0.16, 1, 0.3, 1) both; }

        @keyframes hw-sonar {
          0% { transform: scale(0.75); opacity: 0.48; }
          100% { transform: scale(1.45); opacity: 0; }
        }
        .hw-sonar-1 { animation: hw-sonar 4.5s ease-out infinite; }
        .hw-sonar-2 { animation: hw-sonar 4.5s ease-out 1.5s infinite; }

        .hw-cta-glow {
          background: linear-gradient(135deg, #2AF5D0 0%, #0EA5E9 100%);
          color: #03151B;
          box-shadow: 0 16px 40px -12px rgba(42, 245, 208, 0.5);
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .hw-cta-glow:hover {
          transform: translateY(-2px);
          box-shadow: 0 22px 48px -12px rgba(42, 245, 208, 0.65);
        }

        .hw-disclaimer-dark {
          filter: invert(0.92) hue-rotate(180deg);
          opacity: 0.88;
        }

        @media (prefers-reduced-motion: reduce) {
          .hw-page *,
          .hw-page *::before,
          .hw-page *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
          .hw-stage-card {
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* Top Sticky Reading Progress Laser */}
      <div className="fixed inset-x-0 top-0 z-50 h-[3px] bg-white/[0.06]">
        <div
          className="h-full bg-gradient-to-r from-[#2AF5D0] via-[#38BDF8] to-[#A78BFA] shadow-[0_0_16px_rgba(42,245,208,0.8)] transition-[width] duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Subtle ambient cursor glow */}
      <div
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(580px circle at ${spotlight.x}% ${spotlight.y}%, rgba(42,245,208,0.06), transparent 55%)`,
        }}
        aria-hidden="true"
      />

      {/* Subtle grid background */}
      <div
        className="hw-grid-bg pointer-events-none fixed inset-0 z-0 opacity-55 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_80%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1260px] px-4 py-10 sm:px-6 lg:px-8 space-y-10">
        {/* ===============================================================
            1. EDITORIAL HERO + LIVE 8-STAGE FLOW PREVIEW
        =============================================================== */}
        <header className="hw-hero-in space-y-7 pt-2">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl space-y-4">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-teal-300/25 bg-teal-400/10 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-teal-200 backdrop-blur-md">
                <Sparkles size={12} className="text-teal-300" />
                <span>Technical Architecture</span>
                <span aria-hidden="true" className="text-teal-300/50">·</span>
                <span>Eight Pipeline Stages</span>
                <span aria-hidden="true" className="text-teal-300/50">·</span>
                <span>Shared Python & Web Modules</span>
              </div>

              <h1 className="text-[36px] font-black leading-[1.02] tracking-[-0.04em] text-white sm:text-[52px]">
                How the{' '}
                <span className="hw-serif bg-gradient-to-r from-[#2AF5D0] via-[#7DD3FC] to-[#C4B5FD] bg-clip-text pr-1 text-[1.1em] text-transparent">
                  calibrated
                </span>{' '}
                AI pipeline works.
              </h1>

              <p className="max-w-2xl text-[14.5px] leading-[1.78] text-slate-300/85">
                Each stage below corresponds directly to implemented modules shared
                between the React platform, FastAPI service, training scripts, and
                preserved Streamlit demonstration interface.
              </p>
            </div>

            {/* Interactive Controls */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleTour}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-xs font-extrabold tracking-wide transition ${
                  isTouring
                    ? 'border border-amber-300/45 bg-amber-300/15 text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.2)]'
                    : 'hw-cta-glow'
                }`}
              >
                {isTouring ? <Pause size={14} /> : <Play size={14} />}
                {isTouring ? 'Pause Walkthrough' : 'Play Walkthrough'}
              </button>

              <button
                type="button"
                onClick={expandAll}
                className="min-h-[42px] rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:border-teal-300/45 hover:bg-white/[0.1] whitespace-nowrap"
              >
                Expand All
              </button>

              <button
                type="button"
                onClick={collapseAll}
                className="min-h-[42px] rounded-full border border-white/10 bg-white/[0.02] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/[0.08] hover:text-white whitespace-nowrap"
              >
                Collapse All
              </button>
            </div>
          </div>

          {/* Animated Live 8-Node Pipeline Ribbon */}
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#061820]/75 p-4 backdrop-blur-xl sm:p-5">
            <div className="relative flex items-center justify-between gap-2 overflow-x-auto pb-1">
              {/* Background connecting line + traveling photon */}
              <div className="pointer-events-none absolute left-6 right-6 top-5 h-[2px] overflow-hidden rounded-full bg-white/10">
                <div className="hw-flow-packet h-full w-16 bg-gradient-to-r from-transparent via-[#2AF5D0] to-transparent" />
              </div>

              {PIPELINE_STAGES.map((stage, idx) => {
                const meta = STAGE_META[idx];
                const Icon = meta.icon;
                const isActive = activeStage === stage.id;
                const isOpen = expandedIds.includes(stage.id);
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => jumpToStage(stage.id)}
                    className="group relative z-10 flex min-w-[74px] flex-col items-center gap-2 text-center focus-visible:outline-none"
                  >
                    <div
                      className={`relative flex h-10 w-10 items-center justify-center rounded-2xl border transition-all duration-300 ${
                        isActive
                          ? 'scale-110 text-[#03161C]'
                          : isOpen
                            ? 'text-white'
                            : 'border-white/15 bg-[#071D26] text-slate-400 group-hover:text-white'
                      }`}
                      style={
                        isActive
                          ? {
                              backgroundColor: meta.accent,
                              borderColor: meta.accent,
                              boxShadow: `0 0 24px ${meta.accent}88`,
                            }
                          : isOpen
                            ? {
                                backgroundColor: `${meta.accent}22`,
                                borderColor: `${meta.accent}66`,
                                color: meta.accent,
                              }
                            : undefined
                      }
                    >
                      <Icon size={16} strokeWidth={2.2} />
                    </div>
                    <span
                      className={`font-mono text-[10px] font-bold tracking-wider transition ${
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                    >
                      0{stage.id}
                    </span>
                    <span className="hidden text-[9.5px] font-medium text-slate-400 md:block">
                      {meta.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* ===============================================================
            2. ANIMATED VERTICAL TIMELINE SPINE + 8 INTERACTIVE STAGES
        =============================================================== */}
        <section className="relative space-y-5">
          {/* Glowing Vertical Spine */}
          <div
            className="pointer-events-none absolute bottom-8 left-[23px] top-8 hidden w-[2px] overflow-hidden rounded-full bg-white/[0.08] sm:block"
            aria-hidden="true"
          >
            <div className="hw-spine-pulse h-40 w-full bg-gradient-to-b from-transparent via-[#2AF5D0] to-transparent" />
          </div>

          {PIPELINE_STAGES.map((stage, idx) => {
            const meta = STAGE_META[idx];
            const Icon = meta.icon;
            const isOpen = expandedIds.includes(stage.id);
            const isActive = activeStage === stage.id;

            return (
              <div
                key={stage.id}
                ref={(el) => {
                  stageRefs.current[stage.id] = el;
                }}
                data-stage-id={stage.id}
                className="hw-stage-card relative flex gap-5 sm:gap-7"
              >
                {/* Left Timeline Node */}
                <div className="relative z-10 hidden shrink-0 pt-5 sm:flex sm:flex-col sm:items-center">
                  <button
                    type="button"
                    onClick={() => toggleStage(stage.id)}
                    aria-label={`Toggle stage ${stage.id}`}
                    className="relative flex h-12 w-12 items-center justify-center rounded-2xl border transition-all duration-300 hover:scale-105"
                    style={{
                      backgroundColor: isOpen ? `${meta.accent}22` : '#071A22',
                      borderColor: isOpen ? meta.accent : 'rgba(255,255,255,0.14)',
                      color: isOpen ? meta.accent : '#94A3B8',
                      boxShadow: isActive ? `0 0 28px ${meta.accent}55` : 'none',
                    }}
                  >
                    <Icon size={20} strokeWidth={2} />
                    {isActive && (
                      <span
                        className="hw-pulse-ring pointer-events-none absolute inset-0 rounded-2xl border"
                        style={{ borderColor: meta.accent }}
                      />
                    )}
                  </button>
                </div>

                {/* Expandable Animated Stage Card */}
                <article
                  className="relative flex-1 overflow-hidden rounded-[26px] border bg-[#061820]/80 backdrop-blur-xl transition-all duration-300"
                  style={{
                    borderColor: isOpen
                      ? `${meta.accent}55`
                      : 'rgba(255,255,255,0.09)',
                    boxShadow: isOpen
                      ? `0 26px 65px -28px ${meta.accent}40`
                      : '0 14px 40px -28px rgba(0,0,0,0.8)',
                  }}
                >
                  {/* Animated left accent hairline */}
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 w-[3px] transition-opacity duration-300"
                    style={{
                      background: `linear-gradient(to bottom, ${meta.accent}, transparent)`,
                      opacity: isOpen ? 1 : 0.2,
                    }}
                  />

                  {/* Auto-play countdown progress strip */}
                  {isTouring && isActive && (
                    <div className="h-[2.5px] w-full overflow-hidden bg-white/[0.06]">
                      <div
                        key={`tour-${activeStage}`}
                        className="hw-tour-progress h-full"
                        style={{ backgroundColor: meta.accent }}
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleStage(stage.id)}
                    aria-expanded={isOpen}
                    aria-controls={`stage-panel-${stage.id}`}
                    className="group flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-300 sm:px-7"
                  >
                    <div className="flex items-start gap-3.5">
                      {/* Mobile icon badge */}
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border sm:hidden"
                        style={{
                          backgroundColor: `${meta.accent}18`,
                          borderColor: `${meta.accent}45`,
                          color: meta.accent,
                        }}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="rounded-full px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider"
                            style={{
                              backgroundColor: `${meta.accent}18`,
                              color: meta.accent,
                            }}
                          >
                            {meta.badge}
                          </span>
                          <h2 className="text-[16.5px] font-extrabold tracking-tight text-white sm:text-[18.5px]">
                            {stage.title}
                          </h2>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-400">
                          {stage.subtitle}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-300 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 border-teal-300/35 text-teal-200' : 'group-hover:text-white'
                      }`}
                    >
                      <ChevronDown size={17} aria-hidden="true" />
                    </div>
                  </button>

                  {/* Smooth height-animated content */}
                  <div
                    id={`stage-panel-${stage.id}`}
                    className="hw-accordion-content"
                    data-open={isOpen}
                  >
                    <div className="hw-accordion-inner">
                      <div className="space-y-5 border-t border-white/[0.08] px-5 pb-6 pt-5 sm:px-7">
                        <p
                          className="hw-cascade-item text-[14px] leading-[1.78] text-slate-200/90"
                          style={{ animationDelay: '0.04s' }}
                        >
                          {stage.overview}
                        </p>

                        {/* Bespoke Animated 2D Stage Visual */}
                        <div
                          className="hw-cascade-item"
                          style={{ animationDelay: '0.09s' }}
                        >
                          <StageVisual
                            stageId={stage.id}
                            accent={meta.accent}
                            tempValue={tempValue}
                            onTempChange={setTempValue}
                          />
                        </div>

                        {/* Staggered Technical Details */}
                        <div className="space-y-2.5">
                          <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
                            Technical Implementation Details
                          </h3>
                          <ul className="space-y-2">
                            {stage.technicalDetails.map((detail, i) => (
                              <li
                                key={detail}
                                className="hw-cascade-item flex items-start gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-300"
                                style={{ animationDelay: `${0.14 + i * 0.06}s` }}
                              >
                                <span
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: meta.accent,
                                    boxShadow: `0 0 10px ${meta.accent}`,
                                  }}
                                />
                                <span>{detail}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Modules & Caveat Split */}
                        <div
                          className="hw-cascade-item grid grid-cols-1 gap-3 border-t border-white/[0.08] pt-4 sm:grid-cols-2"
                          style={{ animationDelay: '0.32s' }}
                        >
                          <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                            <Cpu
                              size={15}
                              className="mt-0.5 shrink-0"
                              style={{ color: meta.accent }}
                            />
                            <div className="min-w-0 text-xs">
                              <p className="font-bold text-white">Code Modules</p>
                              <code className="mt-1 block break-words font-mono text-[11px] text-teal-200/85">
                                {stage.implementationModule}
                              </code>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/15 bg-amber-300/[0.04] p-3.5">
                            <ShieldAlert
                              size={15}
                              className="mt-0.5 shrink-0 text-amber-300"
                            />
                            <div className="text-xs">
                              <p className="font-bold text-amber-200">
                                Scientific Caveat
                              </p>
                              <p className="mt-1 leading-relaxed text-slate-300/85">
                                {stage.caveat}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </section>

        {/* ===============================================================
            3. ANIMATED ACTION STRIP
        =============================================================== */}
        <section className="relative overflow-hidden rounded-[34px] border border-white/10 bg-gradient-to-br from-[#062129] via-[#051822] to-[#0D162B] p-8 sm:p-11">
          <div className="pointer-events-none absolute -right-12 top-1/2 h-64 w-64 -translate-y-1/2">
            <div className="hw-sonar-1 absolute inset-0 rounded-full border border-teal-300/30" />
            <div className="hw-sonar-2 absolute inset-0 rounded-full border border-sky-400/25" />
          </div>

          <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-teal-300">
                <Fingerprint size={13} />
                Next Step
              </div>
              <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                Inspect the{' '}
                <span className="hw-serif text-[1.12em] text-teal-300">
                  live
                </span>{' '}
                pipeline or experimental benchmarks.
              </h2>
              <p className="text-xs leading-relaxed text-slate-300/85 sm:text-sm">
                Test dermoscopic image validation immediately or inspect verified
                experiment artifacts across all 2,004 test samples.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="hw-cta-glow group inline-flex min-h-[46px] items-center gap-2 rounded-full px-6 py-2.5 text-sm font-extrabold"
              >
                Open Analysis Workspace
                <ArrowRight
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('evaluation')}
                className="min-h-[46px] rounded-full border border-white/20 bg-white/[0.06] px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:border-teal-300/50 hover:bg-white/[0.12]"
              >
                View Evaluation Dashboard
              </button>
            </div>
          </div>
        </section>

        {/* ===============================================================
            4. UNCHANGED DISCLAIMER BANNER
        =============================================================== */}
        <div className="hw-disclaimer-dark overflow-hidden rounded-2xl">
          <DisclaimerBanner compact />
        </div>
      </div>
    </main>
  );
}