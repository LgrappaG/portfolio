import { CAMERA_Z, type ParticleFieldState } from '@/lib/hero/particleField';

export interface SpotlightPalette {
  canvas: string;
  surface: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  inkGraphics: string;
  isDark: boolean;
}

export interface StageLayout {
  width: number;
  height: number;
  dpr: number;
  stageNormX: number;
  stageNormY: number;
  stagePxX: number;
  stagePxY: number;
  worldScalePx: number;
}

export interface SpotlightRenderer {
  readonly mode: 'webgl2' | 'canvas2d';
  resize(width: number, height: number, dpr: number): StageLayout;
  render(state: ParticleFieldState, palette: SpotlightPalette): void;
  dispose(): void;
}

export function readSpotlightPalette(): SpotlightPalette {
  const styles = getComputedStyle(document.documentElement);
  const readVar = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;
  const isDark = document.documentElement.classList.contains('dark');

  return {
    canvas: readVar('--bg-canvas', isDark ? '#110F0E' : '#F3ECE2'),
    surface: readVar('--surface-solid', isDark ? '#181513' : '#FAF6F0'),
    textPrimary: readVar('--text-primary', isDark ? '#EFE8DC' : '#1A1614'),
    textMuted: readVar('--text-muted', isDark ? '#82786D' : '#786D64'),
    accent: readVar('--accent', isDark ? '#E08A54' : '#B8531E'),
    inkGraphics: readVar('--ink-graphics', isDark ? '#D9B382' : '#8E6533'),
    isDark,
  };
}

export function computeStageLayout(width: number, height: number, dpr = 1): StageLayout {
  const safeW = Math.max(320, width);
  const safeH = Math.max(480, height);
  const safeDpr = Math.min(Math.max(1, dpr), 2);

  const stageNormX = 0.5;
  let stageNormY = 0.40;
  let widthFactor = 0.25;

  if (safeW < 768) {
    stageNormY = 0.35;
    widthFactor = 0.36;
  } else if (safeW < 1024) {
    stageNormY = 0.38;
    widthFactor = 0.28;
  }

  const worldScalePx = Math.min(safeW * widthFactor, safeH * 0.34);

  return {
    width: safeW,
    height: safeH,
    dpr: safeDpr,
    stageNormX,
    stageNormY,
    stagePxX: safeW * stageNormX,
    stagePxY: safeH * stageNormY,
    worldScalePx,
  };
}

export function screenToStageLocal(
  localPxX: number,
  localPxY: number,
  layout: StageLayout,
): { x: number; y: number } {
  const invScale = 1 / Math.max(1, layout.worldScalePx);
  return {
    x: (localPxX - layout.stagePxX) * invScale,
    y: -(localPxY - layout.stagePxY) * invScale,
  };
}

function parseCssColorToRgb01(color: string, fallback: [number, number, number]): [number, number, number] {
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      const r = parseInt(hex[0]! + hex[0]!, 16);
      const g = parseInt(hex[1]! + hex[1]!, 16);
      const b = parseInt(hex[2]! + hex[2]!, 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return [r / 255, g / 255, b / 255];
      }
    } else if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        return [r / 255, g / 255, b / 255];
      }
    }
  }

  const rgbMatch = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgbMatch) {
    return [
      Number(rgbMatch[1]) / 255,
      Number(rgbMatch[2]) / 255,
      Number(rgbMatch[3]) / 255,
    ];
  }
  return fallback;
}

const SPOTLIGHT_VERT = `#version 300 es
precision highp float;

const vec2 QUAD[4] = vec2[4](
  vec2(-1.0, -1.0),
  vec2( 1.0, -1.0),
  vec2(-1.0,  1.0),
  vec2( 1.0,  1.0)
);

void main() {
  gl_Position = vec4(QUAD[gl_VertexID], 0.0, 1.0);
}
`;

const SPOTLIGHT_FRAG = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform vec2 uStageGlPx;
uniform float uWorldScaleGl;
uniform float uTime;
uniform float uMorphGlow;
uniform float uIsDark;
uniform vec3 uSurface;
uniform vec3 uTextPrimary;
uniform vec3 uAccent;
uniform vec3 uInkGraphics;

out vec4 outColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

void main() {
  vec2 p = (gl_FragCoord.xy - uStageGlPx) / max(1.0, uWorldScaleGl);

  // Centered overhead architectural studio lamp
  vec2 apex = vec2(-0.04, 2.10);
  float floorY = -0.92;
  float t = clamp((apex.y - p.y) / (apex.y - floorY), 0.0, 1.38);
  float axisX = mix(apex.x, 0.0, t);
  float coneRadius = mix(0.14, 1.24, t);
  float radial = abs(p.x - axisX) / max(0.08, coneRadius);

  float shimmer = 0.88 + 0.12 * valueNoise(vec2(p.x * 2.2 + uTime * 0.08, p.y * 1.5 - uTime * 0.06));
  float beamRadial = smoothstep(1.14, 0.06, radial);
  float beamVertical = smoothstep(1.36, 0.92, t) * smoothstep(-0.04, 0.24, t);
  float beam = beamRadial * beamVertical * shimmer;
  float coreBeam = smoothstep(0.62, 0.0, radial) * beamVertical;

  // Floor caustic / shadow ellipse directly beneath centered hardware
  vec2 floorDelta = vec2(p.x / 0.96, (p.y - (-0.88)) / 0.22);
  float floorDist = length(floorDelta);
  float floorPool = exp(-floorDist * floorDist * 2.35);
  float floorRing = smoothstep(1.05, 0.62, floorDist) * smoothstep(0.28, 0.82, floorDist);

  float halo = exp(-dot(p * vec2(0.9, 1.15), p * vec2(0.9, 1.15)) * 1.45);

  if (uIsDark > 0.5) {
    vec3 coneCol = mix(uAccent, uInkGraphics, 0.42);
    coneCol = mix(coneCol, uTextPrimary, coreBeam * 0.55);
    float beamAlpha = beam * 0.095 + coreBeam * 0.055 + halo * 0.055;

    vec3 poolCol = mix(uAccent, uInkGraphics, 0.35);
    float poolAlpha = floorPool * (0.13 + uMorphGlow * 0.11) + floorRing * 0.05;

    vec3 col = coneCol * beamAlpha + poolCol * poolAlpha;
    float alpha = clamp(beamAlpha + poolAlpha, 0.0, 0.55);
    outColor = vec4(col, alpha);
  } else {
    // Light mode: warm architectural gallery sunbeam + shadow-masked espresso ground shadow
    vec3 beamHighlight = mix(uSurface, vec3(1.0, 0.99, 0.97), 0.7);
    float shadowMask = 1.0 - floorPool * 0.85;
    float sunAlpha = (beam * 0.36 + coreBeam * 0.22 + halo * 0.12) * shadowMask;
    float outsideShade = (1.0 - beamRadial) * 0.045;

    vec3 shadowInk = vec3(0.10, 0.085, 0.075);
    float shadowAlpha = floorPool * (0.14 + uMorphGlow * 0.04);
    float rustScatter = floorRing * 0.055;

    vec3 col = beamHighlight * sunAlpha + uInkGraphics * outsideShade + shadowInk * shadowAlpha + uAccent * rustScatter;
    float alpha = clamp(sunAlpha + outsideShade + shadowAlpha + rustScatter, 0.0, 0.65);
    outColor = vec4(col, alpha);
  }
}
`;

const PARTICLE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 aPos;
layout(location = 1) in float aHeat;
layout(location = 2) in float aTone;
layout(location = 3) in float aFeature;
layout(location = 4) in float aIsDust;

uniform vec2 uResolution;
uniform vec2 uStageNdc;
uniform float uWorldScalePx;
uniform float uDpr;
uniform float uRotX;
uniform float uRotY;
uniform float uBobY;
uniform float uIsDark;

out float vHeat;
out float vTone;
out float vFeature;
out float vIsDust;
out float vDepth;

void main() {
  vec3 pos = aPos;

  if (aIsDust < 0.5) {
    float cy = cos(uRotY);
    float sy = sin(uRotY);
    float x1 = pos.x * cy + pos.z * sy;
    float z1 = -pos.x * sy + pos.z * cy;

    float cx = cos(uRotX);
    float sx = sin(uRotX);
    float y2 = pos.y * cx - z1 * sx;
    float z2 = pos.y * sx + z1 * cx;

    pos = vec3(x1, y2 + uBobY, z2);
  } else {
    pos.x += sin(uRotY) * pos.z * 0.35;
  }

  float camZ = ${CAMERA_Z.toFixed(2)};
  float persp = camZ / max(0.75, camZ - pos.z);
  vec2 proj = pos.xy * persp;

  vec2 cssRes = uResolution / max(1.0, uDpr);
  vec2 ndc = uStageNdc + vec2(
    (proj.x * uWorldScalePx * 2.0) / max(1.0, cssRes.x),
    (proj.y * uWorldScalePx * 2.0) / max(1.0, cssRes.y)
  );

  gl_Position = vec4(ndc, clamp(-pos.z * 0.4, -0.95, 0.95), 1.0);

  float baseSize = aIsDust > 0.5
    ? (1.45 + aTone * 1.15)
    : (2.05 + aFeature * 1.1 + aHeat * 1.35 + max(0.0, pos.z) * 0.85);
  float lightBoost = uIsDark > 0.5 ? 1.0 : 1.08;
  gl_PointSize = clamp(baseSize * persp * uDpr * lightBoost, 1.5, 9.0);

  vHeat = aHeat;
  vTone = aTone;
  vFeature = aFeature;
  vIsDust = aIsDust;
  vDepth = clamp((pos.z + 0.35) / 0.70, 0.0, 1.0);
}
`;

