import {
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  ChevronDown,
  Fingerprint,
  Layers,
  Menu,
  Microscope,
  Orbit,
  ScanLine,
  Sparkles,
  Target,
  Waves,
  X,
} from 'lucide-react';

import { DisclaimerBanner } from '../components/DisclaimerBanner';
import { fetchModelInfo } from '../lib/api';
import type { ModelInfoResponse, RouteId } from '../types/api';

interface HomePageProps {
  onNavigate: (route: RouteId) => void;
}

type SceneMode = 'lattice' | 'thermal' | 'neural' | 'explode';
type TerrainMode = 'mesh' | 'thermal' | 'contour';

const HERO_IMAGE_PATH =
  '/src/assets/images/dermatoscope_optics_hero_1796460634710.jpg';

const NAV_ITEMS: { label: string; route: RouteId }[] = [
  { label: 'Lab', route: 'home' },
  { label: 'Analyse', route: 'analyze' },
  { label: 'Evaluation', route: 'evaluation' },
  { label: 'Research', route: 'research' },
];

const MODEL_BENCHMARKS = [
  {
    name: 'EfficientNetB0',
    short: 'EffB0',
    role: 'Individual CNN architecture',
    acc: '81.19%',
    f1: '72.83%',
    auc: '96.53%',
    width: 81.19,
    color: '#2AF5D0',
    glow: 'rgba(42, 245, 208, 0.22)',
    date: '04/12/2026',
    selected: false,
  },
  {
    name: 'MobileNetV2',
    short: 'MNetV2',
    role: 'Lightweight CNN architecture',
    acc: '83.08%',
    f1: '67.88%',
    auc: '96.29%',
    width: 83.08,
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.22)',
    date: '05/12/2026',
    selected: false,
  },
  {
    name: 'MobileNetV3-Large',
    short: 'MNetV3',
    role: 'Lightweight CNN architecture',
    acc: '83.13%',
    f1: '69.18%',
    auc: '95.91%',
    width: 83.13,
    color: '#A78BFA',
    glow: 'rgba(167, 139, 250, 0.22)',
    date: '05/12/2026',
    selected: false,
  },
  {
    name: 'Three-Model Ensemble',
    short: 'VOTE',
    role: 'Soft voting · Selected Model',
    acc: '85.28%',
    f1: '73.95%',
    auc: '97.31%',
    width: 85.28,
    color: '#5EEAD4',
    glow: 'rgba(94, 234, 212, 0.3)',
    date: '05/12/2026',
    selected: true,
  },
];

const SCENE_EXPLANATIONS: Record<
  SceneMode,
  { title: string; desc: string }
> = {
  lattice: {
    title: 'Feature Sampling Space',
    desc: 'Spherical nodes represent spatial texture & pigment regions extracted from a dermoscopic image.',
  },
  thermal: {
    title: 'Grad-CAM Attention Concept',
    desc: 'Warmer regions illustrate higher saliency focus guiding the prediction (schematic preview).',
  },
  neural: {
    title: 'Soft-Voting Feature Graph',
    desc: 'Links depict shared representations fused across EfficientNetB0, MobileNetV2, and MobileNetV3-Large.',
  },
  explode: {
    title: '3-Backbone Decomposition',
    desc: 'Separates the input representation from the EfficientNetB0, MobileNetV2, and MobileNetV3-Large rings.',
  },
};

const TERRAIN_EXPLANATIONS: Record<TerrainMode, string> = {
  mesh: 'Height maps normalized Grad-CAM attention weight across spatial patches (illustrative schematic).',
  thermal: 'Projects low → high activation intensity onto a blue → teal → amber → red heatmap scale.',
  contour: 'Iso-level bands highlight equal-importance attention boundaries around the focus peak.',
};

const PIPELINE_LAYERS = [
  {
    id: '01',
    title: 'Dermoscopic Input',
    subtitle: 'Acquisition Layer',
    description:
      'Your dermoscopic image enters the workspace privately, framed for high-resolution structural inspection and immediate feature extraction.',
    tag: 'Upload',
    accent: '#2AF5D0',
    icon: ScanLine,
  },
  {
    id: '02',
    title: 'Soft-Voting Ensemble',
    subtitle: 'EffNetB0 + MNetV2 + MNetV3-L',
    description:
      'EfficientNetB0, MobileNetV2, and MobileNetV3-Large run in parallel and combine class probabilities through soft voting (85.28% test accuracy).',
    tag: 'Analyse',
    accent: '#38BDF8',
    icon: BrainCircuit,
  },
  {
    id: '03',
    title: 'Grad-CAM & Calibration',
    subtitle: 'Explainability Layer',
    description:
      'Inspect saliency overlays that reveal influential lesion regions paired with calibrated probabilities for transparent academic review.',
    tag: 'Explore',
    accent: '#A78BFA',
    icon: Layers,
  },
];

