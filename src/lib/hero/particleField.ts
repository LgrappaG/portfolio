import {
  DUST_PARTICLE_COUNT,
  HARDWARE_PARTICLE_COUNT,
  type HardwarePointCloud,
} from '@/lib/hero/bakedClouds';

export const TOTAL_PARTICLES = HARDWARE_PARTICLE_COUNT + DUST_PARTICLE_COUNT;
export const MORPH_DURATION_SEC = 1.35;
export const AUTO_MORPH_INTERVAL_SEC = 10.5;
export const CAMERA_Z = 3.35;

export interface ParticleFieldState {
  readonly shapes: readonly [HardwarePointCloud, HardwarePointCloud];
  readonly totalCount: number;
  readonly hardwareCount: number;
  readonly dustCount: number;

  // GPU-ready TypedArray buffers (mutated in place, zero per-frame allocations)
  readonly pos: Float32Array;
  readonly vel: Float32Array;
  readonly heat: Float32Array;
  readonly tone: Float32Array;
  readonly feature: Float32Array;
  readonly seed: Float32Array;
  readonly isDust: Uint8Array;
  readonly dustHome: Float32Array;

  // Morph & animation state
  activeShapeIndex: 0 | 1;
  fromShapeIndex: 0 | 1;
  toShapeIndex: 0 | 1;
  morphProgress: number;
  morphGlow: number;
  autoMorphTimer: number;
  time: number;

  // Sculpture hover & parallax transform
  rotX: number;
  rotY: number;
  bobY: number;

