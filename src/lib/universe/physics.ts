import type { DisciplineId, GraphEdge, GraphNode } from '@/types/portfolio';

export interface SimBody {
  id: string;
  name: string;
  discipline: DisciplineId;
  radius: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface LabelPlacement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  align: 'center' | 'left' | 'right';
}

const QUADRANT_OFFSETS: Record<DisciplineId, { dx: number; dy: number }> = {
  systems: { dx: -0.24, dy: -0.2 },
  graphics: { dx: 0.24, dy: -0.2 },
  ai: { dx: -0.24, dy: 0.2 },
  web: { dx: 0.24, dy: 0.2 },
};

export function createInitialLayout(
  nodes: GraphNode[],
  width: number,
  height: number,
  existing?: Map<string, SimBody>,
): Map<string, SimBody> {
  const result = new Map<string, SimBody>();
  const safeW = Math.max(width, 480);
  const safeH = Math.max(height, 420);
  const centerX = safeW / 2;
  const centerY = safeH / 2;

  const grouped = new Map<DisciplineId, GraphNode[]>();
  for (const node of nodes) {
    const list = grouped.get(node.discipline) ?? [];
    list.push(node);
    grouped.set(node.discipline, list);
  }

  for (const node of nodes) {
    const prev = existing?.get(node.id);
    if (prev) {
      result.set(node.id, {
        ...prev,
        name: node.name,
        discipline: node.discipline,
        radius: node.radius,
      });
      continue;
    }

    const group = grouped.get(node.discipline) ?? [node];
    const indexInGroup = Math.max(0, group.findIndex((n) => n.id === node.id));
    const offset = QUADRANT_OFFSETS[node.discipline];
    const anchorX = centerX + offset.dx * safeW;
    const anchorY = centerY + offset.dy * safeH;
    const ringRadius = group.length === 1 ? 0 : 72 + indexInGroup * 14;
    const angle = (indexInGroup / Math.max(1, group.length)) * Math.PI * 2;

    result.set(node.id, {
      id: node.id,
      name: node.name,
      discipline: node.discipline,
      radius: node.radius,
      x: anchorX + Math.cos(angle) * ringRadius,
      y: anchorY + Math.sin(angle) * ringRadius,
      vx: 0,
      vy: 0,
    });
  }

  return result;
}

export function stepSimulation(
  bodies: Map<string, SimBody>,
  edges: GraphEdge[],
  centerX: number,
  centerY: number,
  pinnedId?: string | null,
): number {
  const list = Array.from(bodies.values());
  if (list.length === 0) return 0;

  const forces = new Map<string, { fx: number; fy: number }>();
  for (const body of list) {
    forces.set(body.id, { fx: 0, fy: 0 });
  }

  const repulsionStrength = 22000;
  const minSeparation = 118;

  // Pairwise Coulomb repulsion + minimum spacing guard.
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (!b) continue;

      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let distSq = dx * dx + dy * dy;

      if (distSq < 1) {
        dx = 1 + (i % 3);
        dy = 1 + (j % 3);
        distSq = dx * dx + dy * dy;
      }

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;

      let force = repulsionStrength / Math.max(distSq, 640);
      if (dist < minSeparation) {
        force += (minSeparation - dist) * 0.25;
      }

      const fa = forces.get(a.id);
      const fb = forces.get(b.id);
      if (fa && fb) {
        fa.fx -= nx * force;
        fa.fy -= ny * force;
        fb.fx += nx * force;
        fb.fy += ny * force;
      }
    }
  }

  // Spring attraction along edges.
  for (const edge of edges) {
    const source = bodies.get(edge.source);
    const target = bodies.get(edge.target);
    if (!source || !target) continue;

    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    const restLength = edge.kind === 'runtime' ? 165 : 190;
    const stiffness = edge.kind === 'runtime' ? 0.016 : 0.009;
    const stretch = dist - restLength;
    const force = stretch * stiffness;
    const nx = dx / dist;
    const ny = dy / dist;

    const fs = forces.get(source.id);
    const ft = forces.get(target.id);
    if (fs && ft) {
      fs.fx += nx * force;
      fs.fy += ny * force;
      ft.fx -= nx * force;
      ft.fy -= ny * force;
    }
  }

  // Gentle centering pull and velocity integration.
  const gravity = 0.011;
  const damping = 0.84;
  const maxVelocity = 10;
  let totalEnergy = 0;

  for (const body of list) {
    if (pinnedId && body.id === pinnedId) {
      body.vx = 0;
      body.vy = 0;
      continue;
    }

    const f = forces.get(body.id);
    if (!f) continue;

    f.fx += (centerX - body.x) * gravity;
    f.fy += (centerY - body.y) * gravity;

    body.vx = (body.vx + f.fx) * damping;
    body.vy = (body.vy + f.fy) * damping;

    const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy);
    if (speed > maxVelocity) {
      body.vx = (body.vx / speed) * maxVelocity;
      body.vy = (body.vy / speed) * maxVelocity;
    }

    body.x += body.vx;
    body.y += body.vy;

    totalEnergy += body.vx * body.vx + body.vy * body.vy;
  }

  return totalEnergy;
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

