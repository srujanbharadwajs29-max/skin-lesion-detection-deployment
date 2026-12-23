import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  FileImage,
  Info,
  Loader2,
  Microscope,
  ScanLine,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { submitImageForAnalysis } from '../lib/api';
import type {
  AnalysisMissingModelResponse,
  AnalysisSuccessResponse,
  RouteId,
} from '../types/api';

interface AnalyzePageProps {
  onNavigate: (route: RouteId) => void;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_CLIENT_BYTES = 10 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const panel =
  'rounded-[26px] border border-slate-200/80 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.045)]';
const eyebrow = 'text-[10px] font-bold uppercase tracking-[0.2em] text-teal-700';

export function AnalyzePage({ onNavigate }: AnalyzePageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [naturalDims, setNaturalDims] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [overlayAlpha, setOverlayAlpha] = useState(0.45);
  const [viewMode, setViewMode] = useState<'side-by-side' | 'interactive'>(
    'side-by-side',
  );
  const [clientError, setClientError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const [successResult, setSuccessResult] =
    useState<AnalysisSuccessResponse | null>(null);
  const [missingModelResult, setMissingModelResult] =
    useState<AnalysisMissingModelResponse | null>(null);
  const [serverError, setServerError] = useState<{
    code: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearSelection = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setNaturalDims(null);
    setClientError(null);
    setSuccessResult(null);
    setMissingModelResult(null);
    setServerError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setStatusAnnouncement('Selected image removed.');
  };

  const acceptFile = (file: File) => {
    setClientError(null);
    setSuccessResult(null);
    setMissingModelResult(null);
    setServerError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setClientError(
        `Unsupported file type (${file.type || 'unknown'}). Upload a JPEG, PNG, or WEBP dermoscopic image.`,
      );
      return;
    }

    if (file.size === 0) {
      setClientError('The selected file is empty.');
      return;
    }

    if (file.size > MAX_CLIENT_BYTES) {
      setClientError('File exceeds the 10 MB maximum upload limit.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(nextUrl);
    setNaturalDims(null);
    setStatusAnnouncement(
      `Loaded image ${file.name} for validation and analysis.`,
    );
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) acceptFile(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) acceptFile(file);
  };

  const handleRunAnalysis = async () => {
    if (!selectedFile || isAnalyzing) return;

    setIsAnalyzing(true);
    setClientError(null);
    setServerError(null);
    setMissingModelResult(null);
    setSuccessResult(null);
    setStatusAnnouncement(
      'Submitting dermoscopic image to backend validation and inference pipeline.',
    );

    try {
      const outcome = await submitImageForAnalysis(selectedFile, overlayAlpha);

      if (outcome.kind === 'success') {
        setSuccessResult(outcome.data);
        setStatusAnnouncement(
          `Analysis complete. Predicted category: ${outcome.data.predicted_label}.`,
        );
      } else if (outcome.kind === 'missing_model') {
        setMissingModelResult(outcome.data);
        setStatusAnnouncement(
          'Image validation succeeded, but trained model artifacts are not loaded in this runtime.',
        );
      } else {
        setServerError({ code: outcome.code, message: outcome.message });
        setStatusAnnouncement(`Analysis error: ${outcome.message}`);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Network error communicating with backend API.';
      setServerError({ code: 'NETWORK_ERROR', message });
      setStatusAnnouncement(`Network error: ${message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const hasOutput = Boolean(
    successResult || missingModelResult || serverError,
  );

  return (
    <main className="mx-auto max-w-[1500px] space-y-7 bg-white px-4 py-7 sm:px-6 lg:px-9 lg:py-10">
      <div className="sr-only" aria-live="polite">
        {statusAnnouncement}
      </div>

      {/* HEADER */}
      <section className="relative isolate overflow-hidden rounded-[30px] bg-[#102b35] px-6 py-8 text-white shadow-[0_24px_70px_rgba(15,43,53,0.18)] sm:px-9 sm:py-10">
        <div className="absolute -right-16 -top-28 -z-10 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 -z-10 h-80 w-80 rounded-full bg-cyan-300/10 blur-3xl" />

        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-teal-200">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-white/10">
            <Microscope size={15} />
          </span>
          Research workspace <span className="text-white/35">/</span> Image
          analysis
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-3xl">
            <h1 className="font-[var(--font-display)] text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[46px]">
              Dermoscopic image <span className="text-teal-300">analysis</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
              Upload a dermoscopic image to run the validated image-screening
              and three-model classification pipeline, then inspect its
              confidence distribution and Grad-CAM attribution.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-white/15 bg-white/[0.07] px-3 py-2 text-xs text-slate-200">
              7-class HAM10000 taxonomy
            </span>
            <span className="rounded-full border border-teal-300/25 bg-teal-300/10 px-3 py-2 text-xs text-teal-100">
              Local inference
            </span>
          </div>
        </div>

        <div className="mt-8 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            ['01', 'Upload image', 'JPEG · PNG · WEBP'],
            ['02', 'Validate input', 'Image screening'],
            ['03', 'Review output', 'Prediction + Grad-CAM'],
          ].map(([number, title, detail]) => (
            <div
              key={number}
              className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-300/15 text-xs font-bold text-teal-200">
                {number}
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <DisclaimerBanner compact title="Research-use medical safety notice" />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(340px,0.82fr)_minmax(0,1.35fr)]">
        {/* LEFT COLUMN: INPUT */}
        <section className={`${panel} overflow-hidden`}>
          <div className="border-b border-slate-100 px-6 py-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className={eyebrow}>Step 01 · Image input</p>
                <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                  Upload your image
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Choose a dermoscopic image from your device.
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <FileImage size={21} />
              </span>
            </div>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Choose dermoscopic image"
            />

            {!previewUrl ? (
              <div
                onDragEnter={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(event) => event.preventDefault()}
                onDragLeave={(event) => {
                  event.preventDefault();
                  if (event.currentTarget === event.target)
                    setDragActive(false);
                }}
                onDrop={handleDrop}
                className={`flex min-h-[330px] flex-col items-center justify-center rounded-[22px] border-2 border-dashed px-5 py-10 text-center transition ${
                  dragActive
                    ? 'border-teal-500 bg-teal-50'
                    : 'border-slate-200 bg-slate-50/80 hover:border-teal-400 hover:bg-teal-50/50'
                }`}
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-white text-teal-700 shadow-sm">
                  <UploadCloud size={29} />
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900">
                  Drop your image here
                </h3>
                <p className="mt-2 max-w-xs text-xs leading-6 text-slate-500">
                  Drag and drop an image, or browse your computer to select a
                  file.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#123b43] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-teal-900/10 transition hover:-translate-y-0.5 hover:bg-teal-800"
                >
                  <UploadCloud size={16} /> Browse files
                </button>
                <p className="mt-4 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  JPEG · PNG · WEBP · Maximum 10 MB
                </p>
              </div>
            ) : (
              /* Clean White-Framed Preview (NO dark letterbox bars) */
              <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckCircle2
                      size={16}
                      className="shrink-0 text-emerald-600"
                    />
                    <span className="truncate text-xs font-semibold text-slate-700">
                      {selectedFile?.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearSelection}
                    className="ml-3 inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X size={14} /> Remove
                  </button>
                </div>

                <div className="bg-slate-50/70 p-3">
                  <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                    <img
                      src={previewUrl}
                      alt="Selected dermoscopic image preview"
                      onLoad={(event) => {
                        setNaturalDims({
                          width: event.currentTarget.naturalWidth,
                          height: event.currentTarget.naturalHeight,
                        });
                      }}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 border-t border-slate-100 bg-white p-4">
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      File size
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-800">
                      {selectedFile ? formatBytes(selectedFile.size) : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Dimensions
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-800">
                      {naturalDims
                        ? `${naturalDims.width} × ${naturalDims.height}`
                        : 'Reading…'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Format
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-800">
                      {selectedFile?.type.split('/')[1]?.toUpperCase() ?? '—'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {clientError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{clientError}</p>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck size={17} className="text-teal-700" />
                <p className="text-xs font-bold text-slate-800">
                  Image input requirements
                </p>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-5 text-slate-500">
                <li className="flex gap-2">
                  <span className="text-teal-600">✓</span> Use a clear, focused
                  skin lesion image.
                </li>
                <li className="flex gap-2">
                  <span className="text-teal-600">✓</span> Supported formats:
                  JPEG, PNG and WEBP.
                </li>
                <li className="flex gap-2">
                  <span className="text-teal-600">✓</span> Maximum upload size:
                  10 MB.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={16} className="text-teal-700" />
                  <label
                    htmlFor="overlay-opacity"
                    className="text-xs font-bold text-slate-800"
                  >
                    Grad-CAM overlay opacity
                  </label>
                </div>
                <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-teal-800 shadow-sm">
                  {Math.round(overlayAlpha * 100)}%
                </span>
              </div>
              <input
                id="overlay-opacity"
                type="range"
                min="0.1"
                max="0.9"
                step="0.05"
                value={overlayAlpha}
                onChange={(event) =>
                  setOverlayAlpha(Number(event.target.value))
                }
                className="mt-4 w-full cursor-pointer accent-teal-700"
              />
              <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                <span>Subtle</span>
                <span>Strong</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRunAnalysis}
              disabled={!selectedFile || isAnalyzing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#123b43] to-teal-700 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-teal-900/15 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Analysing
                  image…
                </>
              ) : (
                <>
                  <ScanLine size={18} /> Run image analysis{' '}
                  <Sparkles size={15} />
                </>
              )}
            </button>
            <p className="text-center text-[10px] text-slate-400">
              Analysis runs through your locally hosted inference backend.
            </p>
          </div>
        </section>

        {/* RIGHT COLUMN: RESULTS */}
        <section className={`${panel} min-h-[520px] overflow-hidden`}>
          <div className="border-b border-slate-100 px-6 py-5">
            <p className={eyebrow}>Step 02 · Analysis output</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  Results & interpretation
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Model prediction, confidence and visual explanation.
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                  successResult
                    ? 'bg-emerald-50 text-emerald-700'
                    : isAnalyzing
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {successResult
                  ? 'Analysis complete'
                  : isAnalyzing
                    ? 'Processing'
                    : 'Awaiting image'}
              </span>
            </div>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            {!hasOutput && !isAnalyzing && (
              <div className="flex min-h-[390px] flex-col items-center justify-center rounded-[22px] bg-gradient-to-br from-slate-50 to-teal-50/50 px-6 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-[26px] border border-white bg-white text-teal-700 shadow-sm">
                  <Activity size={33} strokeWidth={1.5} />
                </div>
                <h3 className="mt-6 text-lg font-bold text-slate-800">
                  Your results will appear here
                </h3>
                <p className="mt-2 max-w-sm text-xs leading-6 text-slate-500">
                  Select a dermoscopic image and run the analysis to view the
                  predicted category, class probabilities and Grad-CAM
                  visualization.
                </p>
                <div className="mt-6 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-teal-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />{' '}
                  Waiting for image input
                </div>
              </div>
            )}

            {isAnalyzing && (
              <div className="flex min-h-[390px] flex-col items-center justify-center rounded-[22px] bg-slate-50 px-6 text-center">
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full border-4 border-teal-100">
                  <Loader2 size={34} className="animate-spin text-teal-700" />
                </div>
                <h3 className="mt-6 text-lg font-bold text-slate-900">
                  Analysing your image
                </h3>
                <p className="mt-2 max-w-xs text-xs leading-6 text-slate-500">
                  Validating the input and running the three-model ensemble.
                  This may take a moment.
                </p>
                <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full w-1/2 animate-pulse rounded-full bg-teal-600" />
                </div>
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="rounded-[22px] border border-rose-200 bg-rose-50 p-5"
              >
                <div className="flex items-center gap-3 text-rose-700">
                  <AlertCircle size={22} />
                  <h3 className="font-bold">Analysis could not be completed</h3>
                </div>
                <p className="mt-3 text-sm leading-6 text-rose-800">
                  {serverError.message}
                </p>
                <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-rose-500">
                  Error code: {serverError.code}
                </p>
                <button
                  type="button"
                  onClick={handleRunAnalysis}
                  className="mt-4 rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  Try again
                </button>
              </div>
            )}

            {missingModelResult && (
              <div
                role="alert"
                className="rounded-[22px] border border-amber-200 bg-amber-50 p-5"
              >
                <div className="flex items-center gap-3 text-amber-800">
                  <Info size={22} />
                  <h3 className="font-bold">Model artifacts unavailable</h3>
                </div>
                <p className="mt-3 text-sm leading-6 text-amber-900">
                  {missingModelResult.error.message}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="mt-4 rounded-lg bg-amber-800 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-900"
                >
                  Open administration
                </button>
              </div>
            )}

            {successResult && (
              <div className="space-y-5">
                {/* PREDICTION SUMMARY */}
                <div className="overflow-hidden rounded-[26px] bg-gradient-to-br from-[#123b43] to-[#0f2934] p-6 text-white shadow-lg sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-200">
                        Predicted lesion category
                      </p>
                      <h3 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                        {successResult.predicted_label}
                      </h3>
                      <p className="mt-2 text-xs text-slate-300">
                        {successResult.description}
                      </p>
                    </div>
                    <span className="rounded-2xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-teal-100">
                      {successResult.predicted_class}
                    </span>
                  </div>

                  <div className="mt-7 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        Calibrated confidence
                      </p>
                      <p className="mt-2 text-3xl font-extrabold tabular-nums">
                        {(successResult.calibrated_confidence * 100).toFixed(2)}
                        %
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Temperature:{' '}
                        {successResult.calibration_temperature.toFixed(4)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        Raw confidence
                      </p>
                      <p className="mt-2 text-3xl font-extrabold tabular-nums">
                        {(successResult.raw_confidence * 100).toFixed(2)}%
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Before calibration
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        Inference time
                      </p>
                      <p className="mt-2 text-3xl font-extrabold tabular-nums">
                        {successResult.inference_time_ms.toFixed(1)}
                        <span className="ml-1 text-sm text-slate-300">ms</span>
                      </p>
                      <p className="mt-1 truncate text-[10px] text-slate-400">
                        {successResult.model_version}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-[10px] leading-5 text-slate-300">
                    Calibration method: {successResult.calibration_method}.
                    Confidence is a model output, not an established individual
                    clinical probability.
                  </p>
                </div>

                {/* REDESIGNED CLEAN WHITE GRAD-CAM CARD (NO black bars) */}
                <div className="rounded-[26px] border border-slate-200 bg-white p-5 shadow-[0_12px_40px_rgba(15,23,42,0.045)] sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className={eyebrow}>Visual explainability</p>
                      <h3 className="mt-1.5 text-lg font-bold tracking-tight text-slate-900">
                        Grad-CAM attribution
                      </h3>
                      <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500">
                        Highlights image regions that influenced the predicted
                        class score. This is not a lesion segmentation or proof
                        of medical correctness.
                      </p>
                    </div>

                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        onClick={() => setViewMode('side-by-side')}
                        className={`rounded-lg px-3.5 py-1.5 text-[11px] font-bold transition ${
                          viewMode === 'side-by-side'
                            ? 'bg-white text-teal-800 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Compare
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('interactive')}
                        className={`rounded-lg px-3.5 py-1.5 text-[11px] font-bold transition ${
                          viewMode === 'interactive'
                            ? 'bg-white text-teal-800 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        Overlay
                      </button>
                    </div>
                  </div>

                  {viewMode === 'side-by-side' ? (
                    <div className="mt-6 space-y-4">
                      <div className="grid gap-4 sm:grid-cols-3">
                        {[
                          {
                            step: '01',
                            src: successResult.original_image_data_url,
                            label: 'Original image',
                            caption: 'Input dermoscopic view',
                          },
                          {
                            step: '02',
                            src: successResult.gradcam_heatmap_data_url,
                            label: 'Activation heatmap',
                            caption: 'Raw class saliency map',
                          },
                          {
                            step: '03',
                            src: successResult.gradcam_overlay_data_url,
                            label: 'Grad-CAM overlay',
                            caption: 'Blended attention regions',
                          },
                        ].map((item) => (
                          <figure
                            key={item.label}
                            className="group min-w-0 rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-[0_6px_24px_rgba(15,23,42,0.04)] transition duration-300 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-[0_14px_34px_rgba(15,118,110,0.09)]"
                          >
                            <div className="overflow-hidden rounded-xl border border-slate-100 bg-white">
                              <img
                                src={item.src}
                                alt={item.label}
                                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                              />
                            </div>
                            <figcaption className="mt-3 px-1 pb-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-900">
                                  {item.label}
                                </span>
                                <span className="font-mono text-[10px] font-semibold text-teal-700">
                                  {item.step}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[10.5px] text-slate-500">
                                {item.caption}
                              </p>
                            </figcaption>
                          </figure>
                        ))}
                      </div>

                      {/* Clean Clinical Attention Scale Legend */}
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5">
                        <span className="text-[10.5px] font-semibold text-slate-600">
                          Relative attention scale (JET)
                        </span>
                        <div className="flex items-center gap-2.5">
                          <span className="text-[10px] font-medium text-slate-500">
                            Low
                          </span>
                          <div
                            className="h-2 w-32 rounded-full border border-slate-200 sm:w-44"
                            style={{
                              background:
                                'linear-gradient(90deg, #1E3A8A 0%, #06B6D4 28%, #22C55E 52%, #FACC15 76%, #EF4444 100%)',
                            }}
                          />
                          <span className="text-[10px] font-medium text-slate-500">
                            High
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6 space-y-4">
                      <div className="mx-auto max-w-[540px] rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm">
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-100 bg-white">
                          <img
                            src={successResult.original_image_data_url}
                            alt="Original dermoscopic image"
                            className="h-full w-full object-cover"
                          />
                          <img
                            src={successResult.gradcam_heatmap_data_url}
                            alt="Grad-CAM heatmap overlay"
                            style={{ opacity: overlayAlpha }}
                            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-150"
                          />
                        </div>
                      </div>

                      <div className="mx-auto flex max-w-[540px] items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
                        <span className="shrink-0 text-xs font-semibold text-slate-700">
                          Overlay opacity
                        </span>
                        <input
                          type="range"
                          min="0.1"
                          max="0.9"
                          step="0.05"
                          value={overlayAlpha}
                          onChange={(event) =>
                            setOverlayAlpha(Number(event.target.value))
                          }
                          aria-label="Adjust overlay opacity"
                          className="w-full cursor-pointer accent-teal-700"
                        />
                        <span className="w-11 shrink-0 rounded-md bg-white px-2 py-1 text-center font-mono text-[11px] font-bold text-teal-800 shadow-sm">
                          {Math.round(overlayAlpha * 100)}%
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* CLASS PROBABILITIES */}
                <div className={`${panel} p-5 sm:p-7`}>
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className={eyebrow}>Class probabilities</p>
                      <h3 className="mt-2 text-lg font-bold text-slate-900">
                        Seven-class distribution
                      </h3>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      Raw vs calibrated
                    </span>
                  </div>

                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={successResult.probabilities.map((item) => ({
                          code: item.code,
                          Raw: Number((item.raw_probability * 100).toFixed(2)),
                          Calibrated: Number(
                            (item.calibrated_probability * 100).toFixed(2),
                          ),
                        }))}
                        margin={{ top: 8, right: 8, left: -18, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e9eef2" />
                        <XAxis
                          dataKey="code"
                          tick={{ fontSize: 11, fill: '#64748b' }}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tickFormatter={(value) => `${value}%`}
                          tick={{ fontSize: 10, fill: '#94a3b8' }}
                        />
                        <Tooltip formatter={(value) => `${value}%`} />
                        <Legend />
                        <Bar
                          dataKey="Raw"
                          fill="#cbd5e1"
                          radius={[5, 5, 0, 0]}
                        />
                        <Bar
                          dataKey="Calibrated"
                          fill="#0f766e"
                          radius={[5, 5, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[440px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400">
                          <th className="px-3 py-3">Code</th>
                          <th className="px-3 py-3">Category</th>
                          <th className="px-3 py-3 text-right">Raw</th>
                          <th className="px-3 py-3 text-right">Calibrated</th>
                        </tr>
                      </thead>
                      <tbody>
                        {successResult.probabilities.map((item) => (
                          <tr
                            key={item.code}
                            className="border-b border-slate-50 last:border-0"
                          >
                            <td className="px-3 py-3 font-bold text-slate-800">
                              {item.code}
                            </td>
                            <td className="px-3 py-3 text-slate-600">
                              {item.label}
                            </td>
                            <td className="px-3 py-3 text-right text-slate-500">
                              {(item.raw_probability * 100).toFixed(2)}%
                            </td>
                            <td className="px-3 py-3 text-right font-bold text-teal-800">
                              {(item.calibrated_probability * 100).toFixed(2)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <Activity
                    size={17}
                    className="mt-0.5 shrink-0 text-amber-700"
                  />
                  <p className="text-xs leading-5 text-amber-900">
                    Research prototype only. This result must not be used to
                    diagnose, rule out, or treat a skin condition. Clinical
                    assessment by a qualified healthcare professional is
                    essential.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}