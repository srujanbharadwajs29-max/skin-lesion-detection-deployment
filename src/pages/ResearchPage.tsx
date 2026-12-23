import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Microscope,
  RotateCcw,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { DisclaimerBanner } from '../components/DisclaimerBanner';

const LAB_IMAGE_PATH = '/src/assets/images/research_lab_optics_1796460636091.jpg';

const LITERATURE_SURVEY = [
  {
    citation: 'Tschandl et al. (2018) — HAM10000 Dataset',
    focus: 'Dermoscopic benchmark dataset (10,015 images across 7 diagnostic categories)',
    finding:
      'Established multi-source public dermatoscopic benchmark with histopathology, follow-up, and expert consensus ground truth.',
    gap: 'Severe class imbalance (~67% melanocytic nevi) and repeated images per lesion requiring lesion-wise splitting.',
  },
  {
    citation: 'Guo et al. (2017) — On Calibration of Modern Neural Networks',
    focus: 'Post-hoc probability calibration via Temperature Scaling',
    finding:
      'Demonstrated that modern deep CNNs are frequently overconfident and that a single validation-fitted temperature scalar substantially reduces ECE without altering accuracy.',
    gap: 'Often omitted in student and baseline medical imaging prototypes that report only raw softmax percentages.',
  },
  {
    citation: 'Selvaraju et al. (2017) — Grad-CAM',
    focus: 'Gradient-weighted visual explanations for convolutional networks',
    finding:
      'Produces class-discriminative localization maps from final convolutional activations without modifying CNN architecture.',
    gap: 'Visual heatmaps indicate model focus rather than clinical causality and must be paired with error analysis.',
  },
  {
    citation: 'Tan & Le (2019) / Sandler et al. (2018) — EfficientNetB0 & MobileNetV2',
    focus: 'Compound-scaled and inverted-residual lightweight CNN backbones',
    finding:
      'Achieve strong transfer-learning accuracy with low parameter counts suitable for CPU and modest student-laptop hardware.',
    gap: 'Require class-imbalance mitigation and calibration when fine-tuned on imbalanced clinical datasets.',
  },
  {
    citation: 'Ronneberger et al. (2015) — U-Net',
    focus: 'Biomedical pixel-level lesion segmentation',
    finding:
      'Encoder-decoder skip connections enable accurate lesion boundary extraction when ground-truth segmentation masks are available.',
    gap: 'Cannot be reliably trained or validated when compatible pixel-level lesion masks are absent.',
  },
];

const REFERENCES = [
  'Tschandl, P., Rosendahl, C., & Kittler, H. (2018). The HAM10000 dataset, a large collection of multi-source dermatoscopic images of common pigmented skin lesions. Scientific Data, 5, 180161.',
  'Guo, C., Pleiss, G., Sun, Y., & Weinberger, K. Q. (2017). On Calibration of Modern Neural Networks. Proceedings of the 34th International Conference on Machine Learning (ICML), PMLR 70, 1321–1330.',
  'Selvaraju, R. R., Cogswell, M., Das, A., Vedantam, R., Parikh, D., & Batra, D. (2017). Grad-CAM: Visual Explanations from Deep Networks via Gradient-Based Localization. IEEE International Conference on Computer Vision (ICCV), 618–626.',
  'Tan, M., & Le, Q. V. (2019). EfficientNet: Rethinking Model Scaling for Convolutional Neural Networks. Proceedings of the 36th International Conference on Machine Learning (ICML).',
  'Sandler, M., Howard, A., Zhu, M., Zhmoginov, A., & Chen, L.-C. (2018). MobileNetV2: Inverted Residuals and Linear Bottlenecks. IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR).',
  'Ronneberger, O., Fischer, P., & Brox, T. (2015). U-Net: Convolutional Networks for Biomedical Image Segmentation. MICCAI 2015, LNCS 9351, 234–241.',
];

const CHAPTERS = [
  { id: 0, label: 'Cover', chapter: 'Hardcover Monograph' },
  { id: 1, label: 'Dossier', chapter: 'Title & Team 27' },
  { id: 2, label: 'Ch. I', chapter: 'Abstract & Intro' },
  { id: 3, label: 'Ch. II', chapter: 'Problem & Gap' },
  { id: 4, label: 'Ch. III', chapter: 'Objectives' },
  { id: 5, label: 'Ch. IV', chapter: 'Literature' },
  { id: 6, label: 'Ch. V', chapter: 'Methodology' },
  { id: 7, label: 'References', chapter: 'Back Matter' },
];

const TOTAL_SPREADS = CHAPTERS.length;
const TURN_DURATION_MS = 680;