  // Pointer interaction state in local stage coordinates
  pointerPresent: boolean;
  cursorActive: number;
  targetCursorX: number;
  targetCursorY: number;
  cursorX: number;
  cursorY: number;
  cursorVx: number;
  cursorVy: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash01(index: number): number {
  let x = (index + 1) * 374761393;
  x = (x ^ (x >>> 13)) * 1274126177;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

const CURL_OUT: [number, number, number] = [0, 0, 0];

function computeCurlNoise3D(x: number, y: number, z: number): void {
  const dPsiZ_dy = 0.73 * Math.cos(1.19 * x + 0.73 * y) + 0.5 * 1.29 * Math.sin(1.71 * x - 1.29 * y);
  const dPsiY_dz = 1.27 * Math.cos(1.27 * z + 0.67 * x) - 0.5 * 1.63 * Math.sin(1.63 * z - 1.41 * x);

  const dPsiX_dz = 0.71 * Math.cos(1.13 * y + 0.71 * z) + 0.5 * 1.31 * Math.sin(1.79 * y - 1.31 * z);
  const dPsiZ_dx = 1.19 * Math.cos(1.19 * x + 0.73 * y) - 0.5 * 1.71 * Math.sin(1.71 * x - 1.29 * y);

  const dPsiY_dx = 0.67 * Math.cos(1.27 * z + 0.67 * x) + 0.5 * 1.41 * Math.sin(1.63 * z - 1.41 * x);
  const dPsiX_dy = 1.13 * Math.cos(1.13 * y + 0.71 * z) - 0.5 * 1.79 * Math.sin(1.79 * y - 1.31 * z);

  CURL_OUT[0] = dPsiZ_dy - dPsiY_dz;
  CURL_OUT[1] = dPsiX_dz - dPsiZ_dx;
  CURL_OUT[2] = dPsiY_dx - dPsiX_dy;
}

export function createParticleFieldState(
  shapes: readonly [HardwarePointCloud, HardwarePointCloud],
  initialShapeIndex: 0 | 1 = 0,
): ParticleFieldState {
  const hardwareCount = HARDWARE_PARTICLE_COUNT;
  const dustCount = DUST_PARTICLE_COUNT;
  const totalCount = hardwareCount + dustCount;

  const pos = new Float32Array(totalCount * 3);
  const vel = new Float32Array(totalCount * 3);
  const heat = new Float32Array(totalCount);
  const tone = new Float32Array(totalCount);
  const feature = new Float32Array(totalCount);
  const seed = new Float32Array(totalCount);
  const isDust = new Uint8Array(totalCount);
  const dustHome = new Float32Array(dustCount * 3);

  for (let i = 0; i < totalCount; i++) {
    seed[i] = hash01(i * 17 + 3);
  }

  const initialCloud = shapes[initialShapeIndex];
  pos.set(initialCloud.positions.subarray(0, hardwareCount * 3), 0);
  tone.set(initialCloud.tone.subarray(0, hardwareCount), 0);
  feature.set(initialCloud.feature.subarray(0, hardwareCount), 0);

  for (let d = 0; d < dustCount; d++) {
    const idx = hardwareCount + d;
    const pOff = idx * 3;
    const dOff = d * 3;

    const u = hash01(d * 31 + 1);
    const v = hash01(d * 31 + 2);
    const w = hash01(d * 31 + 3);

    const y = -0.95 + v * 2.15;
    const coneHalfW = 0.52 + ((1.25 - y) / 2.2) * 0.78;
    const x = (u * 2 - 1) * coneHalfW;
    const z = (w * 2 - 1) * 0.48;

    dustHome[dOff] = x;
    dustHome[dOff + 1] = y;
    dustHome[dOff + 2] = z;

    pos[pOff] = x;
    pos[pOff + 1] = y;
    pos[pOff + 2] = z;
    tone[idx] = 0.45 + hash01(d * 31 + 4) * 0.5;
    feature[idx] = 0.25 + hash01(d * 31 + 5) * 0.45;
    isDust[idx] = 1;
  }

  return {
    shapes,
    totalCount,
    hardwareCount,
    dustCount,
    pos,
    vel,
    heat,
    tone,
    feature,
    seed,
    isDust,
    dustHome,
    activeShapeIndex: initialShapeIndex,
    fromShapeIndex: initialShapeIndex,
    toShapeIndex: initialShapeIndex,
    morphProgress: 1,
    morphGlow: 0,
    autoMorphTimer: 0,
    time: 0,
    rotX: 0,
    rotY: 0,
    bobY: 0,
    pointerPresent: false,
    cursorActive: 0,
    targetCursorX: 0,
    targetCursorY: 0,
    cursorX: 0,
    cursorY: 0,
    cursorVx: 0,
    cursorVy: 0,
  };
}

export function setPointer(state: ParticleFieldState, localX: number, localY: number): void {
  if (!Number.isFinite(localX) || !Number.isFinite(localY)) return;
  if (!state.pointerPresent) {
    state.cursorX = localX;
    state.cursorY = localY;
  }
  state.targetCursorX = localX;
  state.targetCursorY = localY;
  state.pointerPresent = true;
}

export function clearPointer(state: ParticleFieldState): void {
  state.pointerPresent = false;
}

export function triggerMorph(state: ParticleFieldState, targetIndex?: 0 | 1): 0 | 1 {
  const nextIndex: 0 | 1 =
    targetIndex !== undefined ? targetIndex : state.toShapeIndex === 0 ? 1 : 0;

  if (nextIndex === state.toShapeIndex && state.morphProgress >= 0.999) {
    state.autoMorphTimer = 0;
    return nextIndex;
  }

  state.fromShapeIndex = state.morphProgress < 0.5 ? state.fromShapeIndex : state.toShapeIndex;
  state.toShapeIndex = nextIndex;
  state.activeShapeIndex = nextIndex;
  state.morphProgress = 0;
  state.autoMorphTimer = 0;
  return nextIndex;
}

export function snapToShape(state: ParticleFieldState, shapeIndex: 0 | 1): void {
  const cloud = state.shapes[shapeIndex];
  const hc = state.hardwareCount;

  state.activeShapeIndex = shapeIndex;
  state.fromShapeIndex = shapeIndex;
  state.toShapeIndex = shapeIndex;
  state.morphProgress = 1;
  state.morphGlow = 0;
  state.autoMorphTimer = 0;
  state.rotX = 0;
  state.rotY = 0;
  state.bobY = 0;

  state.pos.set(cloud.positions.subarray(0, hc * 3), 0);
  state.tone.set(cloud.tone.subarray(0, hc), 0);
  state.feature.set(cloud.feature.subarray(0, hc), 0);
  state.vel.fill(0, 0, hc * 3);
  state.heat.fill(0, 0, hc);
}

export function stepParticleField(
  state: ParticleFieldState,
  rawDt: number,
  allowAutoMorph = true,
): void {
  const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0.016, 0.001, 0.04);
  state.time += dt;

  // Auto-morph only when pointer is not actively exploring the stage
  if (state.morphProgress >= 1 && allowAutoMorph && !state.pointerPresent) {
    state.autoMorphTimer += dt;
    if (state.autoMorphTimer >= AUTO_MORPH_INTERVAL_SEC) {
      triggerMorph(state);
    }
  } else if (state.pointerPresent) {
    state.autoMorphTimer = 0;
  }

  if (state.morphProgress < 1) {
    state.morphProgress = Math.min(1, state.morphProgress + dt / MORPH_DURATION_SEC);
    state.morphGlow = Math.sin(Math.PI * state.morphProgress);
  } else {
    state.morphGlow = 0;
  }

  // Smooth cursor position & velocity
  const cursorAlpha = 1 - Math.exp(-26 * dt);
  const prevX = state.cursorX;
  const prevY = state.cursorY;
  if (state.pointerPresent) {
    state.cursorX += (state.targetCursorX - state.cursorX) * cursorAlpha;
    state.cursorY += (state.targetCursorY - state.cursorY) * cursorAlpha;
    state.cursorActive = Math.min(1, state.cursorActive + dt * 10);
  } else {
    state.cursorActive = Math.max(0, state.cursorActive - dt * 4.5);
  }

  const rawVx = (state.cursorX - prevX) / dt;
  const rawVy = (state.cursorY - prevY) / dt;
  const vxClamped = clamp(rawVx, -4.5, 4.5);
  const vyClamped = clamp(rawVy, -4.5, 4.5);
  const velSmooth = 1 - Math.exp(-18 * dt);
  state.cursorVx += (vxClamped - state.cursorVx) * velSmooth;
  state.cursorVy += (vyClamped - state.cursorVy) * velSmooth;

  const cursorSpeed = Math.hypot(state.cursorVx, state.cursorVy);
  const influenceRadius = 0.34 + Math.min(0.16, cursorSpeed * 0.036);
  const influenceRadiusSq = influenceRadius * influenceRadius;

  // Gentle 2.5D museum-pedestal tilt (±14° yaw, ±8° pitch)
  const idleRotY = Math.sin(state.time * 0.48) * 0.095;
  const idleRotX = Math.cos(state.time * 0.37) * 0.045;
  const parallaxRotY = state.pointerPresent ? clamp(state.cursorX * 0.19, -0.24, 0.24) : 0;
  const parallaxRotX = state.pointerPresent ? clamp(-state.cursorY * 0.14, -0.14, 0.14) : 0;
  const rotLerp = 1 - Math.exp(-5.5 * dt);
  state.rotY += (idleRotY * (1 - state.cursorActive * 0.6) + parallaxRotY - state.rotY) * rotLerp;
  state.rotX += (idleRotX * (1 - state.cursorActive * 0.6) + parallaxRotX - state.rotX) * rotLerp;
  state.rotY = clamp(state.rotY, -0.24, 0.24);
  state.rotX = clamp(state.rotX, -0.14, 0.14);
  state.bobY = Math.sin(state.time * 1.15) * 0.022;

  const cosY = Math.cos(state.rotY);
  const sinY = Math.sin(state.rotY);
  const cosX = Math.cos(state.rotX);
  const sinX = Math.sin(state.rotX);

  const fromCloud = state.shapes[state.fromShapeIndex];
  const toCloud = state.shapes[state.toShapeIndex];
  const isMorphing = state.morphProgress < 1;

  const baseSpringK = isMorphing ? 54 : 66;
  const damping = Math.exp(-(isMorphing ? 7.6 : 8.4) * dt);
  const heatCooling = Math.exp(-1.55 * dt);

  const pos = state.pos;
  const vel = state.vel;
  const heat = state.heat;
  const tone = state.tone;
  const feature = state.feature;
  const seed = state.seed;
  const hc = state.hardwareCount;
  const tFlow = state.time * 1.4;

  // 1. Hardware 2.5D sculpture particles
  for (let i = 0; i < hc; i++) {
    const pOff = i * 3;
    const s = seed[i]!;

    const sx = fromCloud.positions[pOff]!;
    const sy = fromCloud.positions[pOff + 1]!;
    const sz = fromCloud.positions[pOff + 2]!;

    let tx = toCloud.positions[pOff]!;
    let ty = toCloud.positions[pOff + 1]!;
    let tz = toCloud.positions[pOff + 2]!;

    let targetTone = toCloud.tone[i]!;
    let targetFeature = toCloud.feature[i]!;
    let morphHeatBoost = 0;

    if (isMorphing) {
      const delay = clamp((0.68 - sy * 0.46) * 0.32 + s * 0.14, 0, 0.42);
      const localT = clamp((state.morphProgress - delay) / (1 - delay), 0, 1);
      const eased = smoothstep(0, 1, localT);
      const arc = Math.sin(Math.PI * localT);

      tx = sx + (tx - sx) * eased;
      ty = sy + (ty - sy) * eased;
      tz = sz + (tz - sz) * eased;

      if (arc > 0.01) {
        computeCurlNoise3D(tx * 2.5 + s * 1.7, ty * 2.5, tz * 2.5 + tFlow * 0.8);
        const arcAmp = arc * 0.22;
        tx += CURL_OUT[0] * arcAmp;
        ty += CURL_OUT[1] * arcAmp;
        tz += CURL_OUT[2] * arcAmp * 0.8;
        morphHeatBoost = arc * 0.62;
      }

      targetTone = fromCloud.tone[i]! + (targetTone - fromCloud.tone[i]!) * eased;
      targetFeature = fromCloud.feature[i]! + (targetFeature - fromCloud.feature[i]!) * eased;
    }

    let px = pos[pOff]!;
    let py = pos[pOff + 1]!;
    let pz = pos[pOff + 2]!;
    let vx = vel[pOff]!;
    let vy = vel[pOff + 1]!;
    let vz = vel[pOff + 2]!;

    let h = heat[i]! * heatCooling;
    if (morphHeatBoost > h) {
      h = morphHeatBoost;
    }

    // Exact rotated-space cursor ray pass-through + inverse-rotated impulse
    let cursorFalloff = 0;
    if (state.cursorActive > 0.01) {
      const x1 = px * cosY + pz * sinY;
      const z1 = -px * sinY + pz * cosY;
      const y2 = py * cosX - z1 * sinX + state.bobY;
      const z2 = py * sinX + z1 * cosX;
      const persp = CAMERA_Z / Math.max(0.75, CAMERA_Z - z2);
      const projX = x1 * persp;
      const projY = y2 * persp;

      const dx = projX - state.cursorX;
      const dy = projY - state.cursorY;
      const distSq = dx * dx + dy * dy;

      if (distSq < influenceRadiusSq) {
        const dist = Math.sqrt(distSq);
        const u = 1 - dist / influenceRadius;
        cursorFalloff = u * u * state.cursorActive;

        computeCurlNoise3D(x1 * 3.1 + tFlow * 0.35, y2 * 3.1, z2 * 3.1 + tFlow);

        const invDist = dist > 1e-4 ? 1 / dist : 0;
        const rx = dist > 1e-4 ? dx * invDist : Math.cos(s * Math.PI * 2);
        const ry = dist > 1e-4 ? dy * invDist : Math.sin(s * Math.PI * 2);

        const curlGain = (12.5 + Math.min(7.5, cursorSpeed * 1.6)) * cursorFalloff * dt;
        const partGain = (11.0 + Math.min(5.5, cursorSpeed * 1.2)) * cursorFalloff * dt;
        const wakeGain = 3.1 * cursorFalloff * dt;
        const zSplit = (s - 0.5) * 14.0 * cursorFalloff * dt;

        const ivx = CURL_OUT[0] * curlGain + rx * partGain + state.cursorVx * wakeGain;
        const ivy = CURL_OUT[1] * curlGain + ry * partGain + state.cursorVy * wakeGain;
        const ivz = CURL_OUT[2] * curlGain + zSplit;

        const iy1 = ivy * cosX + ivz * sinX;
        const iz1 = -ivy * sinX + ivz * cosX;
        const ilx = ivx * cosY - iz1 * sinY;
        const ilz = ivx * sinY + iz1 * cosY;

        vx += ilx;
        vy += iy1;
        vz += ilz;

        const heatGain = cursorFalloff * (0.85 + Math.min(0.65, cursorSpeed * 0.16));
        h = clamp(h + heatGain, 0, 1);
      }
    }

    const springYield = 1 - clamp(cursorFalloff * 1.5 + h * 0.42, 0, 0.86);
    const springK = baseSpringK * springYield;
    vx += (tx - px) * springK * dt;
    vy += (ty - py) * springK * dt;
    vz += (tz - pz) * springK * dt;

    vx *= damping;
    vy *= damping;
    vz *= damping;

    px += vx * dt;
    py += vy * dt;
    pz += vz * dt;

    pos[pOff] = px;
    pos[pOff + 1] = py;
    pos[pOff + 2] = pz;
    vel[pOff] = vx;
    vel[pOff + 1] = vy;
    vel[pOff + 2] = vz;
    heat[i] = h;
    tone[i] = targetTone;
    feature[i] = targetFeature;
  }

  // 2. Ambient spotlight dust motes
  const dustDamp = Math.exp(-3.2 * dt);
  for (let d = 0; d < state.dustCount; d++) {
    const idx = hc + d;
    const pOff = idx * 3;
    const dOff = d * 3;
    const s = seed[idx]!;

    const hx = state.dustHome[dOff]!;
    const hy = state.dustHome[dOff + 1]!;
    const hz = state.dustHome[dOff + 2]!;

    const driftY = ((hy + 0.95 + state.time * (0.045 + s * 0.03)) % 2.15) - 0.95;
    const swayX = hx + Math.sin(state.time * 0.55 + s * 12.0) * 0.06;
    const swayZ = hz + Math.cos(state.time * 0.45 + s * 9.0) * 0.06;

    let px = pos[pOff]!;
    let py = pos[pOff + 1]!;
    let pz = pos[pOff + 2]!;
    let vx = vel[pOff]!;
    let vy = vel[pOff + 1]!;
    let vz = vel[pOff + 2]!;

    if (Math.abs(driftY - py) > 1.2) {
      px = swayX;
      py = driftY;
      pz = swayZ;
      vx = 0;
      vy = 0;
      vz = 0;
    }

    vx += (swayX - px) * 4.5 * dt;
    vy += (driftY - py) * 6.0 * dt;
    vz += (swayZ - pz) * 4.5 * dt;

    let h = heat[idx]! * heatCooling;

    if (state.cursorActive > 0.01) {
      const persp = CAMERA_Z / Math.max(0.75, CAMERA_Z - pz);
      const dx = px * persp - state.cursorX;
      const dy = py * persp - state.cursorY;
      const distSq = dx * dx + dy * dy;
      const dustR = influenceRadius * 1.15;
      if (distSq < dustR * dustR) {
        const dist = Math.sqrt(distSq);
        const falloff = (1 - dist / dustR) * state.cursorActive;
        computeCurlNoise3D(px * 2.2, py * 2.2 + tFlow * 0.2, pz * 2.2);
        vx += (CURL_OUT[0] * 2.8 + state.cursorVx * 0.9) * falloff * dt;
        vy += (CURL_OUT[1] * 2.8 + state.cursorVy * 0.9) * falloff * dt;
        vz += CURL_OUT[2] * 2.8 * falloff * dt;
        h = clamp(h + falloff * 0.5, 0, 1);
      }
    }

    vx *= dustDamp;
    vy *= dustDamp;
    vz *= dustDamp;

    pos[pOff] = px + vx * dt;
    pos[pOff + 1] = py + vy * dt;
    pos[pOff + 2] = pz + vz * dt;
    vel[pOff] = vx;
    vel[pOff + 1] = vy;
    vel[pOff + 2] = vz;
    heat[idx] = h;
  }
}
