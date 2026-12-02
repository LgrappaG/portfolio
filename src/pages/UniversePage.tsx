import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { DISCIPLINES, DISCIPLINE_ORDER, PROJECTS, findProjectById } from '@/data/projects';
import { buildUniverseGraph } from '@/lib/universe/graphBuilder';
import {
  computeLabelPlacements,
  createInitialLayout,
  stepSimulation,
  type SimBody,
} from '@/lib/universe/physics';
import { ProjectInspector } from '@/components/ProjectInspector';
import type { DisciplineId, ProjectEntry } from '@/types/portfolio';

type FilterOption = DisciplineId | 'all';

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

interface ThemePalette {
  canvas: string;
  surface: string;
  grid: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  inkByDiscipline: Record<DisciplineId, string>;
}

function readThemePalette(): ThemePalette {
  const styles = getComputedStyle(document.documentElement);
  const readVar = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;

  return {
    canvas: readVar('--bg-canvas', '#0E1014'),
    surface: readVar('--bg-surface', '#14171E'),
    grid: readVar('--border-line', '#252B37'),
    border: readVar('--border-line', '#252B37'),
    borderStrong: readVar('--border-strong', '#4A5568'),
    textPrimary: readVar('--text-primary', '#ECEFF4'),
    textSecondary: readVar('--text-secondary', '#9CA6B5'),
    inkByDiscipline: {
      systems: readVar('--ink-systems', '#F06443'),
      graphics: readVar('--ink-graphics', '#5A96FF'),
      ai: readVar('--ink-ai', '#2EC49D'),
      web: readVar('--ink-web', '#E5A93B'),
    },
  };
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.4;

export function UniversePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const focusParam = searchParams.get('focus');

  const [filter, setFilter] = useState<FilterOption>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    return findProjectById(focusParam)?.id ?? null;
  });
  const [zoomPercent, setZoomPercent] = useState(100);
  const [paletteTick, setPaletteTick] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bodiesRef = useRef<Map<string, SimBody>>(new Map());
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

  const graph = useMemo(() => buildUniverseGraph(PROJECTS, filter), [filter]);

  const selectedProject: ProjectEntry | undefined = useMemo(
    () => findProjectById(selectedId),
    [selectedId],
  );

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

  // Center camera on ?focus=<id> when entering from Work page.
  useEffect(() => {
    const target = findProjectById(focusParam);
    if (!target) return;
    setSelectedId(target.id);
    const body = bodiesRef.current.get(target.id);
    if (body) {
      cameraRef.current = { x: body.x, y: body.y, zoom: 1.15 };
      setZoomPercent(115);
      wakeRef.current();
    }
  }, [focusParam]);

  const setZoomClamped = useCallback((nextZoom: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))));
    cameraRef.current.zoom = clamped;
    setZoomPercent(Math.round(clamped * 100));
    wakeRef.current();
  }, []);

  const getDefaultZoom = (width: number) => (width < 640 ? 0.68 : 1);

  const resetView = useCallback(() => {
    const { width, height } = sizeRef.current;
    const defaultZoom = getDefaultZoom(width);
    cameraRef.current = { x: width / 2, y: height / 2, zoom: defaultZoom };
    setZoomPercent(Math.round(defaultZoom * 100));
    wakeRef.current();
  }, []);

  const selectProjectById = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      if (id) {
        setSearchParams({ focus: id }, { replace: true });
        const body = bodiesRef.current.get(id);
        if (body) {
          cameraRef.current.x = body.x;
          cameraRef.current.y = body.y;
        }
      } else {
        setSearchParams({}, { replace: true });
      }
      wakeRef.current();
    },
    [setSearchParams],
  );

  // Initialize bodies and maintain ResizeObserver + physics loop.
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    const initW = Math.max(320, rect.width);
    const initH = Math.max(320, rect.height);
    sizeRef.current = { width: initW, height: initH };
    if (cameraRef.current.x === 420 && cameraRef.current.y === 300) {
      const defaultZoom = getDefaultZoom(initW);
      cameraRef.current = { x: initW / 2, y: initH / 2, zoom: defaultZoom };
      setZoomPercent(Math.round(defaultZoom * 100));
    }

    bodiesRef.current = createInitialLayout(graph.nodes, initW, initH, bodiesRef.current);

    if (focusParam) {
      const focusedBody = bodiesRef.current.get(focusParam);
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
      startLoop();
    };

    const drawFrame = () => {
      const { width, height } = sizeRef.current;
      const cam = cameraRef.current;
      const bodies = bodiesRef.current;
      const bodyList = Array.from(bodies.values());

      // Step physics simulation until kinetic energy settles.
      const energy = stepSimulation(
        bodies,
        graph.edges,
        width / 2,
        height / 2,
        draggedIdRef.current,
      );

      // Clear background
      ctx.fillStyle = palette.canvas;
      ctx.fillRect(0, 0, width, height);

      // Draw subtle engineering grid in screen space tied to world camera
      const gridStep = 48 * cam.zoom;
      if (gridStep >= 18) {
        ctx.save();
        ctx.strokeStyle = palette.grid;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1;
        const offsetX = (((width / 2 - cam.x * cam.zoom) % gridStep) + gridStep) % gridStep;
        const offsetY = (((height / 2 - cam.y * cam.zoom) % gridStep) + gridStep) % gridStep;
        ctx.beginPath();
        for (let gx = offsetX; gx < width; gx += gridStep) {
          ctx.moveTo(Math.round(gx) + 0.5, 0);
          ctx.lineTo(Math.round(gx) + 0.5, height);
        }
        for (let gy = offsetY; gy < height; gy += gridStep) {
          ctx.moveTo(0, Math.round(gy) + 0.5);
          ctx.lineTo(width, Math.round(gy) + 0.5);
        }
        ctx.stroke();
        ctx.restore();
      }

      const activeFocusId = selectedId ?? hoveredIdRef.current;
      const connectedIds = new Set<string>();
      if (activeFocusId) {
        connectedIds.add(activeFocusId);
        for (const edge of graph.edges) {
          if (edge.source === activeFocusId) connectedIds.add(edge.target);
          if (edge.target === activeFocusId) connectedIds.add(edge.source);
        }
      }

      const toScreen = (wx: number, wy: number) => ({
        x: (wx - cam.x) * cam.zoom + width / 2,
        y: (wy - cam.y) * cam.zoom + height / 2,
      });

      // Draw edges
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
        ctx.strokeStyle = isHighlighted ? palette.borderStrong : palette.border;
        ctx.globalAlpha = activeFocusId && !isHighlighted ? 0.25 : isHighlighted ? 0.95 : 0.75;
        ctx.lineWidth = isHighlighted ? 1.75 : 1;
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

      // Draw nodes
      for (const node of screenBodies) {
        const ink = palette.inkByDiscipline[node.discipline];
        const isFocused = node.id === selectedId || node.id === hoveredIdRef.current;
        const dimmed = activeFocusId !== null && !connectedIds.has(node.id);

        ctx.save();
        ctx.globalAlpha = dimmed ? 0.32 : 1;

        // Outer square/ring marker for selected or hovered node
        if (isFocused) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.radius + 5, 0, Math.PI * 2);
          ctx.strokeStyle = palette.textPrimary;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Node fill
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = ink;
        ctx.fill();

        // Crisp 1px border
        ctx.strokeStyle = palette.surface;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();
      }

      // Compute non-overlapping label boxes in screen space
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
        ctx.globalAlpha = dimmed ? 0.35 : 1;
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
        ctx.strokeStyle = isFocused ? palette.borderStrong : palette.border;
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
        animationFrameId = window.requestAnimationFrame(drawFrame);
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

    return () => {
      isRunning = false;
      if (animationFrameId !== 0) {
        window.cancelAnimationFrame(animationFrameId);
      }
      resizeObserver.disconnect();
    };
  }, [graph, selectedId, paletteTick, focusParam]);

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

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoomClamped(cameraRef.current.zoom * factor);
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] lg:h-screen flex flex-col bg-[var(--bg-canvas)] overflow-hidden">
      {/* Top Toolbar */}
      <div className="border-b border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <h1 className="font-bold text-sm tracking-tight text-[var(--text-primary)] mr-2">
            Universe Graph
          </h1>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-2.5 py-1 font-mono-tech text-xs border transition-colors cursor-pointer ${
              filter === 'all'
                ? 'bg-[var(--accent-solid)] text-[var(--accent-solid-text)] border-[var(--accent-solid)]'
                : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-line)] hover:border-[var(--border-strong)]'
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
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono-tech text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-solid)] text-[var(--accent-solid-text)] border-[var(--accent-solid)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-line)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2 h-2 shrink-0"
                  style={{
                    backgroundColor: active
                      ? 'var(--accent-solid-text)'
                      : `var(${meta.inkVar})`,
                  }}
                />
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="universe-node-jump" className="sr-only">
            Jump to repository node
          </label>
          <select
            id="universe-node-jump"
            value={selectedId ?? ''}
            onChange={(e) => selectProjectById(e.target.value || null)}
            className="px-2.5 py-1 font-mono-tech text-xs border border-[var(--border-line)] bg-[var(--bg-canvas)] text-[var(--text-primary)] cursor-pointer"
          >
            <option value="">Select node ({graph.nodes.length})</option>
            {graph.nodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.name}
              </option>
            ))}
          </select>

          <div className="flex items-center border border-[var(--border-line)] bg-[var(--bg-canvas)] font-mono-tech text-xs">
            <button
              type="button"
              onClick={() => setZoomClamped(cameraRef.current.zoom - 0.15)}
              aria-label="Zoom out"
              className="p-1.5 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border-r border-[var(--border-line)] cursor-pointer"
            >
              <Minus size={14} />
            </button>
            <span
              data-testid="universe-zoom-readout"
              className="px-2.5 min-w-[54px] text-center text-[var(--text-secondary)]"
            >
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={() => setZoomClamped(cameraRef.current.zoom + 0.15)}
              aria-label="Zoom in"
              className="p-1.5 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border-l border-[var(--border-line)] cursor-pointer"
            >
              <Plus size={14} />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset zoom and center view"
              className="p-1.5 hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border-l border-[var(--border-line)] cursor-pointer"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Canvas + Inspector Drawer */}
      <div className="flex-1 relative flex min-h-0">
        <div ref={containerRef} className="flex-1 relative min-w-0 min-h-0">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onWheel={handleWheel}
            aria-label="Interactive repository relationship graph"
            className="block w-full h-full touch-none"
          />

          {/* Compact Legend Bar */}
          <div className="pointer-events-none absolute left-3 bottom-3 border border-[var(--border-line)] bg-[var(--bg-surface)]/95 px-3 py-2 font-mono-tech text-[11px] text-[var(--text-secondary)] flex flex-wrap gap-x-4 gap-y-1">
            <span>{graph.nodes.length} nodes</span>
            <span>{graph.edges.length} edges</span>
            <span>Solid wire: shared language</span>
            <span>Dashed wire: shared discipline</span>
          </div>
        </div>

        {selectedProject && (
          <div className="absolute inset-0 z-20 lg:static lg:inset-auto lg:w-[390px] lg:shrink-0 border-l border-[var(--border-line)] bg-[var(--bg-surface)] overflow-y-auto">
            <ProjectInspector
              project={selectedProject}
              mode="universe"
              onClose={() => selectProjectById(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