export function ResearchPage() {
  const [imgFailed, setImgFailed] = useState(false);
  const [spread, setSpread] = useState(0);
  const [pendingSpread, setPendingSpread] = useState<number | null>(null);
  const [turnDir, setTurnDir] = useState<'next' | 'prev' | null>(null);
  const timerRef = useRef<number | null>(null);

  const isTurning = turnDir !== null;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const goToSpread = useCallback(
    (target: number) => {
      if (
        isTurning ||
        target < 0 ||
        target >= TOTAL_SPREADS ||
        target === spread
      ) {
        return;
      }

      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;

      if (reduceMotion) {
        setSpread(target);
        return;
      }

      const dir: 'next' | 'prev' = target > spread ? 'next' : 'prev';
      setPendingSpread(target);
      setTurnDir(dir);

      timerRef.current = window.setTimeout(() => {
        setSpread(target);
        setTurnDir(null);
        setPendingSpread(null);
        timerRef.current = null;
      }, TURN_DURATION_MS);
    },
    [isTurning, spread],
  );

  const nextSpread = useCallback(() => goToSpread(spread + 1), [goToSpread, spread]);
  const prevSpread = useCallback(() => goToSpread(spread - 1), [goToSpread, spread]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') nextSpread();
      if (e.key === 'ArrowLeft') prevSpread();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nextSpread, prevSpread]);

  const pageNumberFor = (spreadIdx: number, side: 'left' | 'right') =>
    (spreadIdx - 1) * 2 + (side === 'left' ? 1 : 2);

  const RunningHeader = ({
    label,
    align = 'left',
  }: {
    label: string;
    align?: 'left' | 'right';
  }) => (
    <div
      className={`mb-5 flex items-center gap-3 border-b border-[#0E4A4E]/15 pb-2.5 text-[9.5px] font-semibold uppercase tracking-[0.24em] text-[#5B5449] ${
        align === 'right' ? 'flex-row-reverse justify-between' : 'justify-between'
      }`}
    >
      <span>{label}</span>
      <span className="text-[#0E7490]/80">SKNN · Team 27</span>
    </div>
  );

  const PageFooter = ({
    num,
    align,
  }: {
    num: number;
    align: 'left' | 'right';
  }) => (
    <div
      className={`mt-auto flex items-center pt-5 text-[10px] font-semibold tracking-[0.2em] text-[#7A7162] ${
        align === 'right' ? 'justify-end' : 'justify-start'
      }`}
    >
      <span className="book-serif-num">{num < 10 ? `0${num}` : num}</span>
    </div>
  );

  const renderPage = (idx: number, side: 'left' | 'right'): ReactNode => {
    if (idx === 0) {
      return (
        <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#062C34] via-[#073A43] to-[#041D24] p-8 text-center text-[#F3EBD8]">
          <Microscope size={38} className="text-[#D4B06A]" />
          <p className="mt-4 text-[11px] uppercase tracking-[0.28em] text-[#D4B06A]/90">
            Milestone 1B Synopsis
          </p>
          <p className="book-title mt-3 text-2xl font-semibold leading-snug">
            Calibrated AI Skin Lesion Diagnosis System
          </p>
        </div>
      );
    }

    if (idx === 1 && side === 'left') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Title & Academic Dossier" />
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-[#0E7490]/25 bg-[#0E7490]/[0.06] px-3 py-1 text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#0E7490]">
            <GraduationCap size={12} />
            Academic Year 2026–2027
          </div>

          <h2 className="book-title mt-4 text-[28px] font-bold leading-[1.12] text-[#142024] sm:text-[32px]">
            Calibrated AI Skin Lesion Diagnosis System
          </h2>
          <p className="mt-2.5 text-[12.5px] leading-relaxed text-[#4E473D]">
            Maharaja Institute of Technology Mysore · Department of Computer Science and
            Engineering (Artificial Intelligence) · 5th Semester · Project Team 27.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-[#D8CEBC] bg-[#FBF8F1] p-3">
              <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#7A7162]">
                Institution
              </p>
              <p className="mt-1 text-[12.5px] font-semibold text-[#142024]">
                Maharaja Institute of Technology Mysore
              </p>
              <p className="mt-0.5 text-[11px] text-[#5B5449]">
                CSE (Artificial Intelligence)
              </p>
            </div>
            <div className="rounded-lg border border-[#D8CEBC] bg-[#FBF8F1] p-3">
              <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#7A7162]">
                Project Guide
              </p>
              <p className="mt-1 text-[12.5px] font-semibold text-[#142024]">
                Prof. Saritha D
              </p>
              <p className="mt-0.5 text-[11px] text-[#5B5449]">
                Faculty Supervisor
              </p>
            </div>
            <div className="rounded-lg border border-[#D8CEBC] bg-[#FBF8F1] p-3 sm:col-span-2">
              <p className="text-[9.5px] uppercase tracking-[0.16em] text-[#7A7162]">
                Team 27 Members · 5th Semester
              </p>
              <div className="mt-2 flex flex-wrap justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold text-[#142024]">
                    Srujan Bharadwaj S
                  </p>
                  <p className="font-mono text-[11px] text-[#0E7490]">4MH24CA052</p>
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#142024]">Vikas H Y</p>
                  <p className="font-mono text-[11px] text-[#0E7490]">4MH24CA058</p>
                </div>
              </div>
            </div>
          </div>

          <PageFooter num={pageNumberFor(idx, side)} align="left" />
        </div>
      );
    }

    if (idx === 1 && side === 'right') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Frontispiece · Plate I" align="right" />
          <figure className="my-auto">
            <div className="overflow-hidden rounded-md border-[5px] border-white bg-[#EAE2D1] shadow-[0_14px_34px_-16px_rgba(20,32,36,0.38)] ring-1 ring-[#C9BDA7]">
              {!imgFailed ? (
                <img
                  src={LAB_IMAGE_PATH}
                  alt="Clean biomedical computer vision research desk with optical lenses and calibration target"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-56 w-full object-cover sm:h-64"
                />
              ) : (
                <div className="flex h-56 flex-col items-center justify-center bg-[#EFE8DA] p-6 text-center">
                  <Microscope className="h-9 w-9 text-[#0E7490]" aria-hidden="true" />
                  <p className="mt-3 text-xs font-semibold text-[#142024]">
                    Biomedical Imaging & Explainable AI Research Prototype
                  </p>
                </div>
              )}
            </div>
            <figcaption className="mt-4 border-l-2 border-[#0E7490] pl-3 text-[11.5px] italic leading-relaxed text-[#5B5449]">
              <strong className="not-italic text-[#142024]">Plate I.</strong> Biomedical
              imaging & explainable AI synopsis dossier prepared under Milestone 1B.
            </figcaption>
          </figure>
          <PageFooter num={pageNumberFor(idx, side)} align="right" />
        </div>
      );
    }

    if (idx === 2 && side === 'left') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Chapter I · Abstract" />
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#0E7490]">
            Chapter I
          </p>
          <h2 className="book-title mt-1 text-[28px] font-bold text-[#142024]">
            Abstract
          </h2>
          <div className="my-4 h-px w-16 bg-[#C29A4B]" />
          <p className="book-dropcap text-[13.5px] leading-[1.88] text-[#2B2620]">
            Automated skin lesion screening using convolutional neural networks shows strong
            pattern-recognition potential on dermoscopic benchmarks such as HAM10000, yet standard
            deep classifiers suffer from two major reliability barriers: uncalibrated, overconfident
            softmax probabilities and opaque decision-making. This academic research prototype
            implements a reproducible, lightweight transfer-learning pipeline combining
            EfficientNetB0/MobileNetV2 classification, validation-fitted Temperature Scaling, and
            genuine Grad-CAM visual attribution inside a transparent web and Streamlit interface
            framed with explicit medical disclaimers.
          </p>
          <PageFooter num={pageNumberFor(idx, side)} align="left" />
        </div>
      );
    }

    if (idx === 2 && side === 'right') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Chapter I · Introduction" align="right" />
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#0E7490]">
            Context & Rationale
          </p>
          <h2 className="book-title mt-1 text-[28px] font-bold text-[#142024]">
            Introduction
          </h2>
          <div className="my-4 h-px w-16 bg-[#C29A4B]" />
          <p className="book-dropcap text-[13.5px] leading-[1.88] text-[#2B2620]">
            Early dermatological triage of pigmented skin lesions—particularly distinguishing
            melanoma and basal cell carcinoma from benign melanocytic nevi and keratoses—benefits
            from dermoscopic magnification. While deep learning models can assist educational and
            screening-support workflows, clinically responsible research prototypes must prioritize
            reproducible data splits without lesion leakage, confidence reliability measurement
            (Expected Calibration Error and reliability diagrams), and interpretable spatial
            explanations over inflated accuracy claims.
          </p>
          <div className="mt-6 rounded-lg border border-[#0E7490]/20 bg-[#0E7490]/[0.05] px-4 py-3 text-[11.5px] italic text-[#334146]">
            “Reliability requires measuring not only what a model predicts, but how well its
            confidence matches reality.”
          </div>
          <PageFooter num={pageNumberFor(idx, side)} align="right" />
        </div>
      );
    }

    if (idx === 3 && side === 'left') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Chapter II · Problem Statement" />
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#0E7490]">
            Chapter II
          </p>
          <h2 className="book-title mt-1 text-[28px] font-bold text-[#142024]">
            Problem Statement
          </h2>
          <div className="my-4 h-px w-16 bg-[#C29A4B]" />
          <p className="book-dropcap text-[13.5px] leading-[1.88] text-[#2B2620]">
            Existing lightweight skin-lesion classifiers frequently output poorly calibrated raw
            confidence scores—assigning high probabilities even to misclassified or out-of-domain
            inputs—while offering limited transparency into which image features influenced the
            prediction. Furthermore, naive random splitting of dermoscopic datasets risks lesion-level
            data leakage across training and evaluation partitions, inflating reported metrics.
          </p>
          <PageFooter num={pageNumberFor(idx, side)} align="left" />
        </div>
      );
    }

    if (idx === 3 && side === 'right') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Chapter II · Research Gap" align="right" />
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#0E7490]">
            Motivation
          </p>
          <h2 className="book-title mt-1 text-[28px] font-bold text-[#142024]">
            Research Gap
          </h2>
          <div className="my-4 h-px w-16 bg-[#C29A4B]" />
          <p className="book-dropcap text-[13.5px] leading-[1.88] text-[#2B2620]">
            Prior academic implementations often prioritize heavy multi-model ensembles without
            evaluating probability calibration, omit lesion-wise leakage checks, or display raw
            softmax outputs without explaining uncertainty. There is a clear need for an efficient,
            student-reproducible prototype that jointly integrates leak-free HAM10000 auditing,
            post-hoc Temperature Scaling, genuine Grad-CAM attribution, and artifact-verified
            evaluation within an accessible screening-support interface.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {['Leak-Free Splits', 'Temperature Scaling', 'Grad-CAM XAI'].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#C29A4B]/45 bg-[#C29A4B]/10 px-3 py-1 text-[10.5px] font-semibold text-[#664F1F]"
              >
                {tag}
              </span>
            ))}
          </div>
          <PageFooter num={pageNumberFor(idx, side)} align="right" />
        </div>
      );
    }

    if (idx === 4 && side === 'left') {
      return (
        <div className="flex h-full flex-col items-center justify-center text-center">
          <RunningHeader label="Chapter III · Front Plate" />
          <div className="my-auto space-y-4">
            <span className="book-title block text-[92px] font-bold leading-none text-[#0E7490]/18">
              III
            </span>
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#0E7490]">
              Approved Synopsis Charter
            </p>
            <h2 className="book-title text-[28px] font-bold text-[#142024]">
              Formal Project Objectives
            </h2>
            <p className="mx-auto max-w-[28ch] text-[12.5px] italic leading-relaxed text-[#5B5449]">
              Preserved verbatim from the approved Milestone 1B Project Synopsis.
            </p>
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#C29A4B]/50 bg-[#C29A4B]/10 text-[#9A752E]">
              <Award size={20} />
            </div>
          </div>
          <PageFooter num={pageNumberFor(idx, side)} align="left" />
        </div>
      );
    }

    if (idx === 4 && side === 'right') {
      const objectives = [
        {
          n: '01.',
          text: 'Prepare and preprocess a suitable dermoscopic skin-lesion dataset for reliable model training and evaluation.',
        },
        {
          n: '02.',
          text: 'Develop a lightweight deep-learning model for skin-lesion classification and generate Grad-CAM visual explanations.',
        },
        {
          n: '03.',
          text: 'Evaluate model performance and confidence reliability, and present predictions through a simple user interface with an appropriate medical disclaimer.',
        },
      ];
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Chapter III · Objectives" align="right" />
          <ol className="my-auto space-y-5">
            {objectives.map((obj) => (
              <li
                key={obj.n}
                className="flex gap-3.5 rounded-lg border border-[#D8CEBC] bg-[#FBF8F1] p-4 shadow-[0_6px_18px_-14px_rgba(20,32,36,0.28)]"
              >
                <span className="font-mono text-base font-bold text-[#0E7490] tabular-nums">
                  {obj.n}
                </span>
                <p className="text-[13px] leading-[1.7] text-[#23201B]">
                  {obj.text}
                </p>
              </li>
            ))}
          </ol>
          <PageFooter num={pageNumberFor(idx, side)} align="right" />
        </div>
      );
    }

    if (idx === 5 && side === 'left') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Chapter IV · Literature Survey (1–3)" />
          <p className="mb-3 text-[11px] italic leading-relaxed text-[#5B5449]">
            Published peer-reviewed findings below are strictly distinguished from this
            project’s own measured test-set results.
          </p>
          <div className="space-y-2.5">
            {LITERATURE_SURVEY.slice(0, 3).map((row) => (
              <article
                key={row.citation}
                className="rounded-md border border-[#D8CEBC] bg-[#FBF8F1] p-3"
              >
                <p className="text-[11.5px] font-bold text-[#142024]">
                  {row.citation}
                </p>
                <p className="mt-0.5 text-[10px] font-medium text-[#0E7490]">
                  {row.focus}
                </p>
                <p className="mt-1.5 text-[11px] leading-snug text-[#2E2A24]">
                  {row.finding}
                </p>
                <p className="mt-1 border-t border-[#E6DEC9] pt-1 text-[10.5px] italic leading-snug text-[#635B4E]">
                  Gap: {row.gap}
                </p>
              </article>
            ))}
          </div>
          <PageFooter num={pageNumberFor(idx, side)} align="left" />
        </div>
      );
    }

    if (idx === 5 && side === 'right') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Chapter IV · Literature Survey (4–5)" align="right" />
          <div className="space-y-3">
            {LITERATURE_SURVEY.slice(3).map((row) => (
              <article
                key={row.citation}
                className="rounded-md border border-[#D8CEBC] bg-[#FBF8F1] p-3.5"
              >
                <p className="text-[12px] font-bold text-[#142024]">
                  {row.citation}
                </p>
                <p className="mt-0.5 text-[10.5px] font-medium text-[#0E7490]">
                  {row.focus}
                </p>
                <p className="mt-2 text-[11.5px] leading-relaxed text-[#2E2A24]">
                  {row.finding}
                </p>
                <p className="mt-1.5 border-t border-[#E6DEC9] pt-1.5 text-[11px] italic leading-snug text-[#635B4E]">
                  Gap: {row.gap}
                </p>
              </article>
            ))}
            <div className="rounded-md border border-[#0E7490]/25 bg-[#0E7490]/[0.05] p-3.5 text-[11px] leading-relaxed text-[#2F464B]">
              <strong className="text-[#0E7490]">Note:</strong> This project’s own measured
              test-set benchmarks appear exclusively on the Model Evaluation Dashboard once
              experiment artifacts are generated.
            </div>
          </div>
          <PageFooter num={pageNumberFor(idx, side)} align="right" />
        </div>
      );
    }

    if (idx === 6 && side === 'left') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Chapter V · Methodology" />
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#0E7490]">
            Chapter V
          </p>
          <h2 className="book-title mt-1 text-[24px] font-bold text-[#142024]">
            System Architecture & Methodology
          </h2>
          <div className="my-3.5 h-px w-16 bg-[#C29A4B]" />
          <ul className="space-y-2.5 text-[12px] leading-[1.68] text-[#2B2620]">
            <li>
              <strong className="text-[#142024]">Dataset & Auditing:</strong> HAM10000
              downloaded reproducibly via{' '}
              <code className="rounded bg-[#EAE2D1] px-1 font-mono text-[10.5px]">
                kagglehub
              </code>
              , audited for corrupted files and exact duplicates, and partitioned using
              lesion-wise StratifiedGroupKFold (seed 42).
            </li>
            <li>
              <strong className="text-[#142024]">Classification & Imbalance:</strong>{' '}
              Lightweight pretrained EfficientNetB0 or MobileNetV2 trained with class-weighted
              cross-entropy or focal loss; untouched test split never artificially balanced.
            </li>
            <li>
              <strong className="text-[#142024]">Calibration & XAI:</strong> Independent
              validation-only Temperature Scaling and final-conv Grad-CAM shared across FastAPI,
              React, and preserved Streamlit prototypes.
            </li>
            <li>
              <strong className="text-[#142024]">Operational Persistence:</strong> SQLite
              stores non-image analysis metadata, sanitized error logs, and administrator
              configuration while keeping medical images strictly transient in memory.
            </li>
          </ul>
          <PageFooter num={pageNumberFor(idx, side)} align="left" />
        </div>
      );
    }

    if (idx === 6 && side === 'right') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Chapter V · Outcomes & Limits" align="right" />
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#0E7490]">
            Scope & Rigor
          </p>
          <h2 className="book-title mt-1 text-[24px] font-bold text-[#142024]">
            Expected Outcomes & Limitations
          </h2>
          <div className="my-3.5 h-px w-16 bg-[#C29A4B]" />
          <div className="space-y-3.5 text-[12.5px] leading-[1.74] text-[#2B2620]">
            <p>
              <strong className="text-[#142024]">Expected Outcomes:</strong> A reproducible,
              end-to-end academic prototype demonstrating measurable calibration improvement (ECE
              reduction via Temperature Scaling), genuine Grad-CAM visualizations, transparent
              per-class evaluation across all seven HAM10000 categories, and fast student-laptop
              inference.
            </p>
            <p>
              <strong className="text-[#142024]">Known Limitations:</strong> Performance is
              bounded by HAM10000 class imbalance (especially rare categories such as{' '}
              <code className="rounded bg-[#EAE2D1] px-1 font-mono text-[11px]">df</code> and{' '}
              <code className="rounded bg-[#EAE2D1] px-1 font-mono text-[11px]">vasc</code>) and
              demographic distribution; smartphone clinical photographs are out-of-domain relative
              to dermoscopy; pixel-level U-Net segmentation is not bundled without compatible lesion
              masks; and the system is strictly non-diagnostic.
            </p>
          </div>
          <PageFooter num={pageNumberFor(idx, side)} align="right" />
        </div>
      );
    }

    if (idx === 7 && side === 'left') {
      return (
        <div className="flex h-full flex-col">
          <RunningHeader label="Back Matter · References" />
          <div className="flex items-center gap-2 text-[#0E7490]">
            <ScrollText size={16} />
            <h2 className="book-title text-[24px] font-bold text-[#142024]">
              References
            </h2>
          </div>
          <div className="my-3 h-px w-16 bg-[#C29A4B]" />
          <ol className="list-decimal space-y-2 pl-4 text-[10.8px] leading-[1.58] text-[#2E2A24]">
            {REFERENCES.map((ref) => (
              <li key={ref}>{ref}</li>
            ))}
          </ol>
          <PageFooter num={pageNumberFor(idx, side)} align="left" />
        </div>
      );
    }

    return (
      <div className="flex h-full flex-col items-center justify-center text-center">
        <RunningHeader label="Colophon" align="right" />
        <div className="my-auto space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#C29A4B]/60 bg-[#C29A4B]/10 text-[#0E7490]">
            <Microscope size={26} strokeWidth={1.6} />
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#0E7490]">
            End of Research Monograph
          </p>
          <h3 className="book-title text-[24px] font-bold text-[#142024]">
            SKNN · Project Team 27
          </h3>
          <p className="mx-auto max-w-[30ch] text-[12px] leading-relaxed text-[#5B5449]">
            Maharaja Institute of Technology Mysore · Dept. of CSE (AI) · 5th Semester ·
            Academic Year 2026–2027.
          </p>
          <button
            type="button"
            onClick={() => goToSpread(0)}
            className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#0E7490]/35 bg-[#0E7490] px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0B5E75]"
          >
            <RotateCcw size={13} />
            Return to Cover
          </button>
        </div>
        <PageFooter num={pageNumberFor(idx, side)} align="right" />
      </div>
    );
  };

  const leftBaseSpread =
    turnDir === 'prev' && pendingSpread !== null ? pendingSpread : spread;
  const rightBaseSpread =
    turnDir === 'next' && pendingSpread !== null ? pendingSpread : spread;

  const isClosedCover = spread === 0 && !isTurning;

  return (
    <main className="book-desk relative min-h-screen w-full overflow-x-clip px-3 py-8 sm:px-6 lg:px-10">
      <style>{`
        .book-desk {
          background:
            radial-gradient(ellipse at 50% 18%, rgba(212, 176, 106, 0.14), transparent 46%),
            radial-gradient(circle at 15% 80%, rgba(14, 116, 144, 0.16), transparent 40%),
            linear-gradient(180deg, #061318 0%, #0A1D24 52%, #051015 100%);
        }

        .book-title,
        .book-serif-num {
          font-family: "Playfair Display", "Instrument Serif", Georgia, "Times New Roman", serif;
        }

        .book-paper {
          background:
            radial-gradient(ellipse at center, rgba(255,255,255,0.45), transparent 72%),
            linear-gradient(180deg, #FCF8F0 0%, #F4EDE0 100%);
          color: #1F1B16;
        }

        .book-paper-left {
          box-shadow:
            inset -26px 0 38px -18px rgba(45, 36, 22, 0.24),
            inset 2px 0 0 rgba(255, 255, 255, 0.8);
        }

        .book-paper-right {
          box-shadow:
            inset 26px 0 38px -18px rgba(45, 36, 22, 0.24),
            inset -2px 0 0 rgba(255, 255, 255, 0.8);
        }

        .book-dropcap::first-letter {
          float: left;
          font-family: "Playfair Display", Georgia, serif;
          font-size: 3.1rem;
          line-height: 0.85;
          font-weight: 700;
          padding-right: 0.45rem;
          padding-top: 0.12rem;
          color: #0E7490;
        }

        @keyframes book-flip-next {
          0% {
            transform: rotateY(0deg);
            box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.28);
          }
          50% {
            transform: rotateY(-90deg);
            box-shadow: -28px 24px 60px -12px rgba(0, 0, 0, 0.48);
          }
          100% {
            transform: rotateY(-180deg);
            box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.2);
          }
        }

        @keyframes book-flip-prev {
          0% {
            transform: rotateY(0deg);
            box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.28);
          }
          50% {
            transform: rotateY(90deg);
            box-shadow: 28px 24px 60px -12px rgba(0, 0, 0, 0.48);
          }
          100% {
            transform: rotateY(180deg);
            box-shadow: 0 18px 40px -16px rgba(0, 0, 0, 0.2);
          }
        }

        .book-leaf-next {
          transform-origin: left center;
          transform-style: preserve-3d;
          animation: book-flip-next ${TURN_DURATION_MS}ms cubic-bezier(0.64, 0.04, 0.32, 1) forwards;
        }

        .book-leaf-prev {
          transform-origin: right center;
          transform-style: preserve-3d;
          animation: book-flip-prev ${TURN_DURATION_MS}ms cubic-bezier(0.64, 0.04, 0.32, 1) forwards;
        }

        .book-face {
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }

        .book-face-back {
          transform: rotateY(180deg);
        }

        @keyframes book-mote {
          0%, 100% { transform: translateY(0px) translateX(0px); opacity: 0.22; }
          50% { transform: translateY(-18px) translateX(8px); opacity: 0.65; }
        }
        .book-mote {
          animation: book-mote 7s ease-in-out infinite;
        }

        @keyframes book-mobile-in {
          from { opacity: 0; transform: translateX(18px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .book-mobile-in {
          animation: book-mobile-in 0.42s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @keyframes book-foil {
          0% { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        .book-gold-foil {
          background: linear-gradient(110deg, #B9924A 0%, #F5DCA2 40%, #C9A052 60%, #9E7835 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: book-foil 7s linear infinite;
        }

        .book-disclaimer-dark {
          filter: invert(0.92) hue-rotate(180deg);
          opacity: 0.86;
        }

        @media (prefers-reduced-motion: reduce) {
          .book-desk *,
          .book-desk *::before,
          .book-desk *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        {[
          { left: '14%', top: '22%', d: '0s' },
          { left: '28%', top: '65%', d: '1.8s' },
          { left: '72%', top: '18%', d: '0.9s' },
          { left: '84%', top: '58%', d: '2.6s' },
          { left: '52%', top: '12%', d: '3.2s' },
        ].map((m, i) => (
          <span
            key={i}
            className="book-mote absolute h-1.5 w-1.5 rounded-full bg-[#F5DCA2]/45 blur-[1px]"
            style={{ left: m.left, top: m.top, animationDelay: m.d }}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto max-w-[1260px] space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4B06A]/35 bg-[#D4B06A]/10 text-[#E9C985]">
              <BookOpen size={19} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D4B06A]">
                Academic Research Dossier
              </p>
              <h1 className="book-title text-lg font-semibold text-[#F7F1E3] sm:text-xl">
                Interactive Research Monograph · Team 27
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-300/80">
            <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 sm:inline-flex">
              Use ← / → keys or click page edges
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4B06A]/30 bg-[#D4B06A]/10 px-3 py-1.5 font-mono text-[10.5px] font-bold text-[#F0D395]">
              <Bookmark size={11} />
              {CHAPTERS[spread].label} · {spread + 1}/{TOTAL_SPREADS}
            </span>
          </div>
        </div>

        {isClosedCover ? (
          <div className="flex justify-center py-4 sm:py-6">
            <div
              onClick={nextSpread}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  nextSpread();
                }
              }}
              className="group relative flex min-h-[540px] w-full max-w-[460px] cursor-pointer flex-col justify-between overflow-hidden rounded-l-[6px] rounded-r-[22px] border border-[#D4B06A]/45 bg-gradient-to-br from-[#062C34] via-[#073A43] to-[#041D24] p-8 shadow-[-14px_26px_70px_rgba(0,0,0,0.72),inset_12px_0_24px_-8px_rgba(0,0,0,0.55)] transition-transform duration-500 hover:-translate-y-2 sm:min-h-[600px] sm:p-11"
            >
              <div className="pointer-events-none absolute inset-y-0 left-5 w-px bg-black/45 shadow-[1px_0_0_rgba(255,255,255,0.12)]" />
              <div className="pointer-events-none absolute inset-5 left-8 rounded-[10px] border border-[#D4B06A]/35" />
              <div className="pointer-events-none absolute right-10 top-0 h-14 w-5 bg-gradient-to-b from-[#9E2A2B] to-[#6E1A1B] shadow-md" />

              <div className="relative pl-5 pt-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#D4B06A]">
                  Milestone 1B Official Synopsis
                </p>
                <p className="mt-1.5 text-[11px] tracking-wide text-[#CFE4E2]/75">
                  Academic Year 2026–2027
                </p>
              </div>

              <div className="relative my-auto pl-5 text-left">
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4B06A]/50 bg-[#D4B06A]/10 text-[#EED08E]">
                  <Microscope size={28} strokeWidth={1.4} />
                </div>
                <h2 className="book-title book-gold-foil text-[34px] font-bold leading-[1.08] sm:text-[42px]">
                  Calibrated AI Skin Lesion Diagnosis System
                </h2>
                <div className="my-5 h-px w-20 bg-[#D4B06A]/60" />
                <p className="text-[12.5px] leading-relaxed text-[#D8EAE8]/85">
                  Maharaja Institute of Technology Mysore
                  <br />
                  Dept. of CSE (Artificial Intelligence) · 5th Semester
                </p>
                <p className="mt-3 text-[11.5px] font-semibold tracking-wide text-[#EED08E]">
                  Team 27 · Srujan Bharadwaj S &amp; Vikas H Y
                </p>
              </div>

              <div className="relative flex items-center justify-between pb-2 pl-5">
                <span className="text-[10px] uppercase tracking-[0.22em] text-[#D4B06A]/80">
                  Guide: Prof. Saritha D
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4B06A]/50 bg-[#D4B06A]/15 px-4 py-2 text-[11px] font-bold text-[#F5DFA8] transition group-hover:bg-[#D4B06A] group-hover:text-[#041D24]">
                  Open Book
                  <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="hidden lg:block" style={{ perspective: '2600px' }}>
              <div className="relative mx-auto rounded-[20px] border border-[#2B4249] bg-[#072B33] p-4 shadow-[0_38px_90px_-20px_rgba(0,0,0,0.85)]">
                <div className="pointer-events-none absolute -bottom-1 left-6 right-6 h-2 rounded-b-xl border-x border-b border-[#C5B89E]/50 bg-[#E8DFCE]" />

                <div className="pointer-events-none absolute left-1/2 top-0 z-30 h-16 w-4 -translate-x-1/2 bg-gradient-to-b from-[#9E2A2B] to-[#6E1A1B] shadow-md">
                  <div className="absolute -bottom-2 left-0 h-0 w-0 border-l-[8px] border-r-[8px] border-t-[8px] border-l-transparent border-r-transparent border-t-[#6E1A1B]" />
                </div>

                <div className="relative grid h-[600px] grid-cols-2 rounded-[10px] bg-[#E8DFCE]">
                  <div className="book-paper book-paper-left relative h-full overflow-hidden rounded-l-[8px] p-9">
                    {renderPage(leftBaseSpread, 'left')}
                    {spread > 0 && (
                      <button
                        type="button"
                        onClick={prevSpread}
                        aria-label="Turn to previous page"
                        className="group absolute inset-y-0 left-0 w-16 cursor-pointer focus-visible:outline-none"
                      >
                        <span className="absolute bottom-4 left-4 inline-flex items-center gap-1 rounded-full bg-[#142024]/0 px-2.5 py-1 text-[10px] font-semibold text-[#5B5449] opacity-0 transition group-hover:bg-[#142024]/8 group-hover:opacity-100">
                          <ChevronLeft size={13} /> Prev
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="book-paper book-paper-right relative h-full overflow-hidden rounded-r-[8px] p-9">
                    {renderPage(rightBaseSpread, 'right')}
                    {spread < TOTAL_SPREADS - 1 && (
                      <button
                        type="button"
                        onClick={nextSpread}
                        aria-label="Turn to next page"
                        className="group absolute inset-y-0 right-0 w-16 cursor-pointer focus-visible:outline-none"
                      >
                        <span className="absolute bottom-4 right-4 inline-flex items-center gap-1 rounded-full bg-[#142024]/0 px-2.5 py-1 text-[10px] font-semibold text-[#5B5449] opacity-0 transition group-hover:bg-[#142024]/8 group-hover:opacity-100">
                          Next <ChevronRight size={13} />
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#2A2013]/28 to-transparent" />

                  {turnDir === 'next' && pendingSpread !== null && (
                    <div className="book-leaf-next pointer-events-none absolute inset-y-0 left-1/2 z-30 w-1/2">
                      <div className="book-face book-paper book-paper-right absolute inset-0 overflow-hidden rounded-r-[8px] p-9">
                        {renderPage(spread, 'right')}
                      </div>
                      <div className="book-face book-face-back book-paper book-paper-left absolute inset-0 overflow-hidden rounded-l-[8px] p-9">
                        {renderPage(pendingSpread, 'left')}
                      </div>
                    </div>
                  )}

                  {turnDir === 'prev' && pendingSpread !== null && (
                    <div className="book-leaf-prev pointer-events-none absolute inset-y-0 right-1/2 z-30 w-1/2">
                      <div className="book-face book-paper book-paper-left absolute inset-0 overflow-hidden rounded-l-[8px] p-9">
                        {renderPage(spread, 'left')}
                      </div>
                      <div className="book-face book-face-back book-paper book-paper-right absolute inset-0 overflow-hidden rounded-r-[8px] p-9">
                        {renderPage(pendingSpread, 'right')}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:hidden">
              <div
                key={`mob-${spread}`}
                className="book-mobile-in space-y-4 rounded-[18px] border border-[#2B4249] bg-[#072B33] p-3 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)]"
              >
                <div className="book-paper rounded-[12px] p-6">
                  {renderPage(spread, 'left')}
                </div>
                <div className="book-paper rounded-[12px] p-6">
                  {renderPage(spread, 'right')}
                </div>
              </div>
            </div>
          </>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={prevSpread}
              disabled={spread === 0 || isTurning}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:border-[#D4B06A]/55 hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft size={15} />
              Previous Page
            </button>

            <span className="font-mono text-xs font-bold tracking-widest text-[#EED08E]">
              {spread === 0
                ? 'COVER'
                : `${CHAPTERS[spread].label.toUpperCase()} · ${spread}/${TOTAL_SPREADS - 1}`}
            </span>

            <button
              type="button"
              onClick={nextSpread}
              disabled={spread === TOTAL_SPREADS - 1 || isTurning}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-r from-[#D4B06A] to-[#B9924A] px-5 py-2 text-xs font-extrabold text-[#061A20] shadow-[0_10px_28px_-10px_rgba(212,176,106,0.5)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35"
            >
              {spread === 0 ? 'Open Monograph' : 'Turn Page'}
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {CHAPTERS.map((ch) => {
              const active = spread === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => goToSpread(ch.id)}
                  disabled={isTurning}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? 'border-[#D4B06A] bg-[#D4B06A]/20 text-[#F7E0A8] shadow-[0_0_20px_rgba(212,176,106,0.25)]'
                      : 'border-white/10 bg-white/[0.03] text-slate-300/80 hover:border-white/25 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {active && <Sparkles size={10} className="text-[#F0D395]" />}
                  {ch.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="book-disclaimer-dark overflow-hidden rounded-2xl">
          <DisclaimerBanner />
        </div>
      </div>
    </main>
  );
}