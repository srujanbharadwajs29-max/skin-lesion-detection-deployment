import { useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  BrainCircuit,
  ChevronRight,
  CircleHelp,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Microscope,
  ScanLine,
  ShieldCheck,
  X,
} from 'lucide-react';

import type { RouteId } from '../types/api';

interface LayoutProps {
  activeRoute: RouteId;
  onNavigate: (route: RouteId) => void;
  children: ReactNode;
}

const NAV_ITEMS = [
  { id: 'home', label: 'Overview', icon: LayoutDashboard },
  { id: 'analyze', label: 'Image Analysis', icon: ScanLine },
  { id: 'evaluation', label: 'Model Evaluation', icon: BarChart3 },
  { id: 'how-it-works', label: 'Methodology', icon: BrainCircuit },
  { id: 'research', label: 'Research', icon: BookOpen },
  { id: 'admin', label: 'Administration', icon: FlaskConical },
] as const;

export function Layout({
  activeRoute,
  onNavigate,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (route: RouteId) => {
    onNavigate(route);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeItem = NAV_ITEMS.find(
    (item) => item.id === activeRoute
  );

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900">

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#101C2E] text-white transition-transform duration-300 ${
          mobileMenuOpen
            ? 'translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >

        {/* Logo */}
        <div className="flex h-[88px] items-center justify-between border-b border-white/10 px-6">

          <button
            onClick={() => handleNav('home')}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-400 text-[#101C2E]">
              <Microscope size={25} />
            </div>

            <div>
              <h1 className="text-[15px] font-bold tracking-tight">
                DermAI
              </h1>
              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[2px] text-slate-400">
                Intelligence Platform
              </p>
            </div>
          </button>

          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 lg:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Project label */}
        <div className="px-6 pb-3 pt-8">
          <p className="text-[10px] font-bold uppercase tracking-[2px] text-slate-500">
            Workspace
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3">

          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-[13px] font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-teal-400 text-[#102033] shadow-lg shadow-teal-950/20'
                    : 'text-slate-400 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                <Icon size={18} strokeWidth={2} />

                <span className="flex-1">
                  {item.label}
                </span>

                {isActive && (
                  <ChevronRight size={16} />
                )}
              </button>
            );
          })}

        </nav>

        {/* System status */}
        <div className="mx-4 mb-5 rounded-xl border border-white/10 bg-white/[0.04] p-4">

          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck size={17} className="text-teal-400" />

            <span className="text-xs font-semibold text-white">
              AI System
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />

            <span className="text-[11px] text-slate-400">
              Local screening platform
            </span>
          </div>

          <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
            Research prototype for skin lesion analysis.
          </p>
        </div>

        {/* Sidebar footer */}
        <div className="border-t border-white/10 px-6 py-4">
          <p className="text-[10px] text-slate-500">
            CALIBRATED AI DERMOSCOPY
          </p>
          <p className="mt-1 text-[10px] text-slate-600">
            Academic Project · 2026–2027
          </p>
        </div>

      </aside>

      {/* MAIN AREA */}
      <div className="min-h-screen lg:ml-[260px]">

        {/* TOP HEADER */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl sm:px-8">

          <div className="flex items-center gap-4">

            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[1.8px] text-slate-400">
                Medical AI Platform
              </p>

              <h2 className="mt-1 text-base font-bold tracking-tight text-[#15243A] sm:text-lg">
                {activeItem?.label ?? 'Overview'}
              </h2>
            </div>

          </div>

          <div className="flex items-center gap-3 sm:gap-5">

            <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-[11px] font-semibold text-emerald-700">
                Local System
              </span>
            </div>

            <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-[#E8F5F4] text-teal-700 sm:flex">
              <Activity size={18} />
            </div>

          </div>

        </header>

        {/* PAGE CONTENT */}
        <main
          id="main-content"
          className="min-h-[calc(100vh-76px)]"
        >
          {children}
        </main>

        {/* FOOTER */}
        <footer className="border-t border-slate-200 bg-white px-5 py-8 sm:px-8">

          <div className="flex flex-col justify-between gap-6 md:flex-row">

            <div>
              <div className="flex items-center gap-2">
                <Microscope size={17} className="text-teal-600" />

                <p className="text-sm font-bold text-slate-800">
                  Calibrated AI Skin Lesion Analysis
                </p>
              </div>

              <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-500">
                Maharaja Institute of Technology Mysore ·
                Department of Computer Science and Engineering
                (Artificial Intelligence).
              </p>

              <p className="mt-2 text-[11px] text-slate-400">
                Project Team 27 · Academic Year 2026–2027
              </p>
            </div>

            <div className="flex flex-col gap-2 md:text-right">
              <div className="flex items-center gap-2 text-xs text-slate-500 md:justify-end">
                <CircleHelp size={14} />
                Research and screening support
              </div>

              <p className="max-w-sm text-[11px] leading-relaxed text-slate-400 md:text-right">
                This application is an academic research prototype.
                It is not clinically approved and must not be used
                as a substitute for professional medical diagnosis.
              </p>
            </div>

          </div>

          <div className="mt-7 border-t border-slate-100 pt-5 text-center text-[10px] text-slate-400">
            © 2026 Calibrated AI Dermoscopy · Academic Research Project
          </div>

        </footer>

      </div>
    </div>
  );
}