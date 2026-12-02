import assert from 'node:assert/strict';
import test from 'node:test';
import { PROJECTS } from '@/data/projects';
import { buildUniverseGraph } from '@/lib/universe/graphBuilder';
import {
  computeLabelPlacements,
  createInitialLayout,
  stepSimulation,
  type SimBody,
} from '@/lib/universe/physics';

test('buildUniverseGraph classifies systems, graphics, ai, and web projects accurately', () => {
  const graph = buildUniverseGraph(PROJECTS, 'all');
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));

  assert.equal(byId.get('Aula-Battery')?.discipline, 'systems');
  assert.equal(byId.get('Discord-Translator')?.discipline, 'systems');
  assert.equal(byId.get('krita-3d-model-preview')?.discipline, 'graphics');
  assert.equal(byId.get('UnityAI')?.discipline, 'graphics');
  assert.equal(byId.get('Workflows-Agents')?.discipline, 'ai');
  assert.equal(byId.get('DesignBox')?.discipline, 'web');
});

test('stepSimulation repels overlapping nodes and settles kinetic energy', () => {
  const bodies = new Map<string, SimBody>([
    [
      'node-a',
      { id: 'node-a', name: 'Aula-Battery', discipline: 'systems', radius: 16, x: 400, y: 300, vx: 0, vy: 0 },
    ],
    [
      'node-b',
      { id: 'node-b', name: 'Discord-Translator', discipline: 'systems', radius: 16, x: 402, y: 301, vx: 0, vy: 0 },
    ],
  ]);

  let lastEnergy = 0;
  for (let step = 0; step < 120; step++) {
    lastEnergy = stepSimulation(bodies, [], 400, 300);
  }

  const a = bodies.get('node-a')!;
  const b = bodies.get('node-b')!;
  const distance = Math.hypot(b.x - a.x, b.y - a.y);

  assert.ok(distance >= 80, `Expected nodes to repel >= 80px apart, got ${distance}`);
  assert.ok(lastEnergy < 1, `Expected simulation energy to settle, got ${lastEnergy}`);
});

test('computeLabelPlacements produces non-overlapping bounding boxes for nearby nodes', () => {
  const bodies: SimBody[] = [
    { id: 'a', name: 'Discord-Translator', discipline: 'systems', radius: 18, x: 300, y: 300, vx: 0, vy: 0 },
    { id: 'b', name: 'Aula-Battery', discipline: 'systems', radius: 16, x: 325, y: 310, vx: 0, vy: 0 },
  ];

  const placements = computeLabelPlacements(bodies, (text) => text.length * 7);
  const pa = placements.get('a')!;
  const pb = placements.get('b')!;

  const toRect = (p: typeof pa) => {
    const left =
      p.align === 'center' ? p.x - p.width / 2 : p.align === 'right' ? p.x - p.width : p.x;
    const top = p.y - 12;
    return { left, top, right: left + p.width, bottom: top + p.height };
  };

  const ra = toRect(pa);
  const rb = toRect(pb);

  const overlaps = !(
    ra.right <= rb.left ||
    ra.left >= rb.right ||
    ra.bottom <= rb.top ||
    ra.top >= rb.bottom
  );

  assert.equal(overlaps, false, 'Expected nearby node labels to avoid overlapping boxes');
});

test('createInitialLayout positions all projects with finite coordinates', () => {
  const graph = buildUniverseGraph(PROJECTS, 'all');
  const layout = createInitialLayout(graph.nodes, 1000, 700);
  assert.equal(layout.size, graph.nodes.length);

  for (const body of layout.values()) {
    assert.ok(Number.isFinite(body.x) && Number.isFinite(body.y));
  }
});
