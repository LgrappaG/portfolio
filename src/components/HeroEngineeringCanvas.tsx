import { useCallback, useEffect, useMemo, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { PROFILE } from '@/data/commercial';
import { decodeBakedClouds } from '@/lib/hero/bakedClouds';
import {
  clearPointer,
  createParticleFieldState,
  setPointer,
  snapToShape,
  stepParticleField,
  triggerMorph,
  type ParticleFieldState,
} from '@/lib/hero/particleField';
import {
  computeStageLayout,
  createSpotlightRenderer,
  readSpotlightPalette,
  screenToStageLocal,
  type SpotlightPalette,
  type SpotlightRenderer,
  type StageLayout,
} from '@/lib/hero/webglSpotlight';

export function HeroEngineeringCanvas() {
  const prefersReducedMotion = useReducedMotion() ?? false;

  const { scrollY } = useScroll();
  const smoothScrollY = useSpring(scrollY, { stiffness: 85, damping: 24, mass: 0.35 });
  const heroOpacity = useTransform(smoothScrollY, [140, 760], [1, 0.15]);
  const heroY = useTransform(smoothScrollY, [140, 760], [0, -24]);

  const clouds = useMemo(() => decodeBakedClouds(), []);

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const fieldRef = useRef<ParticleFieldState | null>(null);
  if (!fieldRef.current) {
    fieldRef.current = createParticleFieldState(clouds, 0);
  }

  const rendererRef = useRef<SpotlightRenderer | null>(null);
  const layoutRef = useRef<StageLayout>(computeStageLayout(1280, 720, 1));
  const paletteRef = useRef<SpotlightPalette | null>(null);
  const isVisibleRef = useRef(true);

  const toggleHardwareMorph = useCallback(() => {
    const field = fieldRef.current;
    if (!field) return;

    const next: 0 | 1 = field.toShapeIndex === 0 ? 1 : 0;
    if (prefersReducedMotion) {
      snapToShape(field, next);
      if (rendererRef.current && paletteRef.current) {
        rendererRef.current.render(field, paletteRef.current);
      }
      return;
    }

    triggerMorph(field, next);
  }, [prefersReducedMotion]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const field = fieldRef.current;
    if (!section || !canvas || !field) return;

    paletteRef.current = readSpotlightPalette();

    const mountRenderer = () => {
      rendererRef.current?.dispose();
      const renderer = createSpotlightRenderer(canvas);
      rendererRef.current = renderer;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      layoutRef.current = renderer.resize(section.clientWidth, section.clientHeight, dpr);
      return renderer;
    };

    let renderer = mountRenderer();
    let rafId = 0;
    let lastTime = performance.now();

    const handleSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      layoutRef.current = renderer.resize(section.clientWidth, section.clientHeight, dpr);
      if (prefersReducedMotion && paletteRef.current) {
        renderer.render(field, paletteRef.current);
      }
    };

    const drawFrame = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      stepParticleField(field, dt, !prefersReducedMotion);

      if (paletteRef.current) {
        renderer.render(field, paletteRef.current);
      }

      if (!prefersReducedMotion && isVisibleRef.current) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const themeObserver = new MutationObserver(() => {
      paletteRef.current = readSpotlightPalette();
      if (prefersReducedMotion && paletteRef.current) {
        renderer.render(field, paletteRef.current);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const resizeObserver = new ResizeObserver(handleSize);
    resizeObserver.observe(section);

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisibleRef.current = entry ? entry.isIntersecting : true;
        if (isVisibleRef.current && !prefersReducedMotion && rafId === 0) {
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(drawFrame);
        } else if (!isVisibleRef.current && rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 },
    );
    io.observe(section);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleContextRestored = () => {
      renderer = mountRenderer();
      if (prefersReducedMotion && paletteRef.current) {
        renderer.render(field, paletteRef.current);
      } else if (isVisibleRef.current && rafId === 0) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    if (prefersReducedMotion) {
      snapToShape(field, field.toShapeIndex);
      if (paletteRef.current) {
        renderer.render(field, paletteRef.current);
      }
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      io.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [prefersReducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const section = sectionRef.current;
    const field = fieldRef.current;
    if (!section || !field) return;
    const rect = section.getBoundingClientRect();
    const local = screenToStageLocal(
      e.clientX - rect.left,
      e.clientY - rect.top,
      layoutRef.current,
    );
    setPointer(field, local.x, local.y);
  };

  const handlePointerLeave = () => {
    if (fieldRef.current) {
      clearPointer(fieldRef.current);
    }
  };

  const handleStageClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('a, button')) return;
    toggleHardwareMorph();
  };

  return (
    <motion.section
      ref={sectionRef}
      aria-label="Introduction and interactive 3D hardware spotlight stage"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleStageClick}
      style={prefersReducedMotion ? undefined : { opacity: heroOpacity, y: heroY }}
      className="relative w-full min-h-[calc(100vh-4rem)] bg-transparent overflow-hidden flex flex-col justify-end px-5 sm:px-10 lg:px-14 py-6 sm:py-9 touch-pan-y"
    >
      {/* Centered WebGL2 Volumetric Spotlight & Interactive True 3D Particle Sculpture */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Bottom-Left Editorial Poster Display */}
      <div className="relative z-10 flex flex-col justify-end pt-64 sm:pt-72 lg:pt-0">
        <div className="space-y-4 max-w-2xl">
          <p className="font-mono-tech text-xs text-[var(--accent)] tracking-wide">
            {PROFILE.fullName.toUpperCase()} // {PROFILE.location.toUpperCase()} · UTC+3
          </p>

          <h1 className="font-display font-bold text-4xl sm:text-6xl lg:text-[64px] leading-[1.03] text-[var(--text-primary)]">
            {PROFILE.role}.
          </h1>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a
              href="#work"
              className="ui-press inline-flex items-center gap-2 px-4 py-2.5 rounded font-mono-tech text-xs font-medium bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-90"
            >
              <span>Inspect Work &amp; Schematics</span>
              <ArrowRight size={14} />
            </a>

            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-press inline-flex items-center gap-1 text-sm text-[var(--text-primary)] hover:text-[var(--accent)] underline decoration-[var(--border-strong)] underline-offset-4"
            >
              <span>GitHub</span>
              <ArrowUpRight size={14} />
            </a>

            <a
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-press inline-flex items-center gap-1 text-sm text-[var(--text-primary)] hover:text-[var(--accent)] underline decoration-[var(--border-strong)] underline-offset-4"
            >
              <span>LinkedIn</span>
              <ArrowUpRight size={14} />
            </a>

            <a
              href={`mailto:${PROFILE.email}`}
              className="font-mono-tech text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors hidden sm:inline"
            >
              {PROFILE.email}
            </a>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
