import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Minus, Plus, RotateCcw } from 'lucide-react';
import { DISCIPLINES, DISCIPLINE_ORDER, PROJECTS, findProjectById } from '@/data/projects';
import { buildUniverseGraph } from '@/lib/universe/graphBuilder';
import {
  computeLabelPlacements,
  createInitialLayout,
  stepSimulation,
  type SimBody,
} from '@/lib/universe/physics';
import type { DisciplineId, ProjectEntry } from '@/types/portfolio';

type FilterOption = DisciplineId | 'all';

interface UniverseCanvasProps {
  mode: 'embedded' | 'fullscreen';
  focusId?: string | null;
  selectedIdExternal?: string | null;
  onSelectProject?: (project: ProjectEntry | null) => void;
}

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

interface ThemePalette {
  canvas: string;
  surface: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  inkByDiscipline: Record<DisciplineId, string>;
}

function readThemePalette(): ThemePalette {
  const styles = getComputedStyle(document.documentElement);
  const readVar = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;

  return {
    canvas: readVar('--bg-canvas', '#141110'),
    surface: readVar('--surface-solid', '#1B1715'),
    border: readVar('--border-line', 'rgba(237, 229, 216, 0.12)'),
    borderStrong: readVar('--border-strong', 'rgba(224, 138, 84, 0.42)'),
    textPrimary: readVar('--text-primary', '#EDE5D8'),
    textSecondary: readVar('--text-secondary', '#BFB5A8'),
    textMuted: readVar('--text-muted', '#8C8277'),
    accent: readVar('--accent', '#E08A54'),
    inkByDiscipline: {
      systems: readVar('--ink-systems', '#E08A54'),
      graphics: readVar('--ink-graphics', '#D9B382'),
      ai: readVar('--ink-ai', '#8FA893'),
      web: readVar('--ink-web', '#C96D5B'),
    },
  };
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.4;

export function UniverseCanvas({
  mode,
  focusId = null,
  selectedIdExternal,
  onSelectProject,
}: UniverseCanvasProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(() => {
    return findProjectById(focusId)?.id ?? null;
  });
  const [zoomPercent, setZoomPercent] = useState(100);
  const [paletteTick, setPaletteTick] = useState(0);

  const selectedId =
    selectedIdExternal !== undefined ? selectedIdExternal : internalSelectedId;

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bodiesRef = useRef<Map<string, SimBody>>(new Map());
  const worldOriginRef = useRef<{ x: number; y: number }>({ x: 420, y: 300 });
  const cameraRef = useRef<CameraState>({ x: 420, y: 300, zoom: 1 });
  const sizeRef = useRef<{ width: number; height: number }>({ width: 840, height: 600 });
  const hoveredIdRef = useRef<string | null>(null);
  const draggedIdRef = useRef<string | null>(null);
  const isPanningRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number; camX: number; camY: number }>({
    x: 0,
    y: 0,
    camX: 0,
    camY: 0,
  });
  const movedDistanceRef = useRef(0);
  const wakeRef = useRef<() => void>(() => {});
  const initializedCameraRef = useRef(false);

  const graph = useMemo(() => buildUniverseGraph(PROJECTS, filter), [filter]);

  // Sync palette when <html> dark class changes.
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setPaletteTick((t) => t + 1);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const target = findProjectById(focusId);
    if (!target) return;
    setInternalSelectedId(target.id);
    const body = bodiesRef.current.get(target.id);
    if (body) {
      cameraRef.current = { x: body.x, y: body.y, zoom: 1.15 };
      setZoomPercent(115);
      wakeRef.current();
    }
  }, [focusId]);

  const setZoomClamped = useCallback((nextZoom: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))));
    cameraRef.current.zoom = clamped;
    setZoomPercent(Math.round(clamped * 100));
    wakeRef.current();
  }, []);

  const getDefaultZoom = useCallback(
    (width: number) => (width < 640 ? 0.68 : mode === 'embedded' ? 0.86 : 1),
    [mode],
  );

  const resetView = useCallback(() => {
    const { width } = sizeRef.current;
    const defaultZoom = getDefaultZoom(width);
    cameraRef.current = {
      x: worldOriginRef.current.x,
      y: worldOriginRef.current.y,
      zoom: defaultZoom,
    };
    setZoomPercent(Math.round(defaultZoom * 100));
    wakeRef.current();
  }, [getDefaultZoom]);

  const selectProjectById = useCallback(
    (id: string | null) => {
      setInternalSelectedId(id);
      const found = findProjectById(id) ?? null;
      onSelectProject?.(found);
      if (id) {
        const body = bodiesRef.current.get(id);
        if (body) {
          cameraRef.current.x = body.x;
          cameraRef.current.y = body.y;
        }
      }
      wakeRef.current();
    },
    [onSelectProject],
  );

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    const initW = Math.max(320, Math.floor(rect.width));
    const initH = Math.max(320, Math.floor(rect.height));
    sizeRef.current = { width: initW, height: initH };
    worldOriginRef.current = { x: initW / 2, y: initH / 2 };

    if (!initializedCameraRef.current) {
      initializedCameraRef.current = true;
      const defaultZoom = getDefaultZoom(initW);
      cameraRef.current = { x: initW / 2, y: initH / 2, zoom: defaultZoom };
      setZoomPercent(Math.round(defaultZoom * 100));
    }

    bodiesRef.current = createInitialLayout(graph.nodes, initW, initH, bodiesRef.current);

    if (focusId) {
      const focusedBody = bodiesRef.current.get(focusId);
      if (focusedBody) {
        cameraRef.current = { x: focusedBody.x, y: focusedBody.y, zoom: 1.15 };
        setZoomPercent(115);
      }
    }

    let animationFrameId = 0;
    let settledFrames = 0;
    let isRunning = true;

    const palette = readThemePalette();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const bounds = container.getBoundingClientRect();
      const width = Math.max(320, Math.floor(bounds.width));
      const height = Math.max(320, Math.floor(bounds.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { width, height };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      settledFrames = 0;
      drawFrame();
    };

    const drawFrame = () => {
      animationFrameId = 0;
      const { width, height } = sizeRef.current;
      const cam = cameraRef.current;
      const bodies = bodiesRef.current;
      const bodyList = Array.from(bodies.values());
      const origin = worldOriginRef.current;

      const energy = stepSimulation(
        bodies,
        graph.edges,
        origin.x,
        origin.y,
        draggedIdRef.current,
      );

      // Subtle translucent clear so the poster backdrop remains softly felt
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = palette.canvas;
      ctx.globalAlpha = 0.78;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;

      const toScreen = (wx: number, wy: number) => ({
        x: (wx - cam.x) * cam.zoom + width / 2,
        y: (wy - cam.y) * cam.zoom + height / 2,
      });

      // Delicate astronomical / astrolabe calibration rings fitted cleanly inside viewport
      const centerPt = toScreen(origin.x, origin.y);
      const fitScale = Math.max(0.52, Math.min(1, Math.min(width, height) / 760));
      const orbitalRadii = [120 * fitScale, 225 * fitScale, 330 * fitScale];
      const outerR = 330 * fitScale * cam.zoom;

      ctx.save();
      // Faint cardinal axis hairlines
      ctx.strokeStyle = palette.border;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.moveTo(centerPt.x, 0);
      ctx.lineTo(centerPt.x, height);
      ctx.moveTo(0, centerPt.y);
      ctx.lineTo(width, centerPt.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Three concentric hairline rings
      orbitalRadii.forEach((r, idx) => {
        const sr = r * cam.zoom;
        ctx.beginPath();
        ctx.arc(centerPt.x, centerPt.y, sr, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 1 ? palette.borderStrong : palette.border;
        ctx.globalAlpha = idx === 1 ? 0.55 : 0.45;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // 72 radial tick marks on outer astrolabe ring
      for (let i = 0; i < 72; i++) {
        const angle = (i * Math.PI * 2) / 72;
        const isMajor = i % 3 === 0;
        const innerTick = outerR - (isMajor ? 9 : 4);
        ctx.beginPath();
        ctx.moveTo(
          centerPt.x + Math.cos(angle) * innerTick,
          centerPt.y + Math.sin(angle) * innerTick,
        );
        ctx.lineTo(
          centerPt.x + Math.cos(angle) * outerR,
          centerPt.y + Math.sin(angle) * outerR,
        );
        ctx.strokeStyle = isMajor ? palette.borderStrong : palette.border;
        ctx.globalAlpha = isMajor ? 0.65 : 0.35;
        ctx.lineWidth = isMajor ? 1.1 : 0.8;
        ctx.stroke();
      }

      // Subtle cardinal degree indicators
      const cardinals = [
        { angle: -Math.PI / 2, label: '000°' },
        { angle: 0, label: '090°' },
        { angle: Math.PI / 2, label: '180°' },
        { angle: Math.PI, label: '270°' },
      ];
      ctx.font = '400 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = palette.textMuted;
      ctx.globalAlpha = 0.75;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const c of cardinals) {
        const labelR = outerR + 16;
        ctx.fillText(
          c.label,
          centerPt.x + Math.cos(c.angle) * labelR,
          centerPt.y + Math.sin(c.angle) * labelR,
        );
      }

      // Center astrolabe pip
      ctx.beginPath();
      ctx.arc(centerPt.x, centerPt.y, 3.5, 0, Math.PI * 2);
      ctx.strokeStyle = palette.borderStrong;
      ctx.globalAlpha = 0.7;
      ctx.stroke();
      ctx.restore();

      const activeFocusId = selectedId ?? hoveredIdRef.current;
      const connectedIds = new Set<string>();
      if (activeFocusId) {
        connectedIds.add(activeFocusId);
        for (const edge of graph.edges) {
          if (edge.source === activeFocusId) connectedIds.add(edge.target);
          if (edge.target === activeFocusId) connectedIds.add(edge.source);
        }
      }

      // Draw edges calmly
      for (const edge of graph.edges) {
        const a = bodies.get(edge.source);
        const b = bodies.get(edge.target);
        if (!a || !b) continue;

        const pa = toScreen(a.x, a.y);
        const pb = toScreen(b.x, b.y);
        const isHighlighted =
          activeFocusId !== null &&
          (edge.source === activeFocusId || edge.target === activeFocusId);

        ctx.save();
        ctx.beginPath();
        if (edge.kind === 'discipline') {
          ctx.setLineDash([4, 4]);
        }
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = isHighlighted ? palette.accent : palette.border;
        ctx.globalAlpha = activeFocusId && !isHighlighted ? 0.2 : isHighlighted ? 0.9 : 0.7;
        ctx.lineWidth = isHighlighted ? 1.5 : 1;
        ctx.stroke();
        ctx.restore();
      }

      // Project nodes to screen space for collision-free label placement
      const screenBodies: SimBody[] = bodyList.map((b) => {
        const pt = toScreen(b.x, b.y);
        return {
          ...b,
          x: pt.x,
          y: pt.y,
          radius: Math.max(8, b.radius * Math.min(1.25, Math.max(0.8, cam.zoom))),
        };
      });

      // Draw ringed metallic nodes + 4-arc reticle on focus
      for (const node of screenBodies) {
        const ink = palette.inkByDiscipline[node.discipline];
        const isFocused = node.id === selectedId || node.id === hoveredIdRef.current;
        const dimmed = activeFocusId !== null && !connectedIds.has(node.id);

        ctx.save();
        ctx.globalAlpha = dimmed ? 0.28 : 1;

        if (isFocused) {
          const reticleR = node.radius + 6;
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 1.25;
          for (let q = 0; q < 4; q++) {
            const start = q * (Math.PI / 2) + 0.18;
            const end = (q + 1) * (Math.PI / 2) - 0.18;
            ctx.beginPath();
            ctx.arc(node.x, node.y, reticleR, start, end);
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = ink;
        ctx.fill();

        ctx.strokeStyle = palette.surface;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Subtle inner ring on featured/larger nodes
        ctx.beginPath();
        ctx.arc(node.x, node.y, Math.max(2, node.radius * 0.24), 0, Math.PI * 2);
        ctx.fillStyle = palette.surface;
        ctx.fill();

        ctx.restore();
      }

      // Non-overlapping label boxes
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      const placements = computeLabelPlacements(
        screenBodies,
        (text) => ctx.measureText(text).width,
        { width, height },
      );

      for (const node of screenBodies) {
        const placement = placements.get(node.id);
        if (!placement) continue;

        const isFocused = node.id === selectedId || node.id === hoveredIdRef.current;
        const dimmed = activeFocusId !== null && !connectedIds.has(node.id);

        ctx.save();
        ctx.globalAlpha = dimmed ? 0.3 : 1;
        ctx.font = isFocused
          ? '600 11.5px "IBM Plex Mono", monospace'
          : '500 11px "IBM Plex Mono", monospace';

        const boxLeft =
          placement.align === 'center'
            ? placement.x - placement.width / 2
            : placement.align === 'right'
              ? placement.x - placement.width
              : placement.x;
        const boxTop = placement.y - 12;

        ctx.fillStyle = palette.surface;
        ctx.fillRect(boxLeft, boxTop, placement.width, placement.height);
        ctx.strokeStyle = isFocused ? palette.accent : palette.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(boxLeft + 0.5, boxTop + 0.5, placement.width - 1, placement.height - 1);

        ctx.fillStyle = palette.textPrimary;
        ctx.textAlign = placement.align;
        ctx.textBaseline = 'middle';
        const textX =
          placement.align === 'left'
            ? placement.x + 5
            : placement.align === 'right'
              ? placement.x - 5
              : placement.x;
        ctx.fillText(node.name, textX, boxTop + placement.height / 2);
        ctx.restore();
      }

      if (draggedIdRef.current || isPanningRef.current || energy > 0.04) {
        settledFrames = 0;
      } else {
        settledFrames += 1;
      }

      if (isRunning && settledFrames < 40) {
        if (animationFrameId === 0) {
          animationFrameId = window.requestAnimationFrame(drawFrame);
        }
      } else {
        animationFrameId = 0;
      }
    };

    const startLoop = () => {
      if (!isRunning) return;
      if (animationFrameId === 0) {
        animationFrameId = window.requestAnimationFrame(drawFrame);
      }
    };

    wakeRef.current = () => {
      settledFrames = 0;
      startLoop();
    };

    resizeCanvas();
    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(container);

    const onWheelNative = (e: WheelEvent) => {
      if (mode !== 'fullscreen' && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      setZoomClamped(cameraRef.current.zoom * factor);
    };
    canvas.addEventListener('wheel', onWheelNative, { passive: false });

    return () => {
      isRunning = false;
      if (animationFrameId !== 0) {
        window.cancelAnimationFrame(animationFrameId);
      }
      canvas.removeEventListener('wheel', onWheelNative);
      resizeObserver.disconnect();
    };
  }, [graph, selectedId, paletteTick, focusId, getDefaultZoom, mode, setZoomClamped]);

  const getWorldCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { wx: 0, wy: 0, sx: 0, sy: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { width, height } = sizeRef.current;
    const cam = cameraRef.current;
    return {
      wx: (sx - width / 2) / cam.zoom + cam.x,
      wy: (sy - height / 2) / cam.zoom + cam.y,
      sx,
      sy,
    };
  };

  const hitTestNode = (wx: number, wy: number): SimBody | null => {
    const hitPad = 8 / cameraRef.current.zoom;
    for (const body of bodiesRef.current.values()) {
      const dx = wx - body.x;
      const dy = wy - body.y;
      if (dx * dx + dy * dy <= (body.radius + hitPad) ** 2) {
        return body;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { wx, wy, sx, sy } = getWorldCoords(e.clientX, e.clientY);
    const hit = hitTestNode(wx, wy);

    movedDistanceRef.current = 0;
    pointerStartRef.current = {
      x: sx,
      y: sy,
      camX: cameraRef.current.x,
      camY: cameraRef.current.y,
    };

    if (hit) {
      draggedIdRef.current = hit.id;
    } else {
      isPanningRef.current = true;
    }
    wakeRef.current();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { wx, wy, sx, sy } = getWorldCoords(e.clientX, e.clientY);
    const dx = sx - pointerStartRef.current.x;
    const dy = sy - pointerStartRef.current.y;
    movedDistanceRef.current = Math.max(movedDistanceRef.current, Math.hypot(dx, dy));

    if (draggedIdRef.current) {
      const body = bodiesRef.current.get(draggedIdRef.current);
      if (body) {
        body.x = wx;
        body.y = wy;
        body.vx = 0;
        body.vy = 0;
        wakeRef.current();
      }
      return;
    }

    if (isPanningRef.current) {
      const cam = cameraRef.current;
      cam.x = pointerStartRef.current.camX - dx / cam.zoom;
      cam.y = pointerStartRef.current.camY - dy / cam.zoom;
      wakeRef.current();
      return;
    }

    const hit = hitTestNode(wx, wy);
    const nextHover = hit?.id ?? null;
    if (hoveredIdRef.current !== nextHover) {
      hoveredIdRef.current = nextHover;
      if (canvasRef.current) {
        canvasRef.current.style.cursor = nextHover ? 'pointer' : 'grab';
      }
      wakeRef.current();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasClick = movedDistanceRef.current < 5;
    const draggedId = draggedIdRef.current;
    draggedIdRef.current = null;
    isPanningRef.current = false;

    if (wasClick) {
      if (draggedId) {
        selectProjectById(draggedId);
      } else {
        const { wx, wy } = getWorldCoords(e.clientX, e.clientY);
        const hit = hitTestNode(wx, wy);
        selectProjectById(hit ? hit.id : null);
      }
    }
    wakeRef.current();
  };

  return (
    <div className="flex flex-col h-full min-h-0 border border-[var(--border-line)] bg-[var(--surface-glass)] backdrop-blur-md">
      {/* Quiet Editorial Toolbar */}
      <div className="border-b border-[var(--border-line)] px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {mode === 'fullscreen' && (
            <h1 className="font-serif-display text-xl text-[var(--text-primary)] mr-1">
              Universe
            </h1>
          )}

          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`ui-press text-xs cursor-pointer ${
              filter === 'all'
                ? 'text-[var(--text-primary)] font-medium underline decoration-[var(--accent)] underline-offset-4'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            All ({PROJECTS.length})
          </button>

          {DISCIPLINE_ORDER.map((id) => {
            const meta = DISCIPLINES[id];
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`ui-press inline-flex items-center gap-1.5 text-xs cursor-pointer ${
                  active
                    ? 'text-[var(--text-primary)] font-medium underline decoration-[var(--accent)] underline-offset-4'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: `var(${meta.inkVar})` }}
                />
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor={`universe-node-jump-${mode}`} className="sr-only">
            Jump to repository node
          </label>
          <select
            id={`universe-node-jump-${mode}`}
            value={selectedId ?? ''}
            onChange={(e) => selectProjectById(e.target.value || null)}
            className="px-2.5 py-1 font-mono-tech text-xs border border-[var(--border-line)] bg-[var(--surface-solid)] text-[var(--text-primary)] cursor-pointer"
          >
            <option value="">Jump to node ({graph.nodes.length})</option>
            {graph.nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.name}
              </option>
            ))}
          </select>

          <div className="flex items-center border border-[var(--border-line)] bg-[var(--surface-solid)] font-mono-tech text-xs">
            <button
              type="button"
              onClick={() => setZoomClamped(cameraRef.current.zoom - 0.15)}
              aria-label="Zoom out"
              className="ui-press p-1.5 hover:bg-[var(--surface-hover)] text-[var(--text-primary)] border-r border-[var(--border-line)] cursor-pointer"
            >
              <Minus size={14} />
            </button>
            <span
              data-testid="universe-zoom-readout"
              className="px-2.5 min-w-[50px] text-center text-[var(--text-secondary)] tabular-nums"
            >
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={() => setZoomClamped(cameraRef.current.zoom + 0.15)}
              aria-label="Zoom in"
              className="ui-press p-1.5 hover:bg-[var(--surface-hover)] text-[var(--text-primary)] border-l border-[var(--border-line)] cursor-pointer"
            >
              <Plus size={14} />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset zoom and center view"
              className="ui-press p-1.5 hover:bg-[var(--surface-hover)] text-[var(--text-primary)] border-l border-[var(--border-line)] cursor-pointer"
            >
              <RotateCcw size={14} />
            </button>
          </div>

          {mode === 'embedded' && (
            <Link
              to="/universe"
              className="ui-press inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[var(--border-strong)] bg-[var(--surface-solid)] text-[var(--text-primary)] hover:text-[var(--accent)]"
            >
              <span>Fullscreen Universe</span>
              <ArrowUpRight size={13} />
            </Link>
          )}
        </div>
      </div>

      {/* Interactive Canvas */}
      <div
        ref={containerRef}
        className={`flex-1 relative min-w-0 ${mode === 'embedded' ? 'min-h-[410px]' : 'min-h-[360px]'}`}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          aria-label="Interactive repository relationship graph"
          className="block w-full h-full touch-none"
        />
      </div>

      {/* Non-overlapping Bottom Legend Bar */}
      <div className="border-t border-[var(--border-line)] px-4 sm:px-5 py-1.5 font-mono-tech text-[11px] text-[var(--text-secondary)] flex flex-wrap gap-x-4 gap-y-1">
        <span>{graph.nodes.length} repos</span>
        <span>{graph.edges.length} links</span>
        <span>Solid: shared language</span>
        <span>Dashed: shared discipline</span>
      </div>
    </div>
  );
}