/* =========================================================================
   3D MODEL #1: MULTI-MODEL FEATURE & ATTENTION SPHERE
   Sphere = Dermoscopic feature space
   3 Rings = EfficientNetB0 (teal), MobileNetV2 (sky), MobileNetV3-Large (violet)
========================================================================= */
function Dermoscopy3DGlobe({ mode }: { mode: SceneMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<SceneMode>(mode);
  const pointerRef = useRef({
    x: 0,
    y: 0,
    px: 0.5,
    py: 0.5,
    inside: false,
  });

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const NODE_COUNT = 340;
    const baseNodes = Array.from({ length: NODE_COUNT }, (_, i) => {
      const y = 1 - (i / (NODE_COUNT - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = Math.PI * (3 - Math.sqrt(5)) * i;
      const phi = Math.acos(Math.max(-1, Math.min(1, y)));
      const organic =
        1 +
        0.045 * Math.sin(phi * 5) * Math.cos(theta * 4) +
        0.028 * Math.cos(phi * 7 + theta * 3);
      const nx = Math.cos(theta) * r;
      const ny = y;
      const nz = Math.sin(theta) * r;
      const hotspot = Math.max(
        0,
        1 - Math.hypot(nx - 0.28, ny + 0.18, nz - 0.92) * 1.15,
      );
      return { nx, ny, nz, organic, hotspot, seed: i * 0.37 };
    });

    const edges: [number, number][] = [];
    for (let i = 0; i < NODE_COUNT; i++) {
      let linked = 0;
      for (let j = i + 1; j < NODE_COUNT && linked < 3; j++) {
        const dx = baseNodes[i].nx - baseNodes[j].nx;
        const dy = baseNodes[i].ny - baseNodes[j].ny;
        const dz = baseNodes[i].nz - baseNodes[j].nz;
        if (dx * dx + dy * dy + dz * dz < 0.055) {
          edges.push([i, j]);
          linked++;
        }
      }
    }

    const ambient = Array.from({ length: 72 }, (_, i) => {
      const a = Math.random() * Math.PI * 2;
      const b = Math.acos(2 * Math.random() - 1);
      const dist = 1.55 + Math.random() * 0.95;
      return {
        x: Math.sin(b) * Math.cos(a) * dist,
        y: Math.cos(b) * dist,
        z: Math.sin(b) * Math.sin(a) * dist,
        size: 0.9 + Math.random() * 2.1,
        speed: 0.4 + Math.random() * 0.8,
        phase: i * 0.7,
      };
    });

    // Ring 1 = EfficientNetB0 | Ring 2 = MobileNetV2 | Ring 3 = MobileNetV3-Large
    const rings = [
      { radius: 1.38, tiltX: 0.48, tiltZ: 0.25, speed: 0.48, color: '#2AF5D0', count: 84 },
      { radius: 1.54, tiltX: -0.62, tiltZ: 0.78, speed: -0.34, color: '#38BDF8', count: 90 },
      { radius: 1.68, tiltX: 1.05, tiltZ: -0.45, speed: 0.26, color: '#A78BFA', count: 96 },
    ];

    let time = 0;
    let rotY = 0;
    let rotX = 0.22;
    let explodeAmt = 0;
    let thermalAmt = 0;
    let neuralAmt = 0;
    let hoverAmt = 0;

    const rot3D = (x: number, y: number, z: number, rx: number, ry: number) => {
      const cy = Math.cos(ry);
      const sy = Math.sin(ry);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const cx = Math.cos(rx);
      const sx = Math.sin(rx);
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      return { x: x1, y: y2, z: z2 };
    };

    const draw = () => {
      if (!width || !height) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const m = modeRef.current;
      const ptr = pointerRef.current;
      const speedFactor = reduceMotion ? 0.1 : 1;

      time += 0.014 * speedFactor;

      const tExplode = m === 'explode' ? 1 : 0;
      const tThermal = m === 'thermal' ? 1 : 0;
      const tNeural = m === 'neural' ? 1 : 0;
      const tHover = ptr.inside ? 1 : 0;

      explodeAmt += (tExplode - explodeAmt) * 0.065;
      thermalAmt += (tThermal - thermalAmt) * 0.065;
      neuralAmt += (tNeural - neuralAmt) * 0.065;
      hoverAmt += (tHover - hoverAmt) * 0.07;

      const autoRot = time * 0.42;
      const targetRotY = autoRot + (ptr.inside ? ptr.x * 1.15 : 0);
      const targetRotX = 0.22 + (ptr.inside ? ptr.y * 0.72 : Math.sin(time * 0.4) * 0.08);
      rotY += (targetRotY - rotY) * 0.055;
      rotX += (targetRotX - rotX) * 0.055;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const baseScale = Math.min(width, height) * 0.285;
      const fov = 4.2;

      const coreGlow = ctx.createRadialGradient(
        cx + ptr.x * 26 * hoverAmt,
        cy + ptr.y * 22 * hoverAmt,
        baseScale * 0.08,
        cx,
        cy,
        baseScale * (1.85 + explodeAmt * 0.35),
      );
      if (thermalAmt > 0.35) {
        coreGlow.addColorStop(0, `rgba(255, 138, 61, ${0.42 * thermalAmt + 0.12})`);
        coreGlow.addColorStop(0.28, `rgba(244, 63, 94, ${0.22 * thermalAmt})`);
        coreGlow.addColorStop(0.55, 'rgba(42, 245, 208, 0.14)');
        coreGlow.addColorStop(1, 'rgba(3, 11, 15, 0)');
      } else {
        coreGlow.addColorStop(0, `rgba(42, 245, 208, ${0.28 + hoverAmt * 0.14})`);
        coreGlow.addColorStop(0.35, `rgba(14, 165, 233, ${0.16 + neuralAmt * 0.08})`);
        coreGlow.addColorStop(0.68, 'rgba(99, 102, 241, 0.07)');
        coreGlow.addColorStop(1, 'rgba(3, 11, 15, 0)');
      }
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, width, height);

      for (const p of ambient) {
        const pr = rot3D(
          p.x + Math.sin(time * p.speed + p.phase) * 0.06,
          p.y + Math.cos(time * p.speed * 0.8 + p.phase) * 0.06,
          p.z,
          rotX * 0.45,
          rotY * 0.45 + time * 0.08,
        );
        const depth = fov / (fov + pr.z);
        const sx = cx + pr.x * baseScale * depth;
        const sy = cy + pr.y * baseScale * depth;
        const alpha = Math.max(0.08, Math.min(0.65, (pr.z + 2.4) / 4.2));
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * depth, 0, Math.PI * 2);
        ctx.fillStyle =
          thermalAmt > 0.5
            ? `rgba(253, 186, 116, ${alpha * 0.7})`
            : `rgba(94, 234, 212, ${alpha * 0.7})`;
        ctx.fill();
      }

      const sphereR = baseScale * (0.98 + Math.sin(time * 1.4) * 0.015);
      const glassGrad = ctx.createRadialGradient(
        cx - sphereR * 0.32,
        cy - sphereR * 0.34,
        sphereR * 0.05,
        cx,
        cy,
        sphereR,
      );
      glassGrad.addColorStop(0, thermalAmt > 0.4 ? 'rgba(255, 224, 178, 0.14)' : 'rgba(186, 255, 245, 0.13)');
      glassGrad.addColorStop(0.55, thermalAmt > 0.4 ? 'rgba(234, 88, 12, 0.08)' : 'rgba(6, 78, 92, 0.12)');
      glassGrad.addColorStop(1, 'rgba(3, 14, 20, 0.02)');
      ctx.beginPath();
      ctx.arc(cx, cy, sphereR * (1 - explodeAmt * 0.15), 0, Math.PI * 2);
      ctx.fillStyle = glassGrad;
      ctx.fill();

      rings.forEach((ring, rIdx) => {
        const rr = ring.radius + explodeAmt * (0.28 + rIdx * 0.12);
        const pts: { x: number; y: number; z: number }[] = [];
        for (let i = 0; i <= ring.count; i++) {
          const a = (i / ring.count) * Math.PI * 2 + time * ring.speed;
          const x0 = Math.cos(a) * rr;
          const z0 = Math.sin(a) * rr;
          const y1 = -z0 * Math.sin(ring.tiltX);
          const z1 = z0 * Math.cos(ring.tiltX);
          const x2 = x0 * Math.cos(ring.tiltZ) - y1 * Math.sin(ring.tiltZ);
          const y2 = x0 * Math.sin(ring.tiltZ) + y1 * Math.cos(ring.tiltZ);
          const p = rot3D(x2, y2, z1, rotX, rotY);
          const depth = fov / (fov + p.z);
          pts.push({
            x: cx + p.x * baseScale * depth,
            y: cy + p.y * baseScale * depth,
            z: p.z,
          });
        }

        for (let i = 0; i < pts.length - 1; i++) {
          const p1 = pts[i];
          const p2 = pts[i + 1];
          const alpha = Math.max(0.08, Math.min(0.72, 0.42 - (p1.z + p2.z) * 0.15));
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = ring.color;
          ctx.globalAlpha = alpha * (0.55 + hoverAmt * 0.35 + neuralAmt * 0.25);
          ctx.lineWidth = p1.z < 0 ? 1.7 : 0.8;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        for (let s = 0; s < 2; s++) {
          const idx = Math.floor(
            (((time * 22 * Math.abs(ring.speed) + s * ring.count * 0.5) %
              ring.count) +
              ring.count) %
              ring.count,
          );
          const sat = pts[idx];
          if (!sat) continue;
          const halo = ctx.createRadialGradient(sat.x, sat.y, 0, sat.x, sat.y, 13);
          halo.addColorStop(0, ring.color);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.globalAlpha = sat.z < 0 ? 0.9 : 0.45;
          ctx.beginPath();
          ctx.arc(sat.x, sat.y, 13, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(sat.x, sat.y, sat.z < 0 ? 2.6 : 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      });

      const projected = baseNodes.map((node) => {
        const wave =
          Math.sin(time * 2.1 + node.seed) * 0.018 +
          explodeAmt * (0.34 + 0.16 * Math.sin(node.seed * 3));
        const r = node.organic + wave;
        const p = rot3D(
          node.nx * r,
          node.ny * r,
          node.nz * r,
          rotX,
          rotY,
        );
        const depth = fov / (fov + p.z);
        let sx = cx + p.x * baseScale * depth;
        let sy = cy + p.y * baseScale * depth;

        let proximity = 0;
        if (hoverAmt > 0.02) {
          const mx = ptr.px * width;
          const my = ptr.py * height;
          const dx = sx - mx;
          const dy = sy - my;
          const dist = Math.hypot(dx, dy);
          const influence = 115;
          if (dist < influence && dist > 0.1) {
            const f = (1 - dist / influence) * hoverAmt;
            proximity = f;
            sx += (dx / dist) * f * 18;
            sy += (dy / dist) * f * 18;
          }
        }

        return { sx, sy, z: p.z, depth, hotspot: node.hotspot, proximity };
      });

      const edgeOpacityBase = 0.09 + neuralAmt * 0.28 + hoverAmt * 0.06;
      ctx.lineWidth = 0.8 + neuralAmt * 0.5;
      for (const [a, b] of edges) {
        const pa = projected[a];
        const pb = projected[b];
        if (pa.z > 0.45 && pb.z > 0.45 && neuralAmt < 0.2) continue;
        const avgZ = (pa.z + pb.z) * 0.5;
        const alpha =
          edgeOpacityBase * Math.max(0.12, Math.min(1, 0.72 - avgZ * 0.5));
        if (alpha < 0.025) continue;
        const boost = Math.max(pa.proximity, pb.proximity);
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
        if (thermalAmt > 0.4) {
          const hot = (pa.hotspot + pb.hotspot) * 0.5;
          ctx.strokeStyle =
            hot > 0.4
              ? `rgba(251, 146, 60, ${alpha * 1.8 + boost * 0.4})`
              : `rgba(56, 189, 248, ${alpha})`;
        } else {
          ctx.strokeStyle = `rgba(42, 245, 208, ${alpha + boost * 0.35})`;
        }
        ctx.stroke();
      }

      const sorted = projected
        .map((p, idx) => ({ ...p, idx }))
        .sort((a, b) => b.z - a.z);

      for (const p of sorted) {
        const front = Math.max(0, Math.min(1, 0.62 - p.z * 0.52));
        const rad = (1.1 + front * 2.1 + p.proximity * 2.3) * p.depth;
        const alpha = 0.16 + front * 0.76 + p.proximity * 0.3;

        let color = `rgba(94, 234, 212, ${Math.min(1, alpha)})`;
        if (thermalAmt > 0.2) {
          if (p.hotspot > 0.55) {
            color = `rgba(255, 94, 77, ${Math.min(1, alpha + 0.15)})`;
          } else if (p.hotspot > 0.28) {
            color = `rgba(251, 191, 36, ${Math.min(1, alpha + 0.08)})`;
          } else {
            color = `rgba(56, 189, 248, ${Math.min(1, alpha * 0.9)})`;
          }
        } else if (p.proximity > 0.25) {
          color = `rgba(255, 255, 255, ${Math.min(1, alpha + 0.2)})`;
        } else if (neuralAmt > 0.4 && p.idx % 5 === 0) {
          color = `rgba(167, 139, 250, ${Math.min(1, alpha + 0.1)})`;
        }

        ctx.beginPath();
        ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        if (p.proximity > 0.45 || (thermalAmt > 0.6 && p.hotspot > 0.65)) {
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, rad * 2.8, 0, Math.PI * 2);
          ctx.fillStyle =
            thermalAmt > 0.6
              ? 'rgba(251, 146, 60, 0.2)'
              : 'rgba(42, 245, 208, 0.22)';
          ctx.fill();
        }
      }

      const innerPulse = 1 + Math.sin(time * 2.6) * 0.08;
      ctx.beginPath();
      ctx.arc(cx, cy, baseScale * 0.24 * innerPulse, 0, Math.PI * 2);
      ctx.strokeStyle =
        thermalAmt > 0.4
          ? 'rgba(251, 146, 60, 0.45)'
          : 'rgba(42, 245, 208, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      rafId = requestAnimationFrame(draw);
    };

    const handleMove = (e: globalThis.MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      pointerRef.current = {
        x: (px - 0.5) * 2,
        y: (py - 0.5) * 2,
        px,
        py,
        inside: true,
      };
    };

    const handleLeave = () => {
      pointerRef.current.inside = false;
    };

    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('mouseleave', handleLeave);

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('mousemove', handleMove);
      canvas.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Conceptual 3D visualization of dermoscopic feature space with rings for EfficientNetB0, MobileNetV2, and MobileNetV3-Large"
    />
  );
}

/* =========================================================================
   3D MODEL #2: GRAD-CAM ACTIVATION LANDSCAPE (2D Heatmap → 3D Elevation)
========================================================================= */
function LesionTopography3D({ mode }: { mode: TerrainMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<TerrainMode>(mode);
  const ptrRef = useRef({ x: 0, y: 0, inside: false });

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const GRID = 26;
    let time = 0;
    let tiltY = 0;
    let tiltX = 0.62;
    let hover = 0;
    let thermal = 0;
    let contour = 0;

    const project = (x: number, y: number, z: number, rx: number, ry: number) => {
      const cy = Math.cos(ry);
      const sy = Math.sin(ry);
      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const cx = Math.cos(rx);
      const sx = Math.sin(rx);
      const y2 = y * cx - z1 * sx;
      const z2 = y * sx + z1 * cx;
      const fov = 4.0;
      const depth = fov / (fov + z2);
      return {
        sx: width * 0.5 + x1 * Math.min(width, height) * 0.44 * depth,
        sy: height * 0.56 + y2 * Math.min(width, height) * 0.44 * depth,
        depth,
      };
    };

    const draw = () => {
      if (!width || !height) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const m = modeRef.current;
      const p = ptrRef.current;
      time += 0.02 * (reduceMotion ? 0.1 : 1);

      hover += ((p.inside ? 1 : 0) - hover) * 0.07;
      thermal += ((m === 'thermal' ? 1 : 0) - thermal) * 0.07;
      contour += ((m === 'contour' ? 1 : 0) - contour) * 0.07;

      const targetY = Math.sin(time * 0.25) * 0.25 + (p.inside ? p.x * 0.55 : 0);
      const targetX = 0.68 + (p.inside ? p.y * 0.28 : 0);
      tiltY += (targetY - tiltY) * 0.055;
      tiltX += (targetX - tiltX) * 0.055;

      ctx.clearRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(
        width * 0.5 + p.x * 40 * hover,
        height * 0.5 + p.y * 20 * hover,
        12,
        width * 0.5,
        height * 0.52,
        Math.min(width, height) * 0.55,
      );
      if (thermal > 0.4) {
        glow.addColorStop(0, 'rgba(251, 146, 60, 0.26)');
        glow.addColorStop(0.45, 'rgba(244, 63, 94, 0.12)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        glow.addColorStop(0, 'rgba(42, 245, 208, 0.22)');
        glow.addColorStop(0.5, 'rgba(56, 189, 248, 0.10)');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const pts: { sx: number; sy: number; h: number; depth: number }[][] = [];
      for (let i = 0; i < GRID; i++) {
        const row: { sx: number; sy: number; h: number; depth: number }[] = [];
        const gz = (i / (GRID - 1) - 0.5) * 2;
        for (let j = 0; j < GRID; j++) {
          const gx = (j / (GRID - 1) - 0.5) * 2;
          const dCenter = Math.hypot(gx * 1.05, gz * 0.95);
          const peak = Math.exp(-dCenter * dCenter * 3.1) * 0.58;
          const dSecondary = Math.hypot(gx - 0.36, gz + 0.24);
          const secondary = Math.exp(-dSecondary * dSecondary * 6.5) * 0.22;
          const ripple =
            Math.sin(dCenter * 8.5 - time * 1.8) * 0.032 * Math.exp(-dCenter * 0.9);
          const cursorDist = Math.hypot(gx - p.x * 0.85, gz - p.y * 0.85);
          const hoverPeak =
            Math.exp(-cursorDist * cursorDist * 5.2) * 0.24 * hover;

          const h = peak + secondary + ripple + hoverPeak;
          const pr = project(gx, -h + 0.15, gz, tiltX, tiltY);
          row.push({ sx: pr.sx, sy: pr.sy, h, depth: pr.depth });
        }
        pts.push(row);
      }

      const colorForHeight = (h: number, alpha: number) => {
        const t = Math.max(0, Math.min(1, h / 0.72));
        if (thermal > 0.45) {
          if (t > 0.68) return `rgba(255, 99, 71, ${alpha})`;
          if (t > 0.42) return `rgba(251, 191, 36, ${alpha})`;
          if (t > 0.2) return `rgba(42, 245, 208, ${alpha * 0.9})`;
          return `rgba(56, 189, 248, ${alpha * 0.55})`;
        }
        if (contour > 0.45) {
          const band = Math.abs(Math.sin(t * 22));
          return band > 0.82
            ? `rgba(42, 245, 208, ${alpha * 1.25})`
            : `rgba(56, 189, 248, ${alpha * 0.35})`;
        }
        if (t > 0.58) return `rgba(255, 255, 255, ${alpha * 1.1})`;
        if (t > 0.3) return `rgba(42, 245, 208, ${alpha})`;
        return `rgba(56, 189, 248, ${alpha * 0.65})`;
      };

      ctx.lineWidth = 1.05;
      for (let i = 0; i < GRID; i++) {
        for (let j = 0; j < GRID - 1; j++) {
          const a = pts[i][j];
          const b = pts[i][j + 1];
          const avgH = (a.h + b.h) * 0.5;
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.strokeStyle = colorForHeight(avgH, 0.26 + avgH * 0.88);
          ctx.stroke();
        }
      }

      if (contour < 0.6) {
        ctx.lineWidth = 0.78;
        for (let j = 0; j < GRID; j++) {
          for (let i = 0; i < GRID - 1; i++) {
            const a = pts[i][j];
            const b = pts[i + 1][j];
            const avgH = (a.h + b.h) * 0.5;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.strokeStyle = colorForHeight(avgH, 0.16 + avgH * 0.65);
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < GRID; i += 2) {
        for (let j = 0; j < GRID; j += 2) {
          const pt = pts[i][j];
          if (pt.h < 0.22 && hover < 0.2) continue;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, (1.1 + pt.h * 2.8) * pt.depth, 0, Math.PI * 2);
          ctx.fillStyle = colorForHeight(pt.h, 0.45 + pt.h * 0.65);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    const handleMove = (e: globalThis.MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      ptrRef.current = {
        x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
        y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        inside: true,
      };
    };

    const handleLeave = () => {
      ptrRef.current.inside = false;
    };

    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('mouseleave', handleLeave);

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('mousemove', handleMove);
      canvas.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full cursor-crosshair"
      aria-label="Illustrative 3D elevation map representing normalized Grad-CAM activation intensity"
    />
  );
}

/* =========================================================================
   3D MODEL #3: SOFT-VOTING ENSEMBLE FUSION HELIX
   Teal = EfficientNetB0 | Sky = MobileNetV2 | Violet = MobileNetV3-Large
========================================================================= */
function NeuralHelix3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ptrRef = useRef({ x: 0, y: 0, inside: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const colors = ['#2AF5D0', '#38BDF8', '#A78BFA'];
    const STEPS = 32;
    let time = 0;
    let tiltX = 0.25;
    let twist = 0;
    let hover = 0;

    const draw = () => {
      if (!width || !height) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const p = ptrRef.current;
      hover += ((p.inside ? 1 : 0) - hover) * 0.08;
      time += (0.02 + hover * 0.018) * (reduceMotion ? 0.1 : 1);
      tiltX += (0.22 + (p.inside ? p.y * 0.45 : 0) - tiltX) * 0.06;
      twist += ((p.inside ? p.x * 0.9 : 0) - twist) * 0.06;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const span = width * 0.78;
      const amp = Math.min(width, height) * 0.24;
      const fov = 4.2;

      const bgGlow = ctx.createRadialGradient(
        cx,
        cy,
        8,
        cx,
        cy,
        Math.min(width, height) * 0.52,
      );
      bgGlow.addColorStop(0, `rgba(42, 245, 208, ${0.14 + hover * 0.1})`);
      bgGlow.addColorStop(0.5, 'rgba(139, 92, 246, 0.07)');
      bgGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      type Node3 = {
        sx: number;
        sy: number;
        z: number;
        depth: number;
        color: string;
      };
      const strands: Node3[][] = [[], [], []];

      for (let i = 0; i < STEPS; i++) {
        const u = i / (STEPS - 1);
        const lx = (u - 0.5) * span;
        for (let s = 0; s < 3; s++) {
          const angle =
            u * Math.PI * 3.4 + time * 1.4 + (s * Math.PI * 2) / 3 + twist;
          const ly = Math.sin(angle) * amp;
          const lz = Math.cos(angle) * amp;
          const ry = ly * Math.cos(tiltX) - lz * Math.sin(tiltX);
          const rz = ly * Math.sin(tiltX) + lz * Math.cos(tiltX);
          const depth = fov / (fov + rz / Math.max(80, amp * 1.6));
          strands[s].push({
            z: rz,
            sx: cx + lx * depth * 0.95,
            sy: cy + ry * depth,
            depth,
            color: colors[s],
          });
        }
      }

      for (let i = 0; i < STEPS; i += 2) {
        for (let s = 0; s < 3; s++) {
          const a = strands[s][i];
          const b = strands[(s + 1) % 3][i];
          const avgZ = ((a.z + b.z) * 0.5) / amp;
          const alpha =
            Math.max(0.06, Math.min(0.45, 0.25 - avgZ * 0.14)) *
            (1 + hover * 0.5);
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.strokeStyle = `rgba(186, 255, 245, ${alpha})`;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }

      strands.forEach((strand, s) => {
        for (let i = 0; i < STEPS - 1; i++) {
          const a = strand[i];
          const b = strand[i + 1];
          const front = Math.max(0.18, Math.min(0.95, 0.58 - (a.z / amp) * 0.36));
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.strokeStyle = colors[s];
          ctx.globalAlpha = front;
          ctx.lineWidth = (1.2 + front * 1.8) * a.depth;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      });

      const allNodes = strands.flat().sort((a, b) => b.z - a.z);
      for (const n of allNodes) {
        const front = Math.max(0.2, Math.min(1, 0.62 - (n.z / amp) * 0.38));
        const r = (1.8 + front * 3.1) * n.depth;
        ctx.beginPath();
        ctx.arc(n.sx, n.sy, r * 2.1, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.globalAlpha = front * (0.16 + hover * 0.14);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(n.sx, n.sy, r, 0, Math.PI * 2);
        ctx.fillStyle = front > 0.72 ? '#FFFFFF' : n.color;
        ctx.globalAlpha = front;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(draw);
    };

    const handleMove = (e: globalThis.MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      ptrRef.current = {
        x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
        y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        inside: true,
      };
    };

    const handleLeave = () => {
      ptrRef.current.inside = false;
    };

    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('mouseleave', handleLeave);

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('mousemove', handleMove);
      canvas.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full cursor-pointer"
      aria-label="Conceptual 3D visualization of EfficientNetB0, MobileNetV2, and MobileNetV3-Large soft-voting fusion"
    />
  );
}

/* =========================================================================
   SUPERCHARGED 3D HOLOGRAPHIC TILT CARD
========================================================================= */
function SpatialCard({
  children,
  className = '',
  glowColor = 'rgba(42, 245, 208, 0.24)',
  onClick,
  showBrackets = true,
}: {
  children: ReactNode;
  className?: string;
  glowColor?: string;
  onClick?: () => void;
  showBrackets?: boolean;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 16,
      ry: (px - 0.5) * 18,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div style={{ perspective: '1150px' }} className="h-full">
      <div
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
        className={`group relative h-full rounded-[29px] p-[1px] transition-all duration-300 ease-out ${
          onClick ? 'cursor-pointer' : ''
        } ${tilt.active ? 'shadow-[0_36px_80px_-24px_rgba(42,245,208,0.28)]' : 'shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)]'}`}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale3d(${tilt.active ? 1.028 : 1}, ${tilt.active ? 1.028 : 1}, 1)`,
          transformStyle: 'preserve-3d',
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[29px]"
          aria-hidden="true"
        >
          <div
            className={`sknn-conic-border absolute -inset-[80%] transition-opacity duration-500 ${
              tilt.active ? 'opacity-100' : 'opacity-20'
            }`}
          />
        </div>

        <div
          className={`relative h-full overflow-hidden rounded-[28px] bg-[#071A21]/90 backdrop-blur-xl ${className}`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: tilt.active ? 1 : 0,
              background: `radial-gradient(380px circle at ${tilt.gx}% ${tilt.gy}%, ${glowColor}, transparent 54%)`,
            }}
          />

          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              opacity: tilt.active ? 0.35 : 0,
              background: `linear-gradient(${115 + tilt.ry * 3}deg, transparent 20%, rgba(42,245,208,0.18) 46%, rgba(167,139,250,0.18) 56%, transparent 78%)`,
            }}
          />

          {showBrackets && (
            <>
              <span
                className={`pointer-events-none absolute left-3 top-3 h-4 w-4 rounded-tl-md border-l-2 border-t-2 border-teal-300/70 transition-all duration-300 ${
                  tilt.active ? 'translate-x-1 translate-y-1 opacity-100' : 'opacity-0'
                }`}
              />
              <span
                className={`pointer-events-none absolute right-3 top-3 h-4 w-4 rounded-tr-md border-r-2 border-t-2 border-teal-300/70 transition-all duration-300 ${
                  tilt.active ? '-translate-x-1 translate-y-1 opacity-100' : 'opacity-0'
                }`}
              />
              <span
                className={`pointer-events-none absolute bottom-3 left-3 h-4 w-4 rounded-bl-md border-b-2 border-l-2 border-teal-300/70 transition-all duration-300 ${
                  tilt.active ? 'translate-x-1 -translate-y-1 opacity-100' : 'opacity-0'
                }`}
              />
              <span
                className={`pointer-events-none absolute bottom-3 right-3 h-4 w-4 rounded-br-md border-b-2 border-r-2 border-teal-300/70 transition-all duration-300 ${
                  tilt.active ? '-translate-x-1 -translate-y-1 opacity-100' : 'opacity-0'
                }`}
              />
            </>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   MAGNETIC CTA BUTTON
========================================================================= */
function MagneticButton({
  children,
  onClick,
  className = '',
}: {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: ReactMouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
    const y = (e.clientY - (rect.top + rect.height / 2)) * 0.28;
    setOffset({ x, y });
  };

  return (
    <button
      onMouseMove={handleMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      onClick={onClick}
      className={className}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition:
          offset.x === 0 && offset.y === 0
            ? 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 0.1s linear',
      }}
    >
      {children}
    </button>
  );
}

/* =========================================================================
   MAIN HOMEPAGE
========================================================================= */
export function HomePage({ onNavigate }: HomePageProps) {
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sceneMode, setSceneMode] = useState<SceneMode>('lattice');
  const [terrainMode, setTerrainMode] = useState<TerrainMode>('mesh');
  const [activeLayer, setActiveLayer] = useState(1);
  const [gyroTilt, setGyroTilt] = useState({ rx: 0, ry: 0 });
  const [accuracyDisplay, setAccuracyDisplay] = useState(0);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 20 });

  const accuracySectionRef = useRef<HTMLElement>(null);
  const countedRef = useRef(false);

  // Unchanged backend fetch
  useEffect(() => {
    let active = true;

    fetchModelInfo()
      .then((info) => {
        if (active) setModelInfo(info);
      })
      .catch(() => {
        if (active) setModelInfo(null);
      });

    return () => {
      active = false;
    };
  }, []);

  // Scroll-triggered count-up for 85.28%
  useEffect(() => {
    const el = accuracySectionRef.current;
    if (!el) return;

    const target = 85.28;
    let raf = 0;

    const startCount = () => {
      if (countedRef.current) return;
      countedRef.current = true;
      const start = performance.now();
      const duration = 1700;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setAccuracyDisplay(target * eased);
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    if (!('IntersectionObserver' in window)) {
      startCount();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          startCount();
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const goTo = (route: RouteId) => {
    setMenuOpen(false);
    onNavigate(route);
  };

  const handleGlobalMouse = (e: ReactMouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleGyroMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setGyroTilt({
      rx: (0.5 - py) * 26,
      ry: (px - 0.5) * 32,
    });
  };

  const modelReady = modelInfo?.model_ready;
  const gyroRadius = 112;
  const gyroCirc = 2 * Math.PI * gyroRadius;
  const gyroOffset = gyroCirc * (1 - accuracyDisplay / 100);

  return (
    <main
      onMouseMove={handleGlobalMouse}
      className="sknn-space relative min-h-screen w-full overflow-x-clip bg-[#030B0F] text-white"
    >
      <style>{`
        .sknn-space {
          background-image:
            radial-gradient(circle at 18% 8%, rgba(42, 245, 208, 0.08), transparent 34%),
            radial-gradient(circle at 86% 24%, rgba(56, 189, 248, 0.08), transparent 38%),
            radial-gradient(circle at 50% 82%, rgba(139, 92, 246, 0.07), transparent 42%);
        }

        .sknn-display-italic {
          font-family: "Instrument Serif", "Playfair Display", Georgia, serif;
          font-style: italic;
          font-weight: 400;
        }

        .sknn-grid-bg {
          background-image:
            linear-gradient(to right, rgba(255,255,255,0.032) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255,255,255,0.032) 1px, transparent 1px);
          background-size: 64px 64px;
        }

        .sknn-conic-border {
          background: conic-gradient(
            from 0deg,
            rgba(255,255,255,0.12) 0deg,
            rgba(42,245,208,0.85) 75deg,
            rgba(56,189,248,0.85) 140deg,
            rgba(167,139,250,0.85) 210deg,
            rgba(255,255,255,0.08) 280deg,
            rgba(255,255,255,0.12) 360deg
          );
          animation: sknn-rotate-border 7s linear infinite;
        }

        @keyframes sknn-rotate-border {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes sknn-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }

        @keyframes sknn-spin-3d-a {
          from { transform: rotateX(68deg) rotateZ(0deg); }
          to { transform: rotateX(68deg) rotateZ(360deg); }
        }

        @keyframes sknn-spin-3d-b {
          from { transform: rotateY(72deg) rotateX(22deg) rotateZ(360deg); }
          to { transform: rotateY(72deg) rotateX(22deg) rotateZ(0deg); }
        }

        @keyframes sknn-spin-3d-c {
          from { transform: rotateX(-55deg) rotateY(32deg) rotateZ(0deg); }
          to { transform: rotateX(-55deg) rotateY(32deg) rotateZ(360deg); }
        }

        @keyframes sknn-breathe {
          0%, 100% { transform: scale(1); opacity: 0.55; }
          50% { transform: scale(1.12); opacity: 0.9; }
        }

        @keyframes sknn-float-y {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }

        @keyframes sknn-portal-pulse {
          0% { transform: scale(0.72); opacity: 0.55; }
          100% { transform: scale(1.42); opacity: 0; }
        }

        @keyframes sknn-shine {
          0% { transform: translateX(-140%) skewX(-22deg); }
          100% { transform: translateX(260%) skewX(-22deg); }
        }

        @keyframes sknn-laser {
          0% { transform: translateY(-120%); opacity: 0; }
          20% { opacity: 0.9; }
          80% { opacity: 0.9; }
          100% { transform: translateY(420px); opacity: 0; }
        }

        @keyframes sknn-bar-dance {
          0%, 100% { transform: scaleY(0.72); }
          50% { transform: scaleY(1.16); }
        }

        @keyframes sknn-dash-flow {
          to { stroke-dashoffset: -28; }
        }

        @keyframes sknn-fade-up {
          from { opacity: 0; transform: translateY(28px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .sknn-marquee-track {
          display: flex;
          width: max-content;
          animation: sknn-marquee 32s linear infinite;
        }
        .sknn-marquee-track:hover {
          animation-play-state: paused;
        }

        .sknn-ring-a { animation: sknn-spin-3d-a 16s linear infinite; }
        .sknn-ring-b { animation: sknn-spin-3d-b 22s linear infinite; }
        .sknn-ring-c { animation: sknn-spin-3d-c 28s linear infinite; }
        .sknn-breathe { animation: sknn-breathe 6s ease-in-out infinite; }
        .sknn-float-y { animation: sknn-float-y 4.8s ease-in-out infinite; }
        .sknn-portal-1 { animation: sknn-portal-pulse 4.5s ease-out infinite; }
        .sknn-portal-2 { animation: sknn-portal-pulse 4.5s ease-out 1.5s infinite; }
        .sknn-portal-3 { animation: sknn-portal-pulse 4.5s ease-out 3s infinite; }
        .sknn-dash { animation: sknn-dash-flow 1.8s linear infinite; }
        .sknn-enter { animation: sknn-fade-up 0.9s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .sknn-e1 { animation-delay: 0.1s; }
        .sknn-e2 { animation-delay: 0.2s; }
        .sknn-e3 { animation-delay: 0.32s; }

        .group:hover .sknn-hover-laser {
          animation: sknn-laser 2.2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }

        .sknn-bar-anim {
          transform-origin: bottom;
          animation: sknn-bar-dance 2.4s ease-in-out infinite;
        }

        .sknn-glow-btn {
          position: relative;
          overflow: hidden;
          background: linear-gradient(135deg, #2AF5D0 0%, #0EA5E9 100%);
          color: #03151B;
          box-shadow:
            0 0 0 1px rgba(255,255,255,0.28) inset,
            0 18px 50px -12px rgba(42, 245, 208, 0.55);
        }

        .sknn-glow-btn::after {
          content: "";
          position: absolute;
          inset: 0;
          width: 45%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent);
          transform: translateX(-140%) skewX(-22deg);
          pointer-events: none;
        }

        .sknn-glow-btn:hover::after {
          animation: sknn-shine 0.85s ease forwards;
        }

        .sknn-disclaimer-dark {
          filter: invert(0.92) hue-rotate(180deg);
          opacity: 0.88;
        }

        @media (prefers-reduced-motion: reduce) {
          .sknn-space *,
          .sknn-space *::before,
          .sknn-space *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      {/* Global ambient cursor light */}
      <div
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(620px circle at ${spotlight.x}% ${spotlight.y}%, rgba(42,245,208,0.065), transparent 52%)`,
        }}
        aria-hidden="true"
      />

      {/* Architectural perspective grid */}
      <div
        className="sknn-grid-bg pointer-events-none fixed inset-0 z-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_18%,transparent_78%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1520px] px-4 sm:px-7 lg:px-10">
        {/* ===============================================================
            1. FLOATING HUD NAVBAR
        =============================================================== */}
        <header className="sticky top-4 z-40 mt-4 rounded-full border border-white/10 bg-[#05141A]/70 px-4 py-2.5 shadow-[0_20px_50px_-22px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={() => goTo('home')}
              className="group flex items-center gap-3"
            >
              <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#2AF5D0] to-[#0284C7] text-[#031318] shadow-[0_0_24px_rgba(42,245,208,0.45)] transition-transform duration-300 group-hover:rotate-12">
                <Microscope size={17} strokeWidth={2.3} />
              </div>
              <div className="text-left leading-none">
                <span className="text-[13px] font-black tracking-[0.2em] text-white">
                  SKNN
                </span>
                <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.2em] text-teal-300/75">
                  Dermoscopic AI Lab
                </p>
              </div>
            </button>

            <nav className="hidden items-center gap-1 lg:flex">
              {NAV_ITEMS.map((item, idx) => (
                <button
                  key={item.label}
                  onClick={() => goTo(item.route)}
                  className={`rounded-full px-4 py-1.5 text-[11px] font-semibold tracking-wide transition ${
                    idx === 0
                      ? 'bg-white/12 text-teal-200 ring-1 ring-white/15'
                      : 'text-slate-300/80 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 sm:flex">
                <span className="relative flex h-2 w-2">
                  {modelReady === true && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex h-2 w-2 rounded-full ${
                      modelReady === true
                        ? 'bg-emerald-400'
                        : modelReady === false
                          ? 'bg-rose-400'
                          : 'animate-pulse bg-amber-300'
                    }`}
                  />
                </span>
                <span className="text-[10px] font-semibold tracking-wide text-slate-300">
                  {modelInfo
                    ? modelReady
                      ? 'Artifacts Live'
                      : 'Artifacts Offline'
                    : 'Syncing…'}
                </span>
              </div>

              <button
                onClick={() => goTo('analyze')}
                className="hidden items-center gap-1.5 rounded-full bg-teal-300 px-4 py-2 text-[11px] font-extrabold text-[#03161C] transition hover:bg-white sm:inline-flex"
              >
                Open Lab
                <ArrowUpRight size={13} />
              </button>

              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white lg:hidden"
                aria-label="Toggle navigation"
              >
                {menuOpen ? <X size={17} /> : <Menu size={17} />}
              </button>
            </div>
          </div>

          {menuOpen && (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 lg:hidden">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => goTo(item.route)}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-left text-xs font-semibold text-slate-200 transition hover:bg-teal-300/15 hover:text-teal-200"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* ===============================================================
            2. HERO WITH CONCEPTUAL 3D FEATURE & ENSEMBLE SPHERE
        =============================================================== */}
        <section className="relative flex min-h-[calc(100vh-110px)] flex-col justify-center py-10 lg:py-6">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="relative z-20 lg:col-span-6">
              <div className="sknn-enter inline-flex items-center gap-2.5 rounded-full border border-teal-300/25 bg-teal-400/10 px-4 py-2 backdrop-blur-md">
                <Sparkles size={13} className="text-teal-300" />
                <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-teal-200">
                  Team 27 · Research Prototype
                </span>
              </div>

              <h1 className="sknn-enter sknn-e1 mt-7 text-[44px] font-black leading-[0.98] tracking-[-0.045em] text-white sm:text-[62px] lg:text-[74px]">
                Read{' '}
                <span className="sknn-display-italic bg-gradient-to-r from-[#2AF5D0] via-[#7DD3FC] to-[#C4B5FD] bg-clip-text pr-2 text-[1.12em] text-transparent">
                  dermoscopic
                </span>
                <br />
                images with AI.
              </h1>

              <p className="sknn-enter sknn-e2 mt-7 max-w-[46ch] text-[15px] leading-[1.8] text-slate-300/85 sm:text-[16px]">
                A conceptual 3D view of our soft-voting ensemble: the sphere
                represents dermoscopic image features, and the three orbiting
                rings represent <strong className="font-semibold text-teal-200">EfficientNetB0</strong>,{' '}
                <strong className="font-semibold text-sky-200">MobileNetV2</strong>, and{' '}
                <strong className="font-semibold text-violet-200">MobileNetV3-Large</strong>.
              </p>

              <div className="sknn-enter sknn-e3 mt-10 flex flex-wrap items-center gap-4">
                <MagneticButton
                  onClick={() => goTo('analyze')}
                  className="sknn-glow-btn group inline-flex items-center gap-3 rounded-full px-8 py-4 text-[13.5px] font-black tracking-wide"
                >
                  <ScanLine size={18} strokeWidth={2.4} />
                  Start Analysis
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </MagneticButton>

                <button
                  onClick={() => goTo('how-it-works')}
                  className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-4 text-[13px] font-semibold text-white/90 backdrop-blur-md transition duration-300 hover:border-teal-300/45 hover:bg-white/[0.09]"
                >
                  How it works
                  <ArrowUpRight
                    size={15}
                    className="text-teal-300 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </button>
              </div>

              <div className="sknn-enter sknn-e3 mt-10 grid max-w-md grid-cols-3 gap-3 border-t border-white/10 pt-6">
                <div>
                  <p className="text-[20px] font-black tracking-tight text-white">
                    85.28<span className="text-teal-300">%</span>
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-slate-400">
                    Test Accuracy
                  </p>
                </div>
                <div>
                  <p className="text-[20px] font-black tracking-tight text-white">
                    97.31<span className="text-sky-300">%</span>
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-slate-400">
                    Macro ROC-AUC
                  </p>
                </div>
                <div>
                  <p className="text-[20px] font-black tracking-tight text-white">
                    2,004
                  </p>
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-slate-400">
                    Test Samples
                  </p>
                </div>
              </div>
            </div>

            <div className="relative lg:col-span-6">
              <div className="relative mx-auto aspect-square w-full max-w-[640px]">
                <div className="sknn-breathe pointer-events-none absolute inset-[12%] rounded-full bg-gradient-to-tr from-teal-500/20 via-sky-500/15 to-violet-500/15 blur-[90px]" />

                <Dermoscopy3DGlobe mode={sceneMode} />

                <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-[#061820]/85 p-1.5 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
                  {(
                    [
                      { id: 'lattice', label: 'Lattice' },
                      { id: 'thermal', label: 'Thermal' },
                      { id: 'neural', label: 'Neural' },
                      { id: 'explode', label: 'Explode' },
                    ] as const
                  ).map((item) => {
                    const active = sceneMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSceneMode(item.id)}
                        className={`rounded-full px-3.5 py-1.5 text-[10.5px] font-bold tracking-wide transition-all duration-300 ${
                          active
                            ? 'bg-gradient-to-r from-[#2AF5D0] to-[#38BDF8] text-[#03161C] shadow-[0_0_20px_rgba(42,245,208,0.45)]'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Color-coded Ring Legend */}
                <div className="pointer-events-none absolute right-5 top-4 hidden flex-wrap items-center gap-2.5 whitespace-nowrap rounded-full border border-white/10 bg-[#05141A]/75 px-3.5 py-1.5 text-[9.5px] font-semibold text-slate-200 backdrop-blur-md sm:flex">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#2AF5D0]" />
                    EfficientNetB0
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                    MobileNetV2
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#A78BFA]" />
                    MobileNetV3-Large
                  </span>
                </div>
              </div>

              {/* Dynamic Mode Explanation Caption */}
              <div className="mx-auto mt-3 max-w-md rounded-2xl border border-white/10 bg-[#061820]/70 px-4 py-2.5 text-center backdrop-blur-md">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-teal-300">
                  {SCENE_EXPLANATIONS[sceneMode].title}
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-slate-300/85">
                  {SCENE_EXPLANATIONS[sceneMode].desc}
                </p>
              </div>
            </div>
          </div>

          <div className="sknn-float-y pointer-events-none mt-8 hidden items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.26em] text-slate-400 lg:flex">
            <span>Scroll to explore</span>
            <ChevronDown size={13} className="text-teal-300" />
          </div>
        </section>

        {/* ===============================================================
            3. KINETIC INFINITE MARQUEE RIBBON (Exact verified metrics)
        =============================================================== */}
        <div className="relative -mx-4 my-6 overflow-hidden border-y border-white/10 bg-white/[0.025] py-4 backdrop-blur-sm sm:-mx-7 lg:-mx-10">
          <div className="sknn-marquee-track items-center gap-10">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-10 pr-10">
                {[
                  'EfficientNetB0 · 81.19% Acc',
                  'MobileNetV2 · 83.08% Acc',
                  'MobileNetV3-Large · 83.13% Acc',
                  'Soft-Voting Ensemble · 85.28% Acc',
                  '73.95% Macro F1 · 97.31% ROC-AUC',
                  '2,004 Test Samples · No TTA',
                ].map((label) => (
                  <span
                    key={`${dup}-${label}`}
                    className="flex items-center gap-10 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.26em] text-slate-300/75"
                  >
                    {label}
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-300 shadow-[0_0_12px_#2AF5D0]" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ===============================================================
            4. SUPERCHARGED 3D HOLOGRAPHIC BENTO + SPECIMEN SLAB
        =============================================================== */}
        <section className="py-16 sm:py-24">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-teal-300">
                Core Capabilities
              </p>
              <h2 className="mt-4 text-[36px] font-black leading-[1.04] tracking-[-0.04em] text-white sm:text-[54px]">
                Built for{' '}
                <span className="sknn-display-italic bg-gradient-to-r from-[#2AF5D0] to-[#38BDF8] bg-clip-text text-[1.08em] text-transparent">
                  precision
                </span>
                <br />
                and interpretability.
              </h2>
            </div>
            <p className="max-w-sm text-[13.5px] leading-[1.75] text-slate-400">
              Each module maps directly to our SKNN architecture: soft-voting
              ensemble classification, Grad-CAM explainability, and calibrated
              confidence.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <SpatialCard
                className="min-h-[440px] p-0"
                glowColor="rgba(42, 245, 208, 0.28)"
                onClick={() => goTo('analyze')}
              >
                <div className="relative h-full min-h-[440px] w-full overflow-hidden">
                  {!imageFailed ? (
                    <img
                      src={HERO_IMAGE_PATH}
                      alt="Dermoscopic research equipment"
                      onError={() => setImageFailed(true)}
                      className="h-full w-full object-cover opacity-85 transition duration-700 group-hover:scale-105 group-hover:brightness-110"
                    />
                  ) : (
                    <div className="flex h-full min-h-[440px] flex-col items-center justify-center bg-gradient-to-br from-[#06222B] via-[#073640] to-[#04131A] text-teal-200">
                      <div className="flex h-24 w-24 items-center justify-center rounded-full border border-teal-300/30 bg-teal-300/10 shadow-[0_0_50px_rgba(42,245,208,0.2)]">
                        <Microscope size={44} strokeWidth={1.3} />
                      </div>
                      <p className="mt-5 text-sm font-bold uppercase tracking-widest">
                        SKNN Optical Specimen
                      </p>
                    </div>
                  )}

                  <div className="sknn-hover-laser pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-teal-300/40 to-transparent opacity-0" />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030E13] via-[#030E13]/35 to-transparent" />

                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-6"
                    style={{ transform: 'translateZ(42px)' }}
                  >
                    <span className="rounded-full border border-white/20 bg-[#04151C]/75 px-3.5 py-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-teal-200 backdrop-blur-md">
                      Optical Specimen
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition duration-300 group-hover:rotate-45 group-hover:bg-teal-300 group-hover:text-[#03161C]">
                      <ArrowUpRight size={16} />
                    </span>
                  </div>

                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 p-7"
                    style={{ transform: 'translateZ(56px)' }}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-teal-300">
                      Live Workspace
                    </p>
                    <h3 className="mt-2 text-2xl font-black tracking-tight text-white">
                      Upload & inspect any dermoscopic frame.
                    </h3>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-slate-300/85">
                      Real-time status:{' '}
                      {modelInfo
                        ? modelReady
                          ? 'Model artifacts available'
                          : 'Model artifacts unavailable'
                        : 'Checking backend connection'}
                    </p>
                  </div>
                </div>
              </SpatialCard>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
              <SpatialCard
                className="p-7"
                glowColor="rgba(42, 245, 208, 0.25)"
                onClick={() => goTo('how-it-works')}
              >
                <div className="flex h-full flex-col" style={{ transformStyle: 'preserve-3d' }}>
                  <div
                    className="flex items-center justify-between"
                    style={{ transform: 'translateZ(46px)' }}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-teal-300/30 bg-teal-300/10 text-teal-300 shadow-[0_0_24px_rgba(42,245,208,0.25)] transition duration-500 group-hover:scale-110 group-hover:rotate-6">
                      <BrainCircuit size={22} />
                    </div>
                    <span className="font-mono text-xs font-bold text-white/30 group-hover:text-teal-300">
                      01
                    </span>
                  </div>

                  {/* Labeled 3-Model Soft-Voting SVG Diagram */}
                  <div
                    className="mt-5 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3"
                    style={{ transform: 'translateZ(26px)' }}
                  >
                    <svg viewBox="0 0 240 76" className="h-[68px] w-full" aria-hidden="true">
                      {[14, 38, 62].map((y, idx) => (
                        <g key={idx}>
                          <path
                            d={`M 58 ${y} C 110 ${y}, 130 38, 178 38`}
                            fill="none"
                            stroke={['#2AF5D0', '#38BDF8', '#A78BFA'][idx]}
                            strokeWidth="1.6"
                            strokeDasharray="4 4"
                            className="sknn-dash"
                          />
                          <rect
                            x="4"
                            y={y - 9}
                            width="54"
                            height="18"
                            rx="6"
                            fill="rgba(7,26,33,0.95)"
                            stroke={['#2AF5D0', '#38BDF8', '#A78BFA'][idx]}
                            strokeOpacity="0.6"
                            strokeWidth="1"
                          />
                          <text
                            x="31"
                            y={y + 3}
                            textAnchor="middle"
                            fill={['#2AF5D0', '#38BDF8', '#A78BFA'][idx]}
                            fontSize="8"
                            fontWeight="700"
                          >
                            {['EffB0', 'MNetV2', 'MNetV3'][idx]}
                          </text>
                        </g>
                      ))}
                      <circle cx="204" cy="38" r="22" fill="rgba(42,245,208,0.14)" />
                      <circle cx="204" cy="38" r="16" fill="#2AF5D0" />
                      <text
                        x="204"
                        y="41"
                        textAnchor="middle"
                        fill="#03161C"
                        fontSize="7.5"
                        fontWeight="900"
                      >
                        VOTE
                      </text>
                    </svg>
                  </div>

                  <div style={{ transform: 'translateZ(38px)' }}>
                    <h3 className="mt-5 text-xl font-extrabold text-white">
                      Soft-Voting Ensemble
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-[1.72] text-slate-300/80">
                      EfficientNetB0, MobileNetV2, and MobileNetV3-Large fuse
                      predicted probabilities via soft voting for stronger
                      generalization.
                    </p>
                  </div>
                </div>
              </SpatialCard>

              <SpatialCard
                className="p-7"
                glowColor="rgba(56, 189, 248, 0.25)"
                onClick={() => goTo('analyze')}
              >
                <div className="flex h-full flex-col" style={{ transformStyle: 'preserve-3d' }}>
                  <div
                    className="flex items-center justify-between"
                    style={{ transform: 'translateZ(46px)' }}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-300/30 bg-sky-400/10 text-sky-300 shadow-[0_0_24px_rgba(56,189,248,0.25)] transition duration-500 group-hover:scale-110 group-hover:-rotate-6">
                      <Fingerprint size={22} />
                    </div>
                    <span className="font-mono text-xs font-bold text-white/30 group-hover:text-sky-300">
                      02
                    </span>
                  </div>

                  <div
                    className="relative mt-5 overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.025] p-3"
                    style={{ transform: 'translateZ(26px)' }}
                  >
                    <div className="sknn-hover-laser pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-transparent via-sky-300/35 to-transparent opacity-0" />
                    <div className="flex h-[68px] items-end gap-1.5">
                      {[35, 62, 48, 86, 100, 74, 58, 42, 66].map((v, i) => (
                        <span
                          key={i}
                          className="sknn-bar-anim w-full rounded-full"
                          style={{
                            height: `${Math.round(v * 0.56)}px`,
                            animationDelay: `${i * 0.16}s`,
                            background:
                              i >= 3 && i <= 5
                                ? 'linear-gradient(to top, #38BDF8, #FB923C)'
                                : 'linear-gradient(to top, rgba(56,189,248,0.25), rgba(42,245,208,0.65))',
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div style={{ transform: 'translateZ(38px)' }}>
                    <h3 className="mt-5 text-xl font-extrabold text-white">
                      Explainable AI
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-[1.72] text-slate-300/80">
                      Explore visual Grad-CAM attribution maps that uncover which
                      image regions influence every prediction.
                    </p>
                  </div>
                </div>
              </SpatialCard>

              <SpatialCard
                className="p-7 sm:col-span-2"
                glowColor="rgba(167, 139, 250, 0.25)"
                onClick={() => goTo('evaluation')}
              >
                <div
                  className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div className="max-w-md" style={{ transform: 'translateZ(40px)' }}>
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-300/30 bg-violet-400/10 text-violet-300 shadow-[0_0_24px_rgba(167,139,250,0.25)] transition duration-500 group-hover:scale-110">
                        <Target size={22} />
                      </div>
                      <span className="font-mono text-xs font-bold text-white/30 group-hover:text-violet-300">
                        03 · 97.31% MACRO ROC-AUC
                      </span>
                    </div>
                    <h3 className="mt-5 text-xl font-extrabold text-white">
                      Confidence Calibration
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-[1.72] text-slate-300/80">
                      Soft-voting probability aggregation raises Macro ROC-AUC to
                      97.31% and Macro F1 to 73.95% across all 2,004 test samples.
                    </p>
                  </div>

                  <div
                    className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3"
                    style={{ transform: 'translateZ(30px)' }}
                  >
                    <svg
                      viewBox="0 0 190 110"
                      className="h-24 w-44 shrink-0"
                      aria-hidden="true"
                    >
                      {[25, 50, 75].map((y) => (
                        <line key={y} x1="16" y1={y} x2="174" y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                      ))}
                      <line
                        x1="16"
                        y1="94"
                        x2="174"
                        y2="16"
                        stroke="rgba(255,255,255,0.22)"
                        strokeWidth="1.2"
                        strokeDasharray="4 4"
                      />
                      <path
                        d="M 16 94 C 54 78, 92 50, 130 34 C 150 26, 162 20, 174 16"
                        fill="none"
                        stroke="#A78BFA"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                      <circle r="4.5" fill="#2AF5D0">
                        <animateMotion
                          dur="3.4s"
                          repeatCount="indefinite"
                          path="M 16 94 C 54 78, 92 50, 130 34 C 150 26, 162 20, 174 16"
                        />
                      </circle>
                      <circle cx="58" cy="73" r="3.5" fill="#2AF5D0" opacity="0.6" />
                      <circle cx="110" cy="43" r="3.5" fill="#38BDF8" opacity="0.7" />
                      <circle cx="154" cy="24" r="3.5" fill="#C4B5FD" opacity="0.8" />
                    </svg>
                  </div>
                </div>
              </SpatialCard>
            </div>
          </div>
        </section>

        {/* ===============================================================
            5. CONCEPTUAL 3D EXPLAINABILITY LAB
        =============================================================== */}
        <section className="py-10 sm:py-16">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-teal-300">
                Conceptual Explainability Visuals
              </p>
              <h2 className="mt-3 text-[34px] font-black leading-[1.06] tracking-[-0.04em] text-white sm:text-[48px]">
                Visualizing how the{' '}
                <span className="sknn-display-italic bg-gradient-to-r from-[#2AF5D0] via-[#38BDF8] to-[#A78BFA] bg-clip-text text-[1.08em] text-transparent">
                  ensemble
                </span>{' '}
                thinks.
              </h2>
            </div>
            <p className="max-w-sm text-[12.5px] leading-[1.7] text-slate-400">
              Illustrative 3D schematics explaining Grad-CAM attention elevation
              and soft-voting fusion across EfficientNetB0, MobileNetV2, and
              MobileNetV3-Large.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="relative flex h-[470px] flex-col overflow-hidden rounded-[32px] border border-white/10 bg-[#05151C]/85 p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-6">
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-300/30 bg-teal-300/10 text-teal-300">
                      <Waves size={17} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-extrabold text-white">
                          Grad-CAM Activation Landscape
                        </p>
                        <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-teal-200">
                          Illustrative
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        2D saliency heatmap projected as 3D elevation peaks
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1">
                    {(
                      [
                        { id: 'mesh', label: 'Mesh' },
                        { id: 'thermal', label: 'Thermal' },
                        { id: 'contour', label: 'Contour' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setTerrainMode(m.id)}
                        className={`rounded-full px-3 py-1 text-[10px] font-bold transition ${
                          terrainMode === m.id
                            ? 'bg-teal-300 text-[#03161C]'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative mt-2 flex-1">
                  <LesionTopography3D mode={terrainMode} />
                </div>

                <div className="relative z-10 flex flex-col justify-between gap-2 border-t border-white/10 pt-3 sm:flex-row sm:items-center">
                  <p className="text-[11px] leading-snug text-slate-300/85">
                    {TERRAIN_EXPLANATIONS[terrainMode]}
                  </p>
                  <span className="shrink-0 font-mono text-[9.5px] uppercase tracking-wider text-teal-300/80">
                    Z-Axis = Attention Weight
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative flex h-[470px] flex-col overflow-hidden rounded-[32px] border border-white/10 bg-[#05151C]/85 p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-6">
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-300/30 bg-violet-400/10 text-violet-300">
                      <Orbit size={17} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-extrabold text-white">
                          Soft-Voting Fusion Helix
                        </p>
                        <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-wider text-violet-200">
                          Schematic
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        3 CNN backbones fused by probability soft voting
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative mt-2 flex-1">
                  <NeuralHelix3D />
                </div>

                <div className="relative z-10 space-y-2.5 border-t border-white/10 pt-3">
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[10px] font-semibold text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#2AF5D0]" />
                      EfficientNetB0 · 81.19%
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                      MobileNetV2 · 83.08%
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#A78BFA]" />
                      MobileNetV3-Large · 83.13%
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug text-slate-400">
                    Soft-voting bridges combine all 3 models, lifting test
                    accuracy to <strong className="text-teal-300">85.28%</strong>{' '}
                    (+2.15% over the best single CNN).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===============================================================
            6. EXPLODED 3D ISOMETRIC ARCHITECTURE STACK
        =============================================================== */}
        <section className="relative mt-8 overflow-hidden rounded-[36px] border border-white/10 bg-[#05141A]/75 p-7 backdrop-blur-xl sm:p-12 lg:p-16">
          <div className="pointer-events-none absolute -left-24 top-1/2 h-80 w-80 -translate-y-1/2 rounded-full bg-teal-400/10 blur-[100px]" />

          <div className="grid items-center gap-14 lg:grid-cols-12">
            <div
              className="relative flex min-h-[340px] items-center justify-center sm:min-h-[410px] lg:col-span-6"
              style={{ perspective: '1200px' }}
            >
              <div
                className="relative h-[240px] w-[260px] sm:h-[260px] sm:w-[340px]"
                style={{
                  transform: 'rotateX(52deg) rotateZ(-30deg)',
                  transformStyle: 'preserve-3d',
                }}
              >
                {PIPELINE_LAYERS.map((layer, idx) => {
                  const isActive = activeLayer === idx;
                  const baseZ = (2 - idx) * 62;
                  const hoverLift = isActive ? 34 : 0;
                  const Icon = layer.icon;
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      onMouseEnter={() => setActiveLayer(idx)}
                      onClick={() => setActiveLayer(idx)}
                      className="absolute inset-0 flex flex-col justify-between rounded-[26px] border p-6 text-left transition-all duration-500 ease-out"
                      style={{
                        transform: `translateZ(${baseZ + hoverLift}px) scale(${isActive ? 1.05 : 1})`,
                        background: isActive
                          ? `linear-gradient(135deg, ${layer.accent}33, rgba(7,26,33,0.92))`
                          : 'rgba(8, 28, 36, 0.72)',
                        borderColor: isActive
                          ? layer.accent
                          : 'rgba(255,255,255,0.14)',
                        boxShadow: isActive
                          ? `0 25px 60px -15px ${layer.accent}66, inset 0 1px 0 rgba(255,255,255,0.3)`
                          : '0 18px 40px -20px rgba(0,0,0,0.8)',
                        backdropFilter: 'blur(12px)',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="font-mono text-xs font-black tracking-widest"
                          style={{ color: layer.accent }}
                        >
                          LAYER {layer.id}
                        </span>
                        <Icon size={20} style={{ color: layer.accent }} />
                      </div>
                      <div>
                        <p className="text-lg font-black tracking-tight text-white">
                          {layer.title}
                        </p>
                        <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-300/75">
                          {layer.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-teal-300">
                End-to-End Inference Pipeline
              </p>
              <h2 className="mt-4 text-[32px] font-black leading-[1.08] tracking-[-0.035em] text-white sm:text-[44px]">
                Three stages.{' '}
                <span className="sknn-display-italic text-[1.08em] text-teal-300">
                  One
                </span>{' '}
                clear answer.
              </h2>

              <div className="mt-8 space-y-3">
                {PIPELINE_LAYERS.map((layer, idx) => {
                  const isActive = activeLayer === idx;
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      onMouseEnter={() => setActiveLayer(idx)}
                      onClick={() => setActiveLayer(idx)}
                      className={`w-full rounded-2xl border p-5 text-left transition-all duration-300 ${
                        isActive
                          ? 'border-white/25 bg-white/[0.08] shadow-[0_20px_50px_-25px_rgba(0,0,0,0.8)]'
                          : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: layer.accent,
                              boxShadow: isActive
                                ? `0 0 16px ${layer.accent}`
                                : 'none',
                            }}
                          />
                          <span className="text-[15px] font-extrabold text-white">
                            {layer.id} · {layer.tag}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                          {layer.subtitle}
                        </span>
                      </div>
                      {isActive && (
                        <p className="mt-3 pl-5 text-[13px] leading-[1.72] text-slate-300/85">
                          {layer.description}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => goTo('how-it-works')}
                className="group mt-7 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-teal-300 transition hover:text-white"
              >
                Explore full methodology
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>
            </div>
          </div>
        </section>

        {/* ===============================================================
            7. 3D ACCURACY GYROSCOPE + REAL 4-MODEL COMPARISON GRID
        =============================================================== */}
        <section ref={accuracySectionRef} className="relative py-20 sm:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="flex justify-center lg:col-span-5">
              <div
                onMouseMove={handleGyroMove}
                onMouseLeave={() => setGyroTilt({ rx: 0, ry: 0 })}
                className="relative flex h-[320px] w-[320px] cursor-pointer items-center justify-center sm:h-[390px] sm:w-[390px]"
                style={{ perspective: '1000px' }}
              >
                <div
                  className="relative flex h-full w-full items-center justify-center transition-transform duration-300 ease-out"
                  style={{
                    transform: `rotateX(${gyroTilt.rx}deg) rotateY(${gyroTilt.ry}deg)`,
                    transformStyle: 'preserve-3d',
                  }}
                >
                  <div className="sknn-breathe pointer-events-none absolute inset-12 rounded-full bg-gradient-to-tr from-teal-400/25 via-sky-400/15 to-violet-500/20 blur-[55px]" />

                  <div className="sknn-ring-a pointer-events-none absolute inset-2 rounded-full border border-teal-300/35" />
                  <div className="sknn-ring-b pointer-events-none absolute inset-7 rounded-full border border-sky-400/30" />
                  <div className="sknn-ring-c pointer-events-none absolute inset-12 rounded-full border border-violet-400/25" />

                  <svg
                    viewBox="0 0 280 280"
                    className="absolute h-[260px] w-[260px] -rotate-90 sm:h-[290px] sm:w-[290px]"
                    style={{ transform: 'rotate(-90deg) translateZ(26px)' }}
                  >
                    <defs>
                      <linearGradient id="sknnGyroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#2AF5D0" />
                        <stop offset="55%" stopColor="#38BDF8" />
                        <stop offset="100%" stopColor="#A78BFA" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="140"
                      cy="140"
                      r={gyroRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="10"
                    />
                    <circle
                      cx="140"
                      cy="140"
                      r={gyroRadius}
                      fill="none"
                      stroke="url(#sknnGyroGrad)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={gyroCirc}
                      strokeDashoffset={gyroOffset}
                    />
                  </svg>

                  <div
                    className="relative flex flex-col items-center text-center"
                    style={{ transform: 'translateZ(60px)' }}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-teal-300/90">
                      Ensemble Accuracy
                    </span>
                    <span className="mt-1 text-[52px] font-black leading-none tracking-[-0.04em] text-white sm:text-[62px]">
                      {accuracyDisplay.toFixed(2)}
                      <span className="text-[28px] text-teal-300">%</span>
                    </span>
                    <span className="mt-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-slate-300 backdrop-blur-md">
                      2,004 Test Samples · No TTA
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-400/10 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.22em] text-teal-200">
                <Activity size={13} />
                Verified Test-Set Comparison
              </div>

              <h2 className="mt-5 text-[34px] font-black leading-[1.06] tracking-[-0.04em] text-white sm:text-[46px]">
                Why the{' '}
                <span className="sknn-display-italic bg-gradient-to-r from-[#2AF5D0] to-[#A78BFA] bg-clip-text text-[1.08em] text-transparent">
                  ensemble
                </span>{' '}
                beats every single CNN.
              </h2>

              <p className="mt-4 max-w-xl text-[14px] leading-[1.75] text-slate-300/85">
                Soft voting combines EfficientNetB0, MobileNetV2, and
                MobileNetV3-Large across 2,004 independent test images — achieving
                the highest accuracy (85.28%), Macro F1 (73.95%), and Macro
                ROC-AUC (97.31%).
              </p>

              {/* 2x2 Real 3D Benchmark Cards */}
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {MODEL_BENCHMARKS.map((m) => (
                  <SpatialCard
                    key={m.name}
                    className={`p-5 ${m.selected ? 'bg-[#092831]/95' : ''}`}
                    glowColor={m.glow}
                    showBrackets={m.selected}
                    onClick={() => goTo('evaluation')}
                  >
                    <div style={{ transform: 'translateZ(26px)' }}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{
                                backgroundColor: m.color,
                                boxShadow: `0 0 12px ${m.color}`,
                              }}
                            />
                            <p className="text-[14px] font-extrabold text-white">
                              {m.name}
                            </p>
                          </div>
                          <p className="mt-1 text-[10.5px] text-slate-400">
                            {m.role}
                          </p>
                        </div>
                        {m.selected && (
                          <span className="shrink-0 rounded-full border border-teal-300/40 bg-teal-300/15 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-teal-200">
                            Selected
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex items-baseline justify-between gap-3">
                        <span className="text-[28px] font-black tracking-tight text-white">
                          {m.acc}
                        </span>
                        <div className="flex gap-3 text-right text-[10px] text-slate-400">
                          <div>
                            <p className="font-bold text-slate-200">{m.f1}</p>
                            <p>Macro F1</p>
                          </div>
                          <div>
                            <p className="font-bold text-slate-200">{m.auc}</p>
                            <p>ROC-AUC</p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className="h-full rounded-full transition-all duration-1000"
                          style={{
                            width: `${m.width}%`,
                            backgroundColor: m.color,
                            boxShadow: `0 0 14px ${m.color}`,
                          }}
                        />
                      </div>

                      <p className="mt-2.5 flex justify-between text-[9.5px] text-slate-500">
                        <span>2,004 samples</span>
                        <span>Eval: {m.date}</span>
                      </p>
                    </div>
                  </SpatialCard>
                ))}
              </div>

              <button
                onClick={() => goTo('evaluation')}
                className="group mt-7 inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/[0.06] px-7 py-3.5 text-[12.5px] font-bold text-white backdrop-blur-md transition hover:border-teal-300 hover:bg-teal-300 hover:text-[#03161C]"
              >
                Explore full evaluation
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>
            </div>
          </div>
        </section>

        {/* ===============================================================
            8. SPATIAL VORTEX FINAL CTA PORTAL
        =============================================================== */}
        <section className="relative overflow-hidden rounded-[40px] border border-white/10 bg-gradient-to-br from-[#062129] via-[#051822] to-[#0D162B] px-6 py-20 text-center sm:px-12 sm:py-28">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2">
            <div className="sknn-portal-1 absolute inset-0 rounded-full border border-teal-300/30" />
            <div className="sknn-portal-2 absolute inset-0 rounded-full border border-sky-400/25" />
            <div className="sknn-portal-3 absolute inset-0 rounded-full border border-violet-400/25" />
          </div>

          <div className="relative z-10 mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-teal-200 backdrop-blur-md">
              <Sparkles size={12} />
              Enter the analysis workspace
            </span>

            <h2 className="mt-6 text-[38px] font-black leading-[1.02] tracking-[-0.04em] text-white sm:text-[60px]">
              Ready to analyse
              <br />
              a{' '}
              <span className="sknn-display-italic bg-gradient-to-r from-[#2AF5D0] via-[#7DD3FC] to-[#C4B5FD] bg-clip-text text-[1.08em] text-transparent">
                dermoscopic
              </span>{' '}
              image?
            </h2>

            <p className="mx-auto mt-5 max-w-lg text-[14.5px] leading-[1.78] text-slate-300/85">
              Launch the workspace and explore soft-voting ensemble predictions
              alongside Grad-CAM explanations on your own dermoscopic image.
            </p>

            <div className="mt-10 flex justify-center">
              <MagneticButton
                onClick={() => goTo('analyze')}
                className="sknn-glow-btn group inline-flex items-center gap-3 rounded-full px-10 py-5 text-[14.5px] font-black tracking-wide"
              >
                <ScanLine size={20} strokeWidth={2.4} />
                Analyse an Image
                <ArrowRight
                  size={18}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </MagneticButton>
            </div>
          </div>
        </section>

        {/* ===============================================================
            9. UNCHANGED DISCLAIMER BANNER
        =============================================================== */}
        <div className="sknn-disclaimer-dark mt-10 overflow-hidden rounded-2xl">
          <DisclaimerBanner />
        </div>

        {/* ===============================================================
            10. MINIMAL FOOTER
        =============================================================== */}
        <footer className="mt-10 flex flex-col items-center justify-between gap-5 border-t border-white/10 py-8 sm:flex-row">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#2AF5D0] to-[#0284C7] text-[#031318]">
              <Microscope size={17} strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-xs font-extrabold tracking-[0.14em] text-white">
                SKNN · AI SKIN ANALYSIS
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                Academic research project · Team 27
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              onClick={() => goTo('research')}
              className="text-[11px] font-semibold text-slate-400 transition hover:text-teal-300"
            >
              Research
            </button>
            <button
              onClick={() => goTo('how-it-works')}
              className="text-[11px] font-semibold text-slate-400 transition hover:text-teal-300"
            >
              Methodology
            </button>
            <button
              onClick={() => goTo('evaluation')}
              className="text-[11px] font-semibold text-slate-400 transition hover:text-teal-300"
            >
              Evaluation
            </button>
          </div>

          <span className="text-[10px] text-slate-500">
            Research prototype · Not a diagnostic device
          </span>
        </footer>
      </div>
    </main>
  );
}