const PARTICLE_FRAG = `#version 300 es
precision highp float;

in float vHeat;
in float vTone;
in float vFeature;
in float vIsDust;
in float vDepth;

uniform float uIsDark;
uniform vec3 uTextPrimary;
uniform vec3 uAccent;
uniform vec3 uInkGraphics;

out vec4 outColor;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float r = length(uv);
  if (r > 0.5) discard;

  float disc = smoothstep(0.50, 0.18, r);
  float core = smoothstep(0.28, 0.04, r);

  if (vIsDust > 0.5) {
    vec3 dustCol = mix(uInkGraphics, uAccent, 0.36 + vHeat * 0.64);
    float dustAlpha = disc * (uIsDark > 0.5 ? (0.24 + vHeat * 0.42) : (0.28 + vHeat * 0.42));
    outColor = vec4(dustCol, dustAlpha);
    return;
  }

  vec3 col;
  float alpha;

  if (uIsDark > 0.5) {
    vec3 shadowCol = mix(vec3(0.25, 0.22, 0.20), uTextPrimary, 0.14);
    col = mix(shadowCol, uTextPrimary, smoothstep(0.08, 0.92, vTone));

    float bevelMask = smoothstep(0.32, 0.55, vFeature) * (1.0 - smoothstep(0.68, 0.78, vFeature));
    col = mix(col, uInkGraphics, bevelMask * 0.48);

    float landmarkMask = smoothstep(0.70, 0.88, vFeature);
    col = mix(col, mix(uAccent, uTextPrimary, 0.25), landmarkMask * 0.72);

    vec3 hotCore = mix(uAccent, vec3(1.0, 0.86, 0.70), vHeat * 0.68);
    col = mix(col, hotCore, clamp(vHeat * 0.92, 0.0, 1.0));
    col += vec3(0.14, 0.11, 0.08) * core * (0.35 + vHeat * 0.65);

    alpha = disc * (0.58 + 0.28 * vTone + 0.14 * vFeature + 0.12 * vHeat + 0.08 * vDepth);
  } else {
    vec3 deepInk = vec3(0.085, 0.072, 0.065);
    vec3 midInk = vec3(0.33, 0.28, 0.245);
    col = mix(deepInk, midInk, smoothstep(0.08, 0.94, vTone));

    float bevelMask = smoothstep(0.32, 0.55, vFeature) * (1.0 - smoothstep(0.68, 0.78, vFeature));
    col = mix(col, mix(deepInk, uInkGraphics, 0.65), bevelMask * 0.55);

    float landmarkMask = smoothstep(0.70, 0.88, vFeature);
    col = mix(col, uAccent, landmarkMask * 0.82);

    vec3 hotRust = mix(uAccent, vec3(0.88, 0.36, 0.11), vHeat * 0.55);
    col = mix(col, hotRust, clamp(vHeat * 0.95, 0.0, 1.0));

    alpha = disc * (0.64 + 0.24 * (1.0 - vTone * 0.5) + 0.14 * vFeature + 0.12 * vHeat);
  }

  outColor = vec4(col, clamp(alpha, 0.0, 0.96));
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Failed to create WebGL shader');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vertSource: string,
  fragSource: string,
): WebGLProgram {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSource);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSource);
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    throw new Error('Failed to link WebGL program');
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || 'Unknown program link error';
    gl.deleteProgram(program);
    throw new Error(info);
  }
  return program;
}

function createWebGL2Renderer(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
): SpotlightRenderer {
  const spotProgram = createProgram(gl, SPOTLIGHT_VERT, SPOTLIGHT_FRAG);
  const particleProgram = createProgram(gl, PARTICLE_VERT, PARTICLE_FRAG);

  const spotVao = gl.createVertexArray();
  const particleVao = gl.createVertexArray();

  const posBuf = gl.createBuffer();
  const heatBuf = gl.createBuffer();
  const toneBuf = gl.createBuffer();
  const featureBuf = gl.createBuffer();
  const isDustBuf = gl.createBuffer();

  if (!spotVao || !particleVao || !posBuf || !heatBuf || !toneBuf || !featureBuf || !isDustBuf) {
    throw new Error('Failed to allocate WebGL2 buffers');
  }

  let allocatedCount = 0;
  let layout = computeStageLayout(canvas.clientWidth || 1280, canvas.clientHeight || 720, 1);

  const spotUniforms = {
    uResolution: gl.getUniformLocation(spotProgram, 'uResolution'),
    uStageGlPx: gl.getUniformLocation(spotProgram, 'uStageGlPx'),
    uWorldScaleGl: gl.getUniformLocation(spotProgram, 'uWorldScaleGl'),
    uTime: gl.getUniformLocation(spotProgram, 'uTime'),
    uMorphGlow: gl.getUniformLocation(spotProgram, 'uMorphGlow'),
    uIsDark: gl.getUniformLocation(spotProgram, 'uIsDark'),
    uSurface: gl.getUniformLocation(spotProgram, 'uSurface'),
    uTextPrimary: gl.getUniformLocation(spotProgram, 'uTextPrimary'),
    uAccent: gl.getUniformLocation(spotProgram, 'uAccent'),
    uInkGraphics: gl.getUniformLocation(spotProgram, 'uInkGraphics'),
  };

  const partUniforms = {
    uResolution: gl.getUniformLocation(particleProgram, 'uResolution'),
    uStageNdc: gl.getUniformLocation(particleProgram, 'uStageNdc'),
    uWorldScalePx: gl.getUniformLocation(particleProgram, 'uWorldScalePx'),
    uDpr: gl.getUniformLocation(particleProgram, 'uDpr'),
    uRotX: gl.getUniformLocation(particleProgram, 'uRotX'),
    uRotY: gl.getUniformLocation(particleProgram, 'uRotY'),
    uBobY: gl.getUniformLocation(particleProgram, 'uBobY'),
    uIsDark: gl.getUniformLocation(particleProgram, 'uIsDark'),
    uTextPrimary: gl.getUniformLocation(particleProgram, 'uTextPrimary'),
    uAccent: gl.getUniformLocation(particleProgram, 'uAccent'),
    uInkGraphics: gl.getUniformLocation(particleProgram, 'uInkGraphics'),
  };

  const ensureBuffers = (state: ParticleFieldState) => {
    if (allocatedCount === state.totalCount) return;
    allocatedCount = state.totalCount;

    gl.bindVertexArray(particleVao);

    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, state.pos.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, heatBuf);
    gl.bufferData(gl.ARRAY_BUFFER, state.heat.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, toneBuf);
    gl.bufferData(gl.ARRAY_BUFFER, state.tone.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, featureBuf);
    gl.bufferData(gl.ARRAY_BUFFER, state.feature.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, isDustBuf);
    gl.bufferData(gl.ARRAY_BUFFER, state.isDust, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 1, gl.UNSIGNED_BYTE, false, 0, 0);

    gl.bindVertexArray(null);
  };

  return {
    mode: 'webgl2',
    resize(width: number, height: number, dpr: number): StageLayout {
      layout = computeStageLayout(width, height, dpr);
      const pw = Math.floor(layout.width * layout.dpr);
      const ph = Math.floor(layout.height * layout.dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      canvas.style.width = `${layout.width}px`;
      canvas.style.height = `${layout.height}px`;
      gl.viewport(0, 0, pw, ph);
      return layout;
    },
    render(state: ParticleFieldState, palette: SpotlightPalette) {
      if (gl.isContextLost()) return;
      ensureBuffers(state);

      const pw = canvas.width;
      const ph = canvas.height;
      const isDarkF = palette.isDark ? 1.0 : 0.0;
      const surfaceRgb = parseCssColorToRgb01(palette.surface, [0.98, 0.96, 0.94]);
      const primaryRgb = parseCssColorToRgb01(palette.textPrimary, [0.94, 0.91, 0.86]);
      const accentRgb = parseCssColorToRgb01(palette.accent, [0.88, 0.54, 0.33]);
      const graphicsRgb = parseCssColorToRgb01(palette.inkGraphics, [0.85, 0.70, 0.51]);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);

      // Pass 1: Centered volumetric spotlight & ground caustic/shadow (premultiplied RGBA)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(spotProgram);
      gl.bindVertexArray(spotVao);
      gl.uniform2f(spotUniforms.uResolution, pw, ph);
      gl.uniform2f(
        spotUniforms.uStageGlPx,
        layout.stagePxX * layout.dpr,
        (layout.height - layout.stagePxY) * layout.dpr,
      );
      gl.uniform1f(spotUniforms.uWorldScaleGl, layout.worldScalePx * layout.dpr);
      gl.uniform1f(spotUniforms.uTime, state.time);
      gl.uniform1f(spotUniforms.uMorphGlow, state.morphGlow);
      gl.uniform1f(spotUniforms.uIsDark, isDarkF);
      gl.uniform3f(spotUniforms.uSurface, surfaceRgb[0], surfaceRgb[1], surfaceRgb[2]);
      gl.uniform3f(spotUniforms.uTextPrimary, primaryRgb[0], primaryRgb[1], primaryRgb[2]);
      gl.uniform3f(spotUniforms.uAccent, accentRgb[0], accentRgb[1], accentRgb[2]);
      gl.uniform3f(spotUniforms.uInkGraphics, graphicsRgb[0], graphicsRgb[1], graphicsRgb[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Pass 2: Upload mutated TypedArrays & render 2.5D particles
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, state.pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, heatBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, state.heat);
      gl.bindBuffer(gl.ARRAY_BUFFER, toneBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, state.tone);
      gl.bindBuffer(gl.ARRAY_BUFFER, featureBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, state.feature);

      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(particleProgram);
      gl.bindVertexArray(particleVao);
      gl.uniform2f(partUniforms.uResolution, pw, ph);
      gl.uniform2f(
        partUniforms.uStageNdc,
        layout.stageNormX * 2 - 1,
        1 - layout.stageNormY * 2,
      );
      gl.uniform1f(partUniforms.uWorldScalePx, layout.worldScalePx);
      gl.uniform1f(partUniforms.uDpr, layout.dpr);
      gl.uniform1f(partUniforms.uRotX, state.rotX);
      gl.uniform1f(partUniforms.uRotY, state.rotY);
      gl.uniform1f(partUniforms.uBobY, state.bobY);
      gl.uniform1f(partUniforms.uIsDark, isDarkF);
      gl.uniform3f(partUniforms.uTextPrimary, primaryRgb[0], primaryRgb[1], primaryRgb[2]);
      gl.uniform3f(partUniforms.uAccent, accentRgb[0], accentRgb[1], accentRgb[2]);
      gl.uniform3f(partUniforms.uInkGraphics, graphicsRgb[0], graphicsRgb[1], graphicsRgb[2]);
      gl.drawArrays(gl.POINTS, 0, state.totalCount);

      gl.bindVertexArray(null);
    },
    dispose() {
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(heatBuf);
      gl.deleteBuffer(toneBuf);
      gl.deleteBuffer(featureBuf);
      gl.deleteBuffer(isDustBuf);
      gl.deleteVertexArray(spotVao);
      gl.deleteVertexArray(particleVao);
      gl.deleteProgram(spotProgram);
      gl.deleteProgram(particleProgram);
    },
  };
}

function createCanvas2DFallbackRenderer(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
): SpotlightRenderer {
  let layout = computeStageLayout(canvas.clientWidth || 1280, canvas.clientHeight || 720, 1);

  return {
    mode: 'canvas2d',
    resize(width: number, height: number, dpr: number): StageLayout {
      layout = computeStageLayout(width, height, dpr);
      const pw = Math.floor(layout.width * layout.dpr);
      const ph = Math.floor(layout.height * layout.dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      canvas.style.width = `${layout.width}px`;
      canvas.style.height = `${layout.height}px`;
      ctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);
      return layout;
    },
    render(state: ParticleFieldState, palette: SpotlightPalette) {
      ctx.clearRect(0, 0, layout.width, layout.height);

      const cx = layout.stagePxX;
      const cy = layout.stagePxY;
      const s = layout.worldScalePx;

      ctx.save();
      const grad = ctx.createLinearGradient(cx - s * 0.04, cy - s * 2.1, cx, cy + s * 0.95);
      if (palette.isDark) {
        grad.addColorStop(0, 'rgba(239, 232, 220, 0.12)');
        grad.addColorStop(0.65, 'rgba(224, 138, 84, 0.08)');
        grad.addColorStop(1, 'rgba(224, 138, 84, 0.0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 253, 249, 0.42)');
        grad.addColorStop(0.75, 'rgba(184, 83, 30, 0.08)');
        grad.addColorStop(1, 'rgba(184, 83, 30, 0.0)');
      }
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.18, cy - s * 2.1);
      ctx.lineTo(cx + s * 0.10, cy - s * 2.1);
      ctx.lineTo(cx + s * 1.24, cy + s * 0.92);
      ctx.lineTo(cx - s * 1.24, cy + s * 0.92);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(cx, cy + s * 0.88, s * 0.88, s * 0.18, 0, 0, Math.PI * 2);
      ctx.fillStyle = palette.isDark ? 'rgba(224, 138, 84, 0.11)' : 'rgba(26, 22, 20, 0.11)';
      ctx.fill();
      ctx.restore();

      const cosY = Math.cos(state.rotY);
      const sinY = Math.sin(state.rotY);
      const cosX = Math.cos(state.rotX);
      const sinX = Math.sin(state.rotX);
      const pos = state.pos;
      const heat = state.heat;
      const feature = state.feature;
      const isDust = state.isDust;

      for (let i = 0; i < state.totalCount; i++) {
        if (isDust[i] === 0 && (i & 1) === 1) continue;
        const pOff = i * 3;
        let x = pos[pOff]!;
        let y = pos[pOff + 1]!;
        let z = pos[pOff + 2]!;

        if (isDust[i] === 0) {
          const x1 = x * cosY + z * sinY;
          const z1 = -x * sinY + z * cosY;
          const y2 = y * cosX - z1 * sinX;
          const z2 = y * sinX + z1 * cosX;
          x = x1;
          y = y2 + state.bobY;
          z = z2;
        }

        const persp = CAMERA_Z / Math.max(0.75, CAMERA_Z - z);
        const px = cx + x * persp * s;
        const py = cy - y * persp * s;
        const h = heat[i]!;
        const f = feature[i]!;

        ctx.fillStyle =
          h > 0.25 || f > 0.72
            ? palette.accent
            : f > 0.36
              ? palette.inkGraphics
              : palette.textPrimary;
        ctx.globalAlpha = isDust[i] ? 0.28 : 0.78;
        const rad = isDust[i] ? 1.2 : 1.7 + h * 0.9;
        ctx.fillRect(px - rad * 0.5, py - rad * 0.5, rad, rad);
      }
      ctx.globalAlpha = 1;
    },
    dispose() {
      // Nothing to release for Canvas 2D
    },
  };
}

export function createSpotlightRenderer(canvas: HTMLCanvasElement): SpotlightRenderer {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
    premultipliedAlpha: true,
  });

  if (gl) {
    try {
      return createWebGL2Renderer(canvas, gl);
    } catch {
      // Fall through cleanly to Canvas 2D fallback if shader compilation fails
    }
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire WebGL2 or 2D canvas context');
  }
  return createCanvas2DFallbackRenderer(canvas, ctx);
}
