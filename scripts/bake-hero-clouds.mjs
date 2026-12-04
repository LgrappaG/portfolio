import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_FILE = path.join(ROOT_DIR, 'src/lib/hero/bakedClouds.ts');

const HARDWARE_PARTICLE_COUNT = 8800;
const DUST_PARTICLE_COUNT = 360;
const MAX_DECODE_DIM = 512;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function createMulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Decodes and resizes an image on Windows using System.Drawing via PowerShell,
 * writing [uint32 width, uint32 height, ...rgba] to a temporary binary file.
 */
function decodeImageToRgba(imagePath) {
  const absPath = path.resolve(imagePath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`Input image not found: ${absPath}`);
  }

  const tempBin = path.join(
    os.tmpdir(),
    `hero-decode-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.bin`,
  );

  const psScript = `
Add-Type -AssemblyName System.Drawing
$srcPath = '${absPath.replace(/'/g, "''")}'
$outPath = '${tempBin.replace(/'/g, "''")}'
$maxDim = ${MAX_DECODE_DIM}

$src = [System.Drawing.Bitmap]::new($srcPath)
try {
  $scale = [Math]::Min(1.0, $maxDim / [Math]::Max($src.Width, $src.Height))
  $w = [Math]::Max(1, [int][Math]::Round($src.Width * $scale))
  $h = [Math]::Max(1, [int][Math]::Round($src.Height * $scale))

  $dst = [System.Drawing.Bitmap]::new($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  try {
    $g = [System.Drawing.Graphics]::FromImage($dst)
    try {
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $g.Clear([System.Drawing.Color]::Transparent)
      $g.DrawImage($src, 0, 0, $w, $h)
    } finally {
      $g.Dispose()
    }

    $rect = [System.Drawing.Rectangle]::new(0, 0, $w, $h)
    $bits = $dst.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $stride = $bits.Stride
      $raw = New-Object byte[] ($stride * $h)
      [System.Runtime.InteropServices.Marshal]::Copy($bits.Scan0, $raw, 0, $raw.Length)
    } finally {
      $dst.UnlockBits($bits)
    }

    $out = New-Object byte[] (8 + $w * $h * 4)
    [BitConverter]::GetBytes([UInt32]$w).CopyTo($out, 0)
    [BitConverter]::GetBytes([UInt32]$h).CopyTo($out, 4)

    $dstIdx = 8
    for ($y = 0; $y -lt $h; $y++) {
      $rowOff = $y * $stride
      for ($x = 0; $x -lt $w; $x++) {
        $p = $rowOff + $x * 4
        $out[$dstIdx]     = $raw[$p + 2]
        $out[$dstIdx + 1] = $raw[$p + 1]
        $out[$dstIdx + 2] = $raw[$p]
        $out[$dstIdx + 3] = $raw[$p + 3]
        $dstIdx += 4
      }
    }

    [System.IO.File]::WriteAllBytes($outPath, $out)
  } finally {
    $dst.Dispose()
  }
} finally {
  $src.Dispose()
}
`;

  try {
    const encodedCmd = Buffer.from(psScript, 'utf16le').toString('base64');
    const result = spawnSync(
      'powershell',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encodedCmd],
      { encoding: 'utf8' },
    );
    if (result.status !== 0) {
      throw new Error(`PowerShell image decode failed: ${result.stderr || result.stdout}`);
    }

    const buf = fs.readFileSync(tempBin);
    const width = buf.readUInt32LE(0);
    const height = buf.readUInt32LE(4);
    const rgba = new Uint8Array(buf.buffer, buf.byteOffset + 8, width * height * 4);
    return { width, height, rgba: new Uint8Array(rgba) };
  } finally {
    if (fs.existsSync(tempBin)) {
      fs.unlinkSync(tempBin);
    }
  }
}

