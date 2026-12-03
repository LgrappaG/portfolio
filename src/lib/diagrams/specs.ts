import type { ProjectEntry } from '@/types/portfolio';

export interface DiagramPoint {
  x: number;
  y: number;
}

export interface DiagramNode {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  width: number;
  height: number;
  focal?: boolean;
}

export interface DiagramConnector {
  id: string;
  points: DiagramPoint[];
  accent?: boolean;
  dashed?: boolean;
  arrowLabel?: string;
}

export interface DiagramCallout {
  text: string;
  x: number;
  y: number;
  anchor: 'start' | 'end';
  leaderPath: string;
  dot: DiagramPoint;
}

export interface DiagramLegendItem {
  label: string;
  kind: 'focal' | 'standard' | 'async';
}

export interface ProjectDiagramSpec {
  slug: string;
  title: string;
  description: string;
  width: number;
  height: number;
  nodes: DiagramNode[];
  connectors: DiagramConnector[];
  callouts: DiagramCallout[];
  legend: DiagramLegendItem[];
}

/**
 * Converts a strictly orthogonal waypoint list into an SVG path with rounded
 * quarter-arc bends (`r=8` by default), avoiding diagonal connectors.
 */
export function buildOrthogonalPath(
  points: ReadonlyArray<DiagramPoint>,
  radius = 8,
): string {
  if (points.length === 0) return '';
  const first = points[0]!;
  if (points.length === 1) return `M ${first.x} ${first.y}`;

  const parts: string[] = [`M ${first.x} ${first.y}`];

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const next = points[i + 1]!;

    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;

    const len1 = Math.hypot(dx1, dy1);
    const len2 = Math.hypot(dx2, dy2);

    if (len1 === 0 || len2 === 0) {
      parts.push(`L ${curr.x} ${curr.y}`);
      continue;
    }

    const ux1 = dx1 / len1;
    const uy1 = dy1 / len1;
    const ux2 = dx2 / len2;
    const uy2 = dy2 / len2;

    const cross = ux1 * uy2 - uy1 * ux2;
    if (Math.abs(cross) < 1e-6) {
      parts.push(`L ${curr.x} ${curr.y}`);
      continue;
    }

    const r = Math.min(radius, len1 / 2, len2 / 2);
    const enterX = curr.x - ux1 * r;
    const enterY = curr.y - uy1 * r;
    const exitX = curr.x + ux2 * r;
    const exitY = curr.y + uy2 * r;
    const sweep = cross > 0 ? 1 : 0;

    parts.push(`L ${enterX} ${enterY}`);
    parts.push(`A ${r} ${r} 0 0 ${sweep} ${exitX} ${exitY}`);
  }

  const last = points[points.length - 1]!;
  parts.push(`L ${last.x} ${last.y}`);
  return parts.join(' ');
}

