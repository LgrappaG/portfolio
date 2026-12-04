import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HARDWARE_PARTICLE_COUNT,
  decodeBakedClouds,
  type HardwarePointCloud,
} from '@/lib/hero/bakedClouds';
import {
  clearPointer,
  createParticleFieldState,
  setPointer,
  snapToShape,
  stepParticleField,
  triggerMorph,
} from '@/lib/hero/particleField';

function computeVariance(arr: Float32Array, stride = 1, offset = 0): number {
  const n = Math.floor(arr.length / stride);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += arr[i * stride + offset]!;
  }
  const mean = sum / Math.max(1, n);
  let sq = 0;
  for (let i = 0; i < n; i++) {
    const d = arr[i * stride + offset]! - mean;
    sq += d * d;
  }
  return sq / Math.max(1, n);
}

function assertValidCloud(cloud: HardwarePointCloud, expectedId: 'steam-frame' | 'dualsense') {
  assert.equal(cloud.id, expectedId);
  assert.equal(cloud.count, HARDWARE_PARTICLE_COUNT);
  assert.equal(cloud.positions.length, HARDWARE_PARTICLE_COUNT * 3);
  assert.equal(cloud.tone.length, HARDWARE_PARTICLE_COUNT);
  assert.equal(cloud.feature.length, HARDWARE_PARTICLE_COUNT);

  for (let i = 0; i < HARDWARE_PARTICLE_COUNT; i++) {
    const x = cloud.positions[i * 3]!;
    const y = cloud.positions[i * 3 + 1]!;
    const z = cloud.positions[i * 3 + 2]!;
    const t = cloud.tone[i]!;
    const f = cloud.feature[i]!;

    assert.ok(Number.isFinite(x) && Math.abs(x) <= 1.05, `${expectedId} x out of bounds: ${x}`);
    assert.ok(Number.isFinite(y) && Math.abs(y) <= 1.05, `${expectedId} y out of bounds: ${y}`);
    assert.ok(Number.isFinite(z) && Math.abs(z) <= 0.4, `${expectedId} z out of bounds: ${z}`);
    assert.ok(Number.isFinite(t) && t >= 0 && t <= 1, `${expectedId} tone out of bounds: ${t}`);
    assert.ok(Number.isFinite(f) && f >= 0 && f <= 1, `${expectedId} feature out of bounds: ${f}`);
  }

  const vx = computeVariance(cloud.positions, 3, 0);
  const vy = computeVariance(cloud.positions, 3, 1);
  const vz = computeVariance(cloud.positions, 3, 2);
  const vt = computeVariance(cloud.tone);
  const vf = computeVariance(cloud.feature);

  assert.ok(vx > 0.05, `${expectedId} X variance too low: ${vx}`);
  assert.ok(vy > 0.02, `${expectedId} Y variance too low: ${vy}`);
  assert.ok(vz > 0.001, `${expectedId} Z variance too low: ${vz}`);
  assert.ok(vt > 0.005, `${expectedId} tone variance too low: ${vt}`);
  assert.ok(vf > 0.01, `${expectedId} feature variance too low: ${vf}`);
}

test('decodeBakedClouds produces valid bounded 8800-point 2.5D clouds for Steam Frame and DualSense', () => {
  const [steamFrame, dualSense] = decodeBakedClouds();
  assertValidCloud(steamFrame, 'steam-frame');
  assertValidCloud(dualSense, 'dualsense');
});

test('stepParticleField excites heat and displacement under rotated cursor sweep then recovers cleanly', () => {
  const clouds = decodeBakedClouds();
  const state = createParticleFieldState(clouds, 0);

  setPointer(state, -0.18, 0.0);
  stepParticleField(state, 0.016, false);
  setPointer(state, 0.08, 0.02);
  for (let i = 0; i < 10; i++) {
    stepParticleField(state, 0.016, false);
  }

  let heatedCount = 0;
  let maxHeat = 0;
  for (let i = 0; i < state.hardwareCount; i++) {
    const h = state.heat[i]!;
    assert.ok(Number.isFinite(h));
    if (h > 0.1) heatedCount++;
    if (h > maxHeat) maxHeat = h;
  }
  assert.ok(heatedCount > 40, `Expected > 40 heated particles, got ${heatedCount}`);
  assert.ok(maxHeat > 0.25, `Expected peak heat > 0.25, got ${maxHeat}`);

  clearPointer(state);
  for (let i = 0; i < 190; i++) {
    stepParticleField(state, 0.016, false);
  }

  let totalDist = 0;
  let peakHeatAfter = 0;
  const targetPos = clouds[0].positions;
  for (let i = 0; i < state.hardwareCount; i++) {
    const off = i * 3;
    const dist = Math.hypot(
      state.pos[off]! - targetPos[off]!,
      state.pos[off + 1]! - targetPos[off + 1]!,
      state.pos[off + 2]! - targetPos[off + 2]!,
    );
    assert.ok(Number.isFinite(dist));
    totalDist += dist;
    if (state.heat[i]! > peakHeatAfter) peakHeatAfter = state.heat[i]!;
  }

  const avgDist = totalDist / state.hardwareCount;
  assert.ok(avgDist < 0.02, `Expected settled avgDist < 0.02, got ${avgDist}`);
  assert.ok(peakHeatAfter < 0.05, `Expected cooled heat < 0.05, got ${peakHeatAfter}`);
});

test('triggerMorph transitions cleanly from steam-frame (0) to dualsense (1)', () => {
  const clouds = decodeBakedClouds();
  const state = createParticleFieldState(clouds, 0);

  const next = triggerMorph(state, 1);
  assert.equal(next, 1);
  assert.equal(state.activeShapeIndex, 1);
  assert.equal(state.morphProgress, 0);

  for (let i = 0; i < 150; i++) {
    stepParticleField(state, 0.016, false);
  }

  assert.equal(state.morphProgress, 1);
  assert.equal(state.toShapeIndex, 1);

  const dualSensePos = clouds[1].positions;
  let totalDist = 0;
  for (let i = 0; i < state.hardwareCount; i++) {
    const off = i * 3;
    totalDist += Math.hypot(
      state.pos[off]! - dualSensePos[off]!,
      state.pos[off + 1]! - dualSensePos[off + 1]!,
      state.pos[off + 2]! - dualSensePos[off + 2]!,
    );
  }
  const avgDist = totalDist / state.hardwareCount;
  assert.ok(avgDist < 0.02, `Expected morphed DualSense avgDist < 0.02, got ${avgDist}`);
});

test('snapToShape places particles immediately on target with zero velocity and zero heat', () => {
  const clouds = decodeBakedClouds();
  const state = createParticleFieldState(clouds, 0);

  setPointer(state, 0, 0);
  stepParticleField(state, 0.016, false);

  snapToShape(state, 1);
  assert.equal(state.activeShapeIndex, 1);
  assert.equal(state.morphProgress, 1);

  for (let i = 0; i < state.hardwareCount; i++) {
    const off = i * 3;
    assert.equal(state.pos[off], clouds[1].positions[off]);
    assert.equal(state.pos[off + 1], clouds[1].positions[off + 1]);
    assert.equal(state.pos[off + 2], clouds[1].positions[off + 2]);
    assert.equal(state.vel[off], 0);
    assert.equal(state.vel[off + 1], 0);
    assert.equal(state.vel[off + 2], 0);
    assert.equal(state.heat[i], 0);
  }
});