function extractForegroundMask(width, height, rgba) {
  const total = width * height;
  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];
  const hasTransparentCorners = corners.some((idx) => rgba[idx + 3] < 20);
  const fg = new Uint8Array(total);

  if (hasTransparentCorners) {
    let fgCount = 0;
    for (let i = 0; i < total; i++) {
      if (rgba[i * 4 + 3] > 20) {
        fg[i] = 1;
        fgCount++;
      }
    }
    return { fg, fgCount, mode: 'alpha' };
  }

  // Opaque studio background: 4-connected BFS flood-fill from image borders (R+G+B <= 12)
  const bg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const threshold = 12;

  const isBgColor = (idx) => {
    const p = idx * 4;
    return rgba[p] + rgba[p + 1] + rgba[p + 2] <= threshold;
  };

  const tryPush = (idx) => {
    if (!bg[idx] && isBgColor(idx)) {
      bg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryPush(x);
    tryPush((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    tryPush(y * width);
    tryPush(y * width + (width - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0) tryPush(idx - 1);
    if (x < width - 1) tryPush(idx + 1);
    if (y > 0) tryPush(idx - width);
    if (y < height - 1) tryPush(idx + width);
  }

  let fgCount = 0;
  for (let i = 0; i < total; i++) {
    if (!bg[i]) {
      fg[i] = 1;
      fgCount++;
    }
  }
  return { fg, fgCount, mode: 'flood-fill' };
}

function sampleWeightedIndex(weights, cumulative, totalWeight, rng) {
  const target = rng() * totalWeight;
  let lo = 0;
  let hi = cumulative.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (cumulative[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

function buildPointCloud(name, imagePath, fitBounds, seed) {
  const { width, height, rgba } = decodeImageToRgba(imagePath);
  const { fg, fgCount, mode } = extractForegroundMask(width, height, rgba);

  const totalPixels = width * height;
  const fgRatio = fgCount / totalPixels;
  if (fgRatio < 0.08 || fgRatio > 0.92) {
    throw new Error(`${name}: foreground ratio ${(fgRatio * 100).toFixed(1)}% is outside safe bounds`);
  }

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (fg[y * width + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const cTotal = cw * ch;

  const cropFg = new Uint8Array(cTotal);
  const cropR = new Float32Array(cTotal);
  const cropG = new Float32Array(cTotal);
  const cropB = new Float32Array(cTotal);
  const lum = new Float32Array(cTotal);

  for (let cy = 0; cy < ch; cy++) {
    const sy = minY + cy;
    for (let cx = 0; cx < cw; cx++) {
      const sx = minX + cx;
      const srcIdx = sy * width + sx;
      const dstIdx = cy * cw + cx;
      cropFg[dstIdx] = fg[srcIdx];
      const p = srcIdx * 4;
      const r = rgba[p];
      const g = rgba[p + 1];
      const b = rgba[p + 2];
      cropR[dstIdx] = r;
      cropG[dstIdx] = g;
      cropB[dstIdx] = b;
      lum[dstIdx] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    }
  }

  // 2-pass Chamfer 3-4 distance transform from non-foreground pixels
  const INF = 1e6;
  const dist = new Float32Array(cTotal);
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      const idx = cy * cw + cx;
      if (!cropFg[idx]) {
        dist[idx] = 0;
      } else if (cx === 0 || cy === 0 || cx === cw - 1 || cy === ch - 1) {
        dist[idx] = 1;
      } else {
        dist[idx] = INF;
      }
    }
  }

  for (let cy = 1; cy < ch - 1; cy++) {
    for (let cx = 1; cx < cw - 1; cx++) {
      const idx = cy * cw + cx;
      if (!cropFg[idx]) continue;
      let d = dist[idx];
      d = Math.min(d, dist[idx - 1] + 3);
      d = Math.min(d, dist[idx - cw] + 3);
      d = Math.min(d, dist[idx - cw - 1] + 4);
      d = Math.min(d, dist[idx - cw + 1] + 4);
      dist[idx] = d;
    }
  }

  let maxDist = 1;
  for (let cy = ch - 2; cy >= 1; cy--) {
    for (let cx = cw - 2; cx >= 1; cx--) {
      const idx = cy * cw + cx;
      if (!cropFg[idx]) continue;
      let d = dist[idx];
      d = Math.min(d, dist[idx + 1] + 3);
      d = Math.min(d, dist[idx + cw] + 3);
      d = Math.min(d, dist[idx + cw + 1] + 4);
      d = Math.min(d, dist[idx + cw - 1] + 4);
      dist[idx] = d;
      if (d < INF && d > maxDist) maxDist = d;
    }
  }

  const distNorm = new Float32Array(cTotal);
  const domeZ = new Float32Array(cTotal);
  for (let i = 0; i < cTotal; i++) {
    if (cropFg[i]) {
      const dn = clamp(dist[i] / maxDist, 0, 1);
      distNorm[i] = dn;
      domeZ[i] = Math.pow(dn, 0.55) * 0.26;
    }
  }

  // Lightly 3x3 smoothed luminance for clean Sobel gradients
  const smoothLum = new Float32Array(cTotal);
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = cy + dy;
        if (ny < 0 || ny >= ch) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          if (nx < 0 || nx >= cw) continue;
          const nIdx = ny * cw + nx;
          const w = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1;
          sum += (cropFg[nIdx] ? lum[nIdx] : 0) * w;
          count += w;
        }
      }
      smoothLum[cy * cw + cx] = sum / count;
    }
  }

  // Sobel on luminance + mask boundary edge detection
  const edgeMag = new Float32Array(cTotal);
  const maskEdge = new Uint8Array(cTotal);
  for (let cy = 1; cy < ch - 1; cy++) {
    for (let cx = 1; cx < cw - 1; cx++) {
      const idx = cy * cw + cx;
      if (!cropFg[idx]) continue;

      const isMaskBoundary =
        !cropFg[idx - 1] ||
        !cropFg[idx + 1] ||
        !cropFg[idx - cw] ||
        !cropFg[idx + cw];
      if (isMaskBoundary) maskEdge[idx] = 1;

      const tl = smoothLum[idx - cw - 1];
      const tc = smoothLum[idx - cw];
      const tr = smoothLum[idx - cw + 1];
      const ml = smoothLum[idx - 1];
      const mr = smoothLum[idx + 1];
      const bl = smoothLum[idx + cw - 1];
      const bc = smoothLum[idx + cw];
      const br = smoothLum[idx + cw + 1];

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const lumGrad = clamp(Math.hypot(gx, gy) * 1.45, 0, 1);

      const mtl = cropFg[idx - cw - 1];
      const mtc = cropFg[idx - cw];
      const mtr = cropFg[idx - cw + 1];
      const mml = cropFg[idx - 1];
      const mmr = cropFg[idx + 1];
      const mbl = cropFg[idx + cw - 1];
      const mbc = cropFg[idx + cw];
      const mbr = cropFg[idx + cw + 1];
      const mgx = -mtl + mtr - 2 * mml + 2 * mmr - mbl + mbr;
      const mgy = -mtl - 2 * mtc - mtr + mbl + 2 * mbc + mbr;
      const maskGrad = clamp(Math.hypot(mgx, mgy) * 0.35, 0, 1);

      edgeMag[idx] = Math.max(lumGrad, maskGrad);
    }
  }

  // Accent/landmark score + sculpted virtual overhead spotlight tone
  const accent = new Float32Array(cTotal);
  const tone = new Float32Array(cTotal);
  const lx = 0.18;
  const ly = 0.62;
  const lz = 0.76;
  const lLen = Math.hypot(lx, ly, lz);
  const lightX = lx / lLen;
  const lightY = ly / lLen;
  const lightZ = lz / lLen;

  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      const idx = cy * cw + cx;
      if (!cropFg[idx]) continue;

      const r = cropR[idx];
      const g = cropG[idx];
      const b = cropB[idx];
      const l = lum[idx];
      const e = edgeMag[idx];
      const dn = distNorm[idx];

      const blueGlow = clamp((b - Math.max(r, g) - 24) / 70, 0, 1) * (b > 75 ? 1 : 0);
      const specRim = l > 0.68 && e > 0.22 ? clamp((l - 0.6) * e * 2.2, 0, 1) : 0;
      const innerFeature = e > 0.34 && dn > 0.04 ? clamp((e - 0.28) * 1.45, 0, 1) : 0;
      accent[idx] = clamp(Math.max(blueGlow, specRim, innerFeature * 0.85), 0, 1);

      const xm = Math.max(0, cx - 1);
      const xp = Math.min(cw - 1, cx + 1);
      const ym = Math.max(0, cy - 1);
      const yp = Math.min(ch - 1, cy + 1);

      const hL = domeZ[cy * cw + xm] + lum[cy * cw + xm] * 0.045;
      const hR = domeZ[cy * cw + xp] + lum[cy * cw + xp] * 0.045;
      const hT = domeZ[ym * cw + cx] + lum[ym * cw + cx] * 0.045;
      const hB = domeZ[yp * cw + cx] + lum[yp * cw + cx] * 0.045;

      const dzdx = (hR - hL) * 18.0;
      const dzdyUp = (hT - hB) * 18.0;
      const nx = -dzdx;
      const ny = -dzdyUp;
      const nz = 1.0;
      const nLen = Math.hypot(nx, ny, nz);
      const ndotl = clamp((nx * lightX + ny * lightY + nz * lightZ) / nLen, 0, 1);

      const compressedLum = Math.pow(l, 0.72);
      tone[idx] = clamp(0.18 + compressedLum * 0.44 + ndotl * 0.34 + e * 0.16, 0.08, 1.0);
    }
  }

  const rng = createMulberry32(seed);

  const s1Count = 2816; // ~32% Silhouette & hard contours
  const s2Count = 4928; // ~56% Sculpted interior surface
  const s3Count = HARDWARE_PARTICLE_COUNT - s1Count - s2Count; // 1056 (~12%) Accent landmarks

  const w1 = new Float32Array(cTotal);
  const c1 = new Float64Array(cTotal);
  let sum1 = 0;

  const w3 = new Float32Array(cTotal);
  const c3 = new Float64Array(cTotal);
  let sum3 = 0;

  const fgIndices = [];

  for (let i = 0; i < cTotal; i++) {
    if (!cropFg[i]) {
      c1[i] = sum1;
      c3[i] = sum3;
      continue;
    }
    fgIndices.push(i);

    const e = edgeMag[i];
    const isContour = maskEdge[i] > 0 || e > 0.16;
    const weight1 = isContour ? (maskEdge[i] ? 0.55 : 0) + Math.pow(e, 1.4) : 0;
    w1[i] = weight1;
    sum1 += weight1;
    c1[i] = sum1;

    const a = accent[i];
    const weight3 = a > 0.16 ? Math.pow(a, 1.35) + 0.08 * e : 0;
    w3[i] = weight3;
    sum3 += weight3;
    c3[i] = sum3;
  }

  const aspect = cw / ch;
  const maxHalfW = fitBounds.maxHalfWidth;
  const maxHalfH = fitBounds.maxHalfHeight;
  let halfW = maxHalfW;
  let halfH = halfW / aspect;
  if (halfH > maxHalfH) {
    halfH = maxHalfH;
    halfW = halfH * aspect;
  }

  const makePoint = (pixelIdx, band, jitterScale) => {
    const cx = pixelIdx % cw;
    const cy = (pixelIdx - cx) / cw;
    const jx = (rng() - 0.5) * jitterScale;
    const jy = (rng() - 0.5) * jitterScale;
    const nx = ((cx + 0.5 + jx) / cw) * 2 - 1;
    const ny = 1 - ((cy + 0.5 + jy) / ch) * 2;

    const x = nx * halfW;
    const y = ny * halfH;
    const zRaw = domeZ[pixelIdx] - 0.10 + (lum[pixelIdx] - 0.5) * 0.06 + edgeMag[pixelIdx] * 0.035;
    const z = clamp(zRaw, -0.32, 0.32);

    const t = tone[pixelIdx];
    let f = 0;
    if (band === 0) {
      f = 0.38 + edgeMag[pixelIdx] * 0.34;
    } else if (band === 1) {
      f = 0.06 + edgeMag[pixelIdx] * 0.28;
    } else {
      f = 0.74 + accent[pixelIdx] * 0.26;
    }

    return {
      band,
      x,
      y,
      z,
      tone: t,
      feature: clamp(f, 0, 1),
      angle: Math.atan2(y, x),
      sortKey: Math.round((y + 1.0) * 14) * 10 + x,
    };
  };

  const stratum1 = [];
  for (let i = 0; i < s1Count; i++) {
    const idx = sum1 > 0
      ? sampleWeightedIndex(w1, c1, sum1, rng)
      : fgIndices[Math.floor(rng() * fgIndices.length)];
    stratum1.push(makePoint(idx, 0, 0.65));
  }
  stratum1.sort((a, b) => a.angle - b.angle);

  const stratum2 = [];
  const step = Math.sqrt(fgIndices.length / s2Count);
  const lattice = [];
  for (let cy = 0; cy < ch; cy += step) {
    for (let cx = 0; cx < cw; cx += step) {
      const ix = clamp(Math.floor(cx + rng() * step), 0, cw - 1);
      const iy = clamp(Math.floor(cy + rng() * step), 0, ch - 1);
      const idx = iy * cw + ix;
      if (cropFg[idx]) {
        lattice.push(idx);
      }
    }
  }
  while (lattice.length < s2Count) {
    lattice.push(fgIndices[Math.floor(rng() * fgIndices.length)]);
  }
  for (let i = lattice.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = lattice[i];
    lattice[i] = lattice[j];
    lattice[j] = tmp;
  }
  for (let i = 0; i < s2Count; i++) {
    stratum2.push(makePoint(lattice[i], 1, 0.85));
  }
  stratum2.sort((a, b) => a.sortKey - b.sortKey);

  const stratum3 = [];
  for (let i = 0; i < s3Count; i++) {
    const idx = sum3 > 0
      ? sampleWeightedIndex(w3, c3, sum3, rng)
      : fgIndices[Math.floor(rng() * fgIndices.length)];
    stratum3.push(makePoint(idx, 2, 0.55));
  }
  stratum3.sort((a, b) => a.angle - b.angle);

  const combined = [...stratum1, ...stratum2, ...stratum3];

  const bytes = new Uint8Array(HARDWARE_PARTICLE_COUNT * 7);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < HARDWARE_PARTICLE_COUNT; i++) {
    const p = combined[i];
    const off = i * 7;
    const qx = clamp(Math.round(p.x * 10000), -32767, 32767);
    const qy = clamp(Math.round(p.y * 10000), -32767, 32767);
    const qz = clamp(Math.round((clamp(p.z / 0.35, -1, 1)) * 127), -127, 127);
    const qTone = clamp(Math.round(p.tone * 255), 0, 255);
    const qFeature = clamp(Math.round(p.feature * 255), 0, 255);

    view.setInt16(off, qx, true);
    view.setInt16(off + 2, qy, true);
    view.setInt8(off + 4, qz);
    view.setUint8(off + 5, qTone);
    view.setUint8(off + 6, qFeature);
  }

  const base64 = Buffer.from(bytes).toString('base64');

  console.log(
    `[${name}] decoded ${width}x${height} (${mode}) | fg=${(fgRatio * 100).toFixed(1)}% | crop=${cw}x${ch} -> (${(halfW * 2).toFixed(2)} x ${(halfH * 2).toFixed(2)}) | strata=${s1Count}/${s2Count}/${s3Count} | base64=${(base64.length / 1024).toFixed(1)} KB`,
  );

  return base64;
}