const BESPOKE_SPECS: Record<string, ProjectDiagramSpec> = {
  'discord-translator': {
    slug: 'discord-translator',
    title: 'Discord-Translator Local Audio Pipeline',
    description:
      'Architecture diagram showing WASAPI loopback capture and async Vencord speaker metadata merging into local ONNX VAD, Whisper, llama.cpp sidecars, and Tauri 2 IPC.',
    width: 720,
    height: 248,
    nodes: [
      {
        id: 'wasapi',
        label: 'Discord.exe',
        sublabel: 'WASAPI loopback',
        x: 20,
        y: 48,
        width: 144,
        height: 56,
      },
      {
        id: 'vencord',
        label: 'Vencord Bridge',
        sublabel: 'Speaker meta',
        x: 20,
        y: 148,
        width: 144,
        height: 56,
      },
      {
        id: 'vad',
        label: 'VAD + CAM++',
        sublabel: 'ONNX voiceprint',
        x: 204,
        y: 96,
        width: 144,
        height: 56,
        focal: true,
      },
      {
        id: 'sidecars',
        label: 'Whisper + LLM',
        sublabel: 'Local sidecars',
        x: 384,
        y: 96,
        width: 152,
        height: 56,
        focal: true,
      },
      {
        id: 'tauri',
        label: 'Tauri 2 IPC',
        sublabel: 'Teleprompter',
        x: 572,
        y: 96,
        width: 128,
        height: 56,
      },
    ],
    connectors: [
      {
        id: 'c1',
        points: [
          { x: 164, y: 76 },
          { x: 184, y: 76 },
          { x: 184, y: 112 },
          { x: 204, y: 112 },
        ],
      },
      {
        id: 'c2',
        dashed: true,
        points: [
          { x: 164, y: 176 },
          { x: 184, y: 176 },
          { x: 184, y: 140 },
          { x: 204, y: 140 },
        ],
      },
      {
        id: 'c3',
        accent: true,
        points: [
          { x: 348, y: 124 },
          { x: 384, y: 124 },
        ],
      },
      {
        id: 'c4',
        accent: true,
        points: [
          { x: 536, y: 124 },
          { x: 572, y: 124 },
        ],
      },
    ],
    callouts: [
      {
        text: 'zero cloud voice upload',
        x: 696,
        y: 36,
        anchor: 'end',
        leaderPath: 'M 552 40 Q 492 52 460 94',
        dot: { x: 460, y: 94 },
      },
    ],
    legend: [
      { label: 'Core inference stage', kind: 'focal' },
      { label: 'Process / UI boundary', kind: 'standard' },
      { label: 'Async speaker bridge', kind: 'async' },
    ],
  },

  'krita-3d-model-preview': {
    slug: 'krita-3d-model-preview',
    title: 'Krita 3D Viewport GPU Sync',
    description:
      'Dual-track architecture diagram pairing brush dirty-rect GPU texture sync via glTexSubImage2D with an async Rust FBX/GLB/OBJ mesh loader inside the OpenGL dock.',
    width: 720,
    height: 248,
    nodes: [
      {
        id: 'krita',
        label: 'Krita Canvas',
        sublabel: 'Brush dirty rect',
        x: 24,
        y: 52,
        width: 152,
        height: 56,
      },
      {
        id: 'texsync',
        label: 'glTexSubImage2D',
        sublabel: 'Zero-copy GPU sync',
        x: 248,
        y: 52,
        width: 164,
        height: 56,
        focal: true,
      },
      {
        id: 'mesh',
        label: 'Rust Mesh Loader',
        sublabel: 'FBX · GLB · OBJ',
        x: 248,
        y: 152,
        width: 164,
        height: 56,
      },
      {
        id: 'viewport',
        label: 'OpenGL Dock',
        sublabel: 'VRC Toon / Lit',
        x: 496,
        y: 96,
        width: 176,
        height: 56,
        focal: true,
      },
    ],
    connectors: [
      {
        id: 'c1',
        points: [
          { x: 176, y: 80 },
          { x: 248, y: 80 },
        ],
      },
      {
        id: 'c2',
        accent: true,
        points: [
          { x: 412, y: 80 },
          { x: 456, y: 80 },
          { x: 456, y: 112 },
          { x: 496, y: 112 },
        ],
      },
      {
        id: 'c3',
        dashed: true,
        points: [
          { x: 412, y: 180 },
          { x: 456, y: 180 },
          { x: 456, y: 140 },
          { x: 496, y: 140 },
        ],
      },
    ],
    callouts: [
      {
        text: 'dirty-rect sync, no full-frame copy',
        x: 696,
        y: 32,
        anchor: 'end',
        leaderPath: 'M 464 36 Q 396 30 332 50',
        dot: { x: 332, y: 50 },
      },
    ],
    legend: [
      { label: 'GPU texture & shader path', kind: 'focal' },
      { label: 'Host canvas', kind: 'standard' },
      { label: 'Async Rust parser', kind: 'async' },
    ],
  },

  'aula-battery': {
    slug: 'aula-battery',
    title: 'Aula-Battery Win32 Tray Pipeline',
    description:
      'Pure Rust Win32 architecture routing USB HID and Bluetooth reports through a hotplug worker and PostMessageW state diff to a native GDI tray popup.',
    width: 720,
    height: 224,
    nodes: [
      {
        id: 'hid',
        label: 'USB HID / BT',
        sublabel: '2.4G · 8K · USB-C',
        x: 24,
        y: 88,
        width: 144,
        height: 56,
      },
      {
        id: 'worker',
        label: 'Hotplug Worker',
        sublabel: 'Device notify',
        x: 204,
        y: 88,
        width: 144,
        height: 56,
      },
      {
        id: 'diff',
        label: 'AppState Diff',
        sublabel: 'PostMessageW',
        x: 384,
        y: 88,
        width: 144,
        height: 56,
        focal: true,
      },
      {
        id: 'gdi',
        label: 'GDI Tray UI',
        sublabel: 'Per-monitor DPI',
        x: 564,
        y: 88,
        width: 136,
        height: 56,
        focal: true,
      },
    ],
    connectors: [
      { id: 'c1', points: [{ x: 168, y: 116 }, { x: 204, y: 116 }] },
      { id: 'c2', accent: true, points: [{ x: 348, y: 116 }, { x: 384, y: 116 }] },
      { id: 'c3', accent: true, points: [{ x: 528, y: 116 }, { x: 564, y: 116 }] },
    ],
    callouts: [
      {
        text: '< 1 MB pure Win32, no WebView2',
        x: 696,
        y: 36,
        anchor: 'end',
        leaderPath: 'M 548 40 Q 608 48 632 86',
        dot: { x: 632, y: 86 },
      },
    ],
    legend: [
      { label: 'Native UI wake & render', kind: 'focal' },
      { label: 'HID transport & listener', kind: 'standard' },
    ],
  },

  designbox: {
    slug: 'designbox',
    title: 'DesignBox Non-Destructive Sanitizer Flow',
    description:
      'Layout studio pipeline passing canvas state and inspector attributes through a non-destructive F2U CSS sanitizer into responsive Bootstrap 4 HTML.',
    width: 720,
    height: 224,
    nodes: [
      {
        id: 'canvas',
        label: 'Layout Canvas',
        sublabel: 'Snap + rulers',
        x: 24,
        y: 88,
        width: 144,
        height: 56,
      },
      {
        id: 'inspector',
        label: '4-Tab Inspector',
        sublabel: 'Style + layout',
        x: 204,
        y: 88,
        width: 144,
        height: 56,
      },
      {
        id: 'sanitizer',
        label: 'F2U Sanitizer',
        sublabel: 'Mode masking',
        x: 384,
        y: 88,
        width: 144,
        height: 56,
        focal: true,
      },
      {
        id: 'export',
        label: 'Bootstrap 4',
        sublabel: 'HTML export',
        x: 564,
        y: 88,
        width: 136,
        height: 56,
      },
    ],
    connectors: [
      { id: 'c1', points: [{ x: 168, y: 116 }, { x: 204, y: 116 }] },
      { id: 'c2', accent: true, points: [{ x: 348, y: 116 }, { x: 384, y: 116 }] },
      { id: 'c3', points: [{ x: 528, y: 116 }, { x: 564, y: 116 }] },
    ],
    callouts: [
      {
        text: 'masked CSS survives mode switches',
        x: 696,
        y: 36,
        anchor: 'end',
        leaderPath: 'M 496 40 Q 472 56 456 86',
        dot: { x: 456, y: 86 },
      },
    ],
    legend: [
      { label: 'Shielded export sanitizer', kind: 'focal' },
      { label: 'Editor & grid stages', kind: 'standard' },
    ],
  },

  unityai: {
    slug: 'unityai',
    title: 'UnityAI Editor Code Generation Flow',
    description:
      'Unity EditorWindow prompt routed via local Ollama or external LLM API to generate and compile verified C# MonoBehaviour assets.',
    width: 720,
    height: 224,
    nodes: [
      {
        id: 'prompt',
        label: 'EditorWindow',
        sublabel: 'Mechanic prompt',
        x: 24,
        y: 88,
        width: 144,
        height: 56,
      },
      {
        id: 'router',
        label: 'Model Router',
        sublabel: 'Ollama / API',
        x: 204,
        y: 88,
        width: 144,
        height: 56,
        focal: true,
      },
      {
        id: 'codegen',
        label: 'C# Generator',
        sublabel: 'MonoBehaviour',
        x: 384,
        y: 88,
        width: 144,
        height: 56,
      },
      {
        id: 'compile',
        label: 'Unity Compile',
        sublabel: 'Asset refresh',
        x: 564,
        y: 88,
        width: 136,
        height: 56,
      },
    ],
    connectors: [
      { id: 'c1', accent: true, points: [{ x: 168, y: 116 }, { x: 204, y: 116 }] },
      { id: 'c2', dashed: true, points: [{ x: 348, y: 116 }, { x: 384, y: 116 }] },
      { id: 'c3', points: [{ x: 528, y: 116 }, { x: 564, y: 116 }] },
    ],
    callouts: [
      {
        text: '305+ automated verification cases',
        x: 696,
        y: 36,
        anchor: 'end',
        leaderPath: 'M 572 40 Q 612 56 632 86',
        dot: { x: 632, y: 86 },
      },
    ],
    legend: [
      { label: 'Offline / API router', kind: 'focal' },
      { label: 'Unity Editor stage', kind: 'standard' },
      { label: 'Generated C# handoff', kind: 'async' },
    ],
  },

  'workflows-agents': {
    slug: 'workflows-agents',
    title: 'Workflows-Agents MCP Orchestration',
    description:
      'Unity MCP task intake routed across 585 specialist skill manifests and 63 engineering workflows through an 8-gate validation sequence.',
    width: 720,
    height: 224,
    nodes: [
      {
        id: 'intake',
        label: 'Task Intake',
        sublabel: 'Unity MCP',
        x: 24,
        y: 88,
        width: 144,
        height: 56,
      },
      {
        id: 'skills',
        label: 'Skill Router',
        sublabel: '585 manifests',
        x: 204,
        y: 88,
        width: 144,
        height: 56,
        focal: true,
      },
      {
        id: 'agents',
        label: 'Agent Pipeline',
        sublabel: '63 workflows',
        x: 384,
        y: 88,
        width: 144,
        height: 56,
      },
      {
        id: 'gates',
        label: '8-Gate Check',
        sublabel: 'VR · PC · Mobile',
        x: 564,
        y: 88,
        width: 136,
        height: 56,
        focal: true,
      },
    ],
    connectors: [
      { id: 'c1', accent: true, points: [{ x: 168, y: 116 }, { x: 204, y: 116 }] },
      { id: 'c2', points: [{ x: 348, y: 116 }, { x: 384, y: 116 }] },
      { id: 'c3', accent: true, points: [{ x: 528, y: 116 }, { x: 564, y: 116 }] },
    ],
    callouts: [
      {
        text: 'token-budgeted specialist routing',
        x: 24,
        y: 36,
        anchor: 'start',
        leaderPath: 'M 204 40 Q 248 52 276 86',
        dot: { x: 276, y: 86 },
      },
    ],
    legend: [
      { label: 'Routing & verification gate', kind: 'focal' },
      { label: 'Execution stage', kind: 'standard' },
    ],
  },

  artevren: {
    slug: 'artevren',
    title: 'Artevren Spatial VR Streaming & Quest Runtime',
    description:
      'Meta Quest OpenXR architecture streaming JSON scene graphs and GLB/Draco assets with persistent disk caching alongside QR/JWT auth and Avaturn IK.',
    width: 720,
    height: 248,
    nodes: [
      {
        id: 'rest',
        label: 'REST / JSON API',
        sublabel: 'Scene graph · 360°',
        x: 24,
        y: 52,
        width: 152,
        height: 56,
      },
      {
        id: 'gltfast',
        label: 'glTFast + Draco',
        sublabel: 'Async disk cache',
        x: 236,
        y: 52,
        width: 156,
        height: 56,
        focal: true,
      },
      {
        id: 'auth',
        label: 'QR Auth & Avatars',
        sublabel: 'JWT · Avaturn · IK',
        x: 236,
        y: 152,
        width: 156,
        height: 56,
      },
      {
        id: 'quest',
        label: 'Meta Quest XR',
        sublabel: '72–120 Hz Vulkan',
        x: 492,
        y: 96,
        width: 184,
        height: 56,
        focal: true,
      },
    ],
    connectors: [
      { id: 'c1', points: [{ x: 176, y: 80 }, { x: 236, y: 80 }] },
      {
        id: 'c2',
        accent: true,
        points: [
          { x: 392, y: 80 },
          { x: 444, y: 80 },
          { x: 444, y: 112 },
          { x: 492, y: 112 },
        ],
      },
      {
        id: 'c3',
        dashed: true,
        points: [
          { x: 392, y: 180 },
          { x: 444, y: 180 },
          { x: 444, y: 140 },
          { x: 492, y: 140 },
        ],
      },
    ],
    callouts: [
      {
        text: '72–120 Hz standalone VR frame budget',
        x: 696,
        y: 32,
        anchor: 'end',
        leaderPath: 'M 604 38 Q 592 64 584 94',
        dot: { x: 584, y: 94 },
      },
    ],
    legend: [
      { label: 'Streaming & Quest runtime', kind: 'focal' },
      { label: 'Backend scene API', kind: 'standard' },
      { label: 'Auth & avatar IK sync', kind: 'async' },
    ],
  },

  choban: {
    slug: 'choban',
    title: 'Choban GPU Foliage, Quadruped IK & Flocking Pipeline',
    description:
      'Unity 6 simulation combining geospatial parcel streaming, HLSL compute-shader instanced foliage, Fermat-spiral herd/pack AI, and custom FABRIK quadruped IK.',
    width: 720,
    height: 248,
    nodes: [
      {
        id: 'gis',
        label: 'GIS & Heightmap',
        sublabel: 'glTFast · 5-pt ray',
        x: 20,
        y: 48,
        width: 152,
        height: 56,
      },
      {
        id: 'hlsl',
        label: 'HLSL Compute',
        sublabel: 'AppendBuffer · cull',
        x: 224,
        y: 48,
        width: 164,
        height: 56,
        focal: true,
      },
      {
        id: 'ai',
        label: 'Herd & Pack AI',
        sublabel: '137.5° spiral · FSM',
        x: 20,
        y: 152,
        width: 152,
        height: 56,
      },
      {
        id: 'ik',
        label: 'Quadruped FABRIK',
        sublabel: 'Bend · trot gait',
        x: 224,
        y: 152,
        width: 164,
        height: 56,
        focal: true,
      },
      {
        id: 'unity',
        label: 'Unity 6 URP',
        sublabel: 'PC · Mobile · 3×3 Nav',
        x: 492,
        y: 96,
        width: 184,
        height: 56,
      },
    ],
    connectors: [
      { id: 'c1', points: [{ x: 172, y: 76 }, { x: 224, y: 76 }] },
      {
        id: 'c2',
        accent: true,
        points: [
          { x: 388, y: 76 },
          { x: 440, y: 76 },
          { x: 440, y: 112 },
          { x: 492, y: 112 },
        ],
      },
      { id: 'c3', dashed: true, points: [{ x: 172, y: 180 }, { x: 224, y: 180 }] },
      {
        id: 'c4',
        accent: true,
        points: [
          { x: 388, y: 180 },
          { x: 440, y: 180 },
          { x: 440, y: 140 },
          { x: 492, y: 140 },
        ],
      },
    ],
    callouts: [
      {
        text: 'DrawMeshInstancedIndirect · custom IK',
        x: 696,
        y: 28,
        anchor: 'end',
        leaderPath: 'M 476 32 Q 396 24 316 46',
        dot: { x: 316, y: 46 },
      },
    ],
    legend: [
      { label: 'Custom GPU & IK solvers', kind: 'focal' },
      { label: 'Streaming & engine host', kind: 'standard' },
      { label: 'Flocking & predator AI', kind: 'async' },
    ],
  },
};