function boxesOverlap(a: Box, b: Box, pad = 4): boolean {
  return !(
    a.right + pad < b.left ||
    a.left - pad > b.right ||
    a.bottom + pad < b.top ||
    a.top - pad > b.bottom
  );
}

export function computeLabelPlacements(
  bodies: SimBody[],
  measureTextWidth: (text: string) => number,
  bounds?: { width: number; height: number },
): Map<string, LabelPlacement> {
  const placedLabels: Box[] = [];
  const placements = new Map<string, LabelPlacement>();

  // Reserve node circles as occupied boxes so labels do not cover neighboring nodes.
  const nodeBoxes: Array<{ id: string; box: Box }> = bodies.map((body) => ({
    id: body.id,
    box: {
      left: body.x - body.radius - 2,
      top: body.y - body.radius - 2,
      right: body.x + body.radius + 2,
      bottom: body.y + body.radius + 2,
    },
  }));

  const labelHeight = 16;
  const sorted = [...bodies].sort((a, b) => a.y - b.y || a.x - b.x);

  for (const body of sorted) {
    const textW = Math.ceil(measureTextWidth(body.name)) + 10;

    const candidates: Array<{
      x: number;
      y: number;
      align: LabelPlacement['align'];
      box: Box;
    }> = [
      // Below node (default)
      {
        x: body.x,
        y: body.y + body.radius + 14,
        align: 'center',
        box: {
          left: body.x - textW / 2,
          top: body.y + body.radius + 5,
          right: body.x + textW / 2,
          bottom: body.y + body.radius + 5 + labelHeight,
        },
      },
      // Above node
      {
        x: body.x,
        y: body.y - body.radius - 10,
        align: 'center',
        box: {
          left: body.x - textW / 2,
          top: body.y - body.radius - 5 - labelHeight,
          right: body.x + textW / 2,
          bottom: body.y - body.radius - 5,
        },
      },
      // Right of node
      {
        x: body.x + body.radius + 10,
        y: body.y + 4,
        align: 'left',
        box: {
          left: body.x + body.radius + 8,
          top: body.y - labelHeight / 2,
          right: body.x + body.radius + 8 + textW,
          bottom: body.y + labelHeight / 2,
        },
      },
      // Left of node
      {
        x: body.x - body.radius - 10,
        y: body.y + 4,
        align: 'right',
        box: {
          left: body.x - body.radius - 8 - textW,
          top: body.y - labelHeight / 2,
          right: body.x - body.radius - 8,
          bottom: body.y + labelHeight / 2,
        },
      },
      // Further below fallback
      {
        x: body.x,
        y: body.y + body.radius + 32,
        align: 'center',
        box: {
          left: body.x - textW / 2,
          top: body.y + body.radius + 23,
          right: body.x + textW / 2,
          bottom: body.y + body.radius + 23 + labelHeight,
        },
      },
      // Further above fallback
      {
        x: body.x,
        y: body.y - body.radius - 28,
        align: 'center',
        box: {
          left: body.x - textW / 2,
          top: body.y - body.radius - 23 - labelHeight,
          right: body.x + textW / 2,
          bottom: body.y - body.radius - 23,
        },
      },
    ];

    let chosen = candidates[0]!;
    for (const candidate of candidates) {
      const outOfBounds = bounds
        ? candidate.box.left < 6 ||
          candidate.box.right > bounds.width - 6 ||
          candidate.box.top < 6 ||
          candidate.box.bottom > bounds.height - 6
        : false;
      const hitsLabel = placedLabels.some((existing) => boxesOverlap(candidate.box, existing, 4));
      const hitsOtherNode = nodeBoxes.some(
        (nb) => nb.id !== body.id && boxesOverlap(candidate.box, nb.box, 3),
      );
      if (!outOfBounds && !hitsLabel && !hitsOtherNode) {
        chosen = candidate;
        break;
      }
    }

    if (bounds) {
      if (chosen.box.right > bounds.width - 6) {
        const shift = chosen.box.right - (bounds.width - 6);
        chosen = {
          ...chosen,
          x: chosen.x - shift,
          box: {
            ...chosen.box,
            left: chosen.box.left - shift,
            right: chosen.box.right - shift,
          },
        };
      }
      if (chosen.box.left < 6) {
        const shift = 6 - chosen.box.left;
        chosen = {
          ...chosen,
          x: chosen.x + shift,
          box: {
            ...chosen.box,
            left: chosen.box.left + shift,
            right: chosen.box.right + shift,
          },
        };
      }
    }

    placedLabels.push(chosen.box);
    placements.set(body.id, {
      id: body.id,
      x: chosen.x,
      y: chosen.y,
      width: textW,
      height: labelHeight,
      align: chosen.align,
    });
  }

  return placements;
}