function main() {
  const [, , steamFramePath, dualSensePath] = process.argv;
  if (!steamFramePath || !dualSensePath) {
    console.error(
      'Usage: node scripts/bake-hero-clouds.mjs <steamFrameImagePath> <dualSenseImagePath>',
    );
    process.exit(1);
  }

  const steamFrameB64 = buildPointCloud(
    'steam-frame',
    steamFramePath,
    { maxHalfWidth: 1.02, maxHalfHeight: 0.64 },
    0x53544631,
  );
  const dualSenseB64 = buildPointCloud(
    'dualsense',
    dualSensePath,
    { maxHalfWidth: 0.96, maxHalfHeight: 0.68 },
    0x44534532,
  );

  const tsContent = `// Auto-generated by scripts/bake-hero-clouds.mjs — do not edit manually.
export const HARDWARE_PARTICLE_COUNT = ${HARDWARE_PARTICLE_COUNT} as const;
export const DUST_PARTICLE_COUNT = ${DUST_PARTICLE_COUNT} as const;

export type HardwareId = 'steam-frame' | 'dualsense';

export interface HardwareMeta {
  id: HardwareId;
  label: string;
}

export const HARDWARE_META: readonly HardwareMeta[] = [
  {
    id: 'steam-frame',
    label: 'VALVE STEAM FRAME',
  },
  {
    id: 'dualsense',
    label: 'PS5 DUALSENSE EDGE',
  },
] as const;

export interface HardwarePointCloud {
  id: HardwareId;
  count: number;
  positions: Float32Array;
  tone: Float32Array;
  feature: Float32Array;
}

const STEAM_FRAME_B64 =
  '${steamFrameB64}';

const DUALSENSE_B64 =
  '${dualSenseB64}';

function decodeBase64Bytes(b64: string): Uint8Array {
  if (typeof globalThis.atob === 'function') {
    const bin = globalThis.atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

function decodeCloud(id: HardwareId, b64: string): HardwarePointCloud {
  const bytes = decodeBase64Bytes(b64);
  const count = HARDWARE_PARTICLE_COUNT;
  const positions = new Float32Array(count * 3);
  const tone = new Float32Array(count);
  const feature = new Float32Array(count);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  for (let i = 0; i < count; i++) {
    const off = i * 7;
    const pOff = i * 3;
    positions[pOff] = view.getInt16(off, true) / 10000;
    positions[pOff + 1] = view.getInt16(off + 2, true) / 10000;
    positions[pOff + 2] = (view.getInt8(off + 4) / 127) * 0.35;
    tone[i] = view.getUint8(off + 5) / 255;
    feature[i] = view.getUint8(off + 6) / 255;
  }

  return { id, count, positions, tone, feature };
}

export function decodeBakedClouds(): readonly [HardwarePointCloud, HardwarePointCloud] {
  return [
    decodeCloud('steam-frame', STEAM_FRAME_B64),
    decodeCloud('dualsense', DUALSENSE_B64),
  ] as const;
}
`;

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, tsContent, 'utf8');
  console.log(`Wrote ${path.relative(ROOT_DIR, OUTPUT_FILE)} (${(tsContent.length / 1024).toFixed(1)} KB)`);
}

main();