export type DiagramTarget = {
  id: string;
  name: string;
  runtime: string;
  language?: string;
  pipeline?: ProjectEntry['pipeline'];
};

export function getDiagramById(id: string): ProjectDiagramSpec | undefined {
  return BESPOKE_SPECS[id.toLowerCase()];
}

export function getDiagramForProject(project: DiagramTarget): ProjectDiagramSpec {
  const bespoke = BESPOKE_SPECS[project.id.toLowerCase()];
  if (bespoke) return bespoke;

  const stages =
    project.pipeline && project.pipeline.length > 0
      ? project.pipeline.slice(0, 4)
      : [
          { label: project.language ?? 'Source', detail: 'Implementation' },
          { label: project.runtime, detail: 'Runtime' },
        ];

  const count = stages.length;
  const width = 720;
  const height = 196;
  const nodeW = count <= 2 ? 220 : count === 3 ? 184 : 144;
  const nodeH = 56;
  const gap = count <= 2 ? 80 : count === 3 ? 44 : 32;
  const totalRowW = count * nodeW + (count - 1) * gap;
  // Snap startX to nearest 4px grid
  const startX = Math.floor((width - totalRowW) / 2 / 4) * 4;
  const y = 72;
  const focalIndex = Math.min(1, count - 1);

  const nodes: DiagramNode[] = stages.map((stage, idx) => ({
    id: `stage-${idx}`,
    label: stage.label,
    sublabel: stage.detail,
    x: startX + idx * (nodeW + gap),
    y,
    width: nodeW,
    height: nodeH,
    focal: idx === focalIndex,
  }));

  const connectors: DiagramConnector[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const curr = nodes[i]!;
    const next = nodes[i + 1]!;
    connectors.push({
      id: `edge-${i}`,
      accent: next.focal,
      points: [
        { x: curr.x + curr.width, y: y + nodeH / 2 },
        { x: next.x, y: y + nodeH / 2 },
      ],
    });
  }

  const focalNode = nodes[focalIndex]!;
  const dotX = Math.floor((focalNode.x + focalNode.width / 2) / 4) * 4;

  return {
    slug: project.id.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
    title: `${project.name} Architecture`,
    description: `${project.name} execution flow across ${stages.map((s) => s.label).join(', ')}.`,
    width,
    height,
    nodes,
    connectors,
    callouts: [
      {
        text: project.runtime.toLowerCase(),
        x: Math.min(width - 24, dotX + 120),
        y: 32,
        anchor: 'end',
        leaderPath: `M ${Math.min(width - 48, dotX + 64)} 36 Q ${dotX + 20} 48 ${dotX} ${y - 2}`,
        dot: { x: dotX, y: y - 2 },
      },
    ],
    legend: [
      { label: 'Primary runtime stage', kind: 'focal' },
      { label: 'Supporting stage', kind: 'standard' },
    ],
  };
}
