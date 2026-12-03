import assert from 'node:assert/strict';
import test from 'node:test';
import { COMMERCIAL_WORKS } from '@/data/commercial';
import { PROJECTS } from '@/data/projects';
import {
  buildOrthogonalPath,
  getDiagramForProject,
  type DiagramTarget,
} from '@/lib/diagrams/specs';

const ALL_DIAGRAM_TARGETS: DiagramTarget[] = [
  ...COMMERCIAL_WORKS.map((work) => ({
    id: work.id,
    name: work.name,
    runtime: work.platform,
  })),
  ...PROJECTS,
];

test('all projects and commercial works produce valid 4px-grid diagrams with unique slugs', () => {
  const seenSlugs = new Set<string>();

  for (const target of ALL_DIAGRAM_TARGETS) {
    const spec = getDiagramForProject(target);
    assert.ok(spec.slug.length > 0, `Expected non-empty slug for ${target.id}`);
    assert.equal(seenSlugs.has(spec.slug), false, `Duplicate diagram slug: ${spec.slug}`);
    seenSlugs.add(spec.slug);

    assert.equal(spec.width % 4, 0, `${target.id}: diagram width ${spec.width} not divisible by 4`);
    assert.equal(
      spec.height % 4,
      0,
      `${target.id}: diagram height ${spec.height} not divisible by 4`,
    );

    for (const node of spec.nodes) {
      assert.equal(node.x % 4, 0, `${target.id} (${node.id}): x=${node.x} not divisible by 4`);
      assert.equal(node.y % 4, 0, `${target.id} (${node.id}): y=${node.y} not divisible by 4`);
      assert.equal(
        node.width % 4,
        0,
        `${target.id} (${node.id}): width=${node.width} not divisible by 4`,
      );
      assert.equal(
        node.height % 4,
        0,
        `${target.id} (${node.id}): height=${node.height} not divisible by 4`,
      );
    }

    const focalCount = spec.nodes.filter((n) => n.focal).length;
    assert.ok(
      focalCount >= 1 && focalCount <= 2,
      `${target.id}: expected 1..2 focal nodes, got ${focalCount}`,
    );
    assert.ok(
      spec.callouts.length <= 2,
      `${target.id}: expected at most 2 callouts, got ${spec.callouts.length}`,
    );
  }
});

test('all diagram node boxes have zero overlaps with >= 8px clearance', () => {
  for (const target of ALL_DIAGRAM_TARGETS) {
    const spec = getDiagramForProject(target);
    for (let i = 0; i < spec.nodes.length; i++) {
      const a = spec.nodes[i]!;
      for (let j = i + 1; j < spec.nodes.length; j++) {
        const b = spec.nodes[j]!;
        const overlaps = !(
          a.x + a.width + 8 <= b.x ||
          b.x + b.width + 8 <= a.x ||
          a.y + a.height + 8 <= b.y ||
          b.y + b.height + 8 <= a.y
        );
        assert.equal(
          overlaps,
          false,
          `${target.id}: nodes ${a.id} and ${b.id} overlap or lack 8px clearance`,
        );
      }
    }
  }
});

test('all diagram connectors are strictly orthogonal and buildOrthogonalPath generates arc bends', () => {
  for (const target of ALL_DIAGRAM_TARGETS) {
    const spec = getDiagramForProject(target);
    for (const conn of spec.connectors) {
      assert.ok(conn.points.length >= 2, `${target.id} (${conn.id}): needs >= 2 points`);
      for (let i = 0; i < conn.points.length - 1; i++) {
        const p1 = conn.points[i]!;
        const p2 = conn.points[i + 1]!;
        const isOrthogonal = p1.x === p2.x || p1.y === p2.y;
        assert.equal(
          isOrthogonal,
          true,
          `${target.id} (${conn.id}): diagonal segment from (${p1.x},${p1.y}) to (${p2.x},${p2.y})`,
        );
      }
      const d = buildOrthogonalPath(conn.points, 8);
      assert.ok(d.startsWith('M '), `Expected valid SVG path for ${target.id} (${conn.id})`);
      if (conn.points.length > 2) {
        assert.ok(d.includes(' A '), `Expected rounded A arc bend in ${target.id} (${conn.id})`);
      }
    }
  }
});
