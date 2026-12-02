import rawSnapshots from './repos.generated.json';
import type {
  DisciplineId,
  DisciplineMeta,
  GitHubRepoSnapshot,
  ProjectEntry,
} from '@/types/portfolio';

export const DISCIPLINES: Record<DisciplineId, DisciplineMeta> = {
  systems: {
    id: 'systems',
    label: 'Systems',
    shortLabel: 'SYS',
    inkVar: '--ink-systems',
    description: 'Native Windows utilities, Win32 services, USB HID, audio loopback, and Tauri runtimes.',
  },
  graphics: {
    id: 'graphics',
    label: '3D & Unity',
    shortLabel: '3D',
    inkVar: '--ink-graphics',
    description: 'OpenGL viewport tools, mesh loaders, Unity Editor extensions, and VR/XR systems.',
  },
  ai: {
    id: 'ai',
    label: 'Local AI',
    shortLabel: 'AI',
    inkVar: '--ink-ai',
    description: 'Offline LLM assistants, MCP skill orchestration, and multi-agent task pipelines.',
  },
  web: {
    id: 'web',
    label: 'Web Tools',
    shortLabel: 'WEB',
    inkVar: '--ink-web',
    description: 'Browser-based visual editors, layout sanitizers, and media API automation.',
  },
};

export const DISCIPLINE_ORDER: DisciplineId[] = ['systems', 'graphics', 'ai', 'web'];

interface CuratedProjectSeed {
  name: string;
  discipline: DisciplineId;
  featured: boolean;
  order: number;
  runtime: string;
  fallbackLanguage: string;
  summary: string;
  architectureNote: string;
  highlights: string[];
  stack: string[];
  pipeline: Array<{ label: string; detail: string }>;
}

const CURATED_SEEDS: CuratedProjectSeed[] = [
  {
    name: 'Discord-Translator',
    discipline: 'systems',
    featured: true,
    order: 1,
    runtime: 'Rust / Tauri 2',
    fallbackLanguage: 'Rust',
    summary:
      'Local-first Windows voice translator, live transcript feed, and speaking teleprompter running entirely on local audio and inference sidecars.',
    architectureNote:
      'Captures Discord.exe process loopback audio via WASAPI, fuses VAD segmentation with CAM++ speaker embeddings in ONNX Runtime, and streams Whisper plus llama.cpp translations over typed Tauri IPC.',
    highlights: [
      'WASAPI per-process loopback capture without system-wide audio mixing',
      'Local Whisper STT and llama.cpp HTTP sidecars with zero cloud voice upload',
      'Hybrid temporal and voiceprint speaker attribution bridged from Vencord',
    ],
    stack: ['Rust', 'Tauri 2', 'WASAPI', 'ONNX Runtime', 'Whisper', 'React 19', 'TypeScript'],
    pipeline: [
      { label: 'WASAPI Loopback', detail: 'Process audio' },
      { label: 'VAD + CAM++', detail: 'ONNX speaker ID' },
      { label: 'Whisper + LLM', detail: 'Local sidecars' },
      { label: 'Tauri 2 IPC', detail: 'Typed events' },
      { label: 'Teleprompter', detail: 'React feed' },
    ],
  },
  {
    name: 'krita-3d-model-preview',
    discipline: 'graphics',
    featured: true,
    order: 2,
    runtime: 'Python / Rust / OpenGL',
    fallbackLanguage: 'Python',
    summary:
      'Native in-Krita OpenGL 3D texture viewport docker backed by a Rust mesh loader, zero-copy brush dirty-rect GPU sync, and VRC Toon shading.',
    architectureNote:
      'Splits brush strokes into dirty rectangles uploaded via glTexSubImage2D into a shared GL texture per document while a Rust helper parses FBX, GLTF, and OBJ meshes asynchronously.',
    highlights: [
      'Zero-copy glTexSubImage2D texture sync driven by active brush dirty rectangles',
      'Rust mesh parser supporting FBX, GLB, GLTF, and OBJ with welded wireframe buffers',
      'Live blendshape sliders, manual material slot binding, and VRC Toon cel shading',
    ],
    stack: ['Python', 'PyQt5', 'OpenGL', 'Rust', 'ufbx', 'gltf', 'GLSL'],
    pipeline: [
      { label: 'Krita Canvas', detail: 'Brush dirty rect' },
      { label: 'GL Texture Sync', detail: 'glTexSubImage2D' },
      { label: 'Rust Mesh Loader', detail: 'FBX / GLB / OBJ' },
      { label: 'OpenGL Dock', detail: 'VRC Toon / Lit' },
    ],
  },
  {
    name: 'Aula-Battery',
    discipline: 'systems',
    featured: true,
    order: 3,
    runtime: 'Rust / Win32 API',
    fallbackLanguage: 'Rust',
    summary:
      'Sub-megabyte pure-Rust Windows system tray battery monitor for Aula F87 keyboards and SC900 Pro mice written directly against Win32.',
    architectureNote:
      'Monitors USB HID push reports and RegisterDeviceNotificationW hotplug events on a worker thread, then wakes a native GDI tray and per-monitor DPI v2 popup via PostMessageW.',
    highlights: [
      'Pure windows-sys Win32 binary with no Electron or WebView2 runtime overhead',
      'Multi-transport polling across 2.4G, 8K dongle, USB-C wired, and Bluetooth HID',
      'Dynamic GDI tray battery icons with sleep and disconnect state tracking',
    ],
    stack: ['Rust', 'Win32 API', 'windows-sys', 'USB HID', 'Bluetooth', 'GDI'],
    pipeline: [
      { label: 'HID + Bluetooth', detail: '2.4G / 8K / USB-C' },
      { label: 'Hotplug Worker', detail: 'Device events' },
      { label: 'AppState Diff', detail: 'PostMessageW' },
      { label: 'GDI Tray UI', detail: 'Per-monitor DPI' },
    ],
  },
  {
    name: 'DesignBox',
    discipline: 'web',
    featured: true,
    order: 4,
    runtime: 'React / TypeScript / Tauri 2',
    fallbackLanguage: 'TypeScript',
    summary:
      'Visual no-code layout studio for Toyhouse and Carrd Pro profiles featuring Figma-style snap guides, persistent rulers, and shielded F2U sanitization.',
    architectureNote:
      'Preserves advanced styling attributes non-destructively in project state while switching targets between Toyhouse F2U, Toyhouse Premium, and Carrd Pro, sanitizing restricted CSS during export.',
    highlights: [
      'Dual-mode F2U Safe and Pro engine preserving masked attributes across mode switches',
      'Object-to-object smart snap guides, draggable rulers, and multi-select gap alignment',
      'Clean responsive Bootstrap 4 row and column export with Toyhouse shell preview',
    ],
    stack: ['React 18', 'TypeScript', 'Vite', 'Tailwind CSS', 'Tauri 2', 'Bootstrap 4'],
    pipeline: [
      { label: 'Layout Canvas', detail: 'Snap + rulers' },
      { label: '4-Tab Inspector', detail: 'Style + layout' },
      { label: 'F2U Sanitizer', detail: 'Mode masking' },
      { label: 'HTML Export', detail: 'Bootstrap 4 grid' },
    ],
  },
  {
    name: 'UnityAI',
    discipline: 'graphics',
    featured: true,
    order: 5,
    runtime: 'C# / Unity Editor',
    fallbackLanguage: 'C#',
    summary:
      'Unity Editor C# mechanics code generator plugin supporting offline Ollama models and external API backends with an automated 305+ test suite.',
    architectureNote:
      'Accepts plain-English mechanic specifications inside the Unity Editor window, routes prompts to local Ollama or configured API providers, validates output, and imports compilable C# scripts.',
    highlights: [
      'Runs against local Ollama models at zero token cost or remote LLM APIs',
      'Generates Unity-ready C# MonoBehaviour scripts directly into project assets',
      'Backed by an automated verification suite covering 305+ cases',
    ],
    stack: ['C#', 'Unity 2021.3+', 'Ollama', 'EditorWindow', 'LLM API'],
    pipeline: [
      { label: 'Editor Prompt', detail: 'Mechanic spec' },
      { label: 'Model Router', detail: 'Ollama / API' },
      { label: 'C# Generator', detail: 'Script output' },
      { label: 'Asset Refresh', detail: 'Unity compile' },
    ],
  },
  {
    name: 'Workflows-Agents',
    discipline: 'ai',
    featured: true,
    order: 6,
    runtime: 'Python / Unity MCP',
    fallbackLanguage: 'Python',
    summary:
      'Multi-platform Unity MCP and agent orchestration toolkit organizing 63 workflows and 585 specialist skills across VR/XR, mobile, and desktop targets.',
    architectureNote:
      'Coordinates hierarchical specialist agents over Unity MCP tools with structured YAML skill manifests, token-budget controls, and an 8-gate validation sequence.',
    highlights: [
      'Structured inventory of 63 engineering workflows and 585 YAML-enriched skills',
      'Autonomous orchestration layer with error recovery and validation gates',
      'Targeted across Unity VR/XR, PC, mobile, WebGL, and console builds',
    ],
    stack: ['Python', 'Unity MCP', 'YAML', 'Multi-Agent', 'VR/XR'],
    pipeline: [
      { label: 'Task Intake', detail: 'Unity MCP' },
      { label: 'Skill Routing', detail: '585 manifests' },
      { label: 'Agent Pipeline', detail: 'Orchestration' },
      { label: '8-Gate Check', detail: 'Verified output' },
    ],
  },
  {
    name: 'Gemma4Jarvis',
    discipline: 'ai',
    featured: false,
    order: 7,
    runtime: 'Python / Ollama',
    fallbackLanguage: 'Python',
    summary:
      'Offline desktop assistant powered by local Google Gemma 4 via Ollama, wiring voice and CLI prompts to PowerShell system automation.',
    architectureNote:
      'Keeps inference local through Ollama with no cloud dependency, dispatching parsed intent to PowerShell process control, file operations, and app launching.',
    highlights: [
      'Local Gemma 4 inference via Ollama with voice and CLI input modes',
      'PowerShell integration for audio, brightness, process, and file tasks',
    ],
    stack: ['Python 3.11+', 'Gemma 4', 'Ollama', 'PowerShell', 'Local LLM'],
    pipeline: [
      { label: 'Voice / CLI', detail: 'Command input' },
      { label: 'Gemma 4 Local', detail: 'Ollama runtime' },
      { label: 'Intent Router', detail: 'Action parser' },
      { label: 'OS Execution', detail: 'PowerShell' },
    ],
  },
  {
    name: 'spotify-yt-sync',
    discipline: 'web',
    featured: false,
    order: 8,
    runtime: 'Node.js / TypeScript',
    fallbackLanguage: 'TypeScript',
    summary:
      'Playlist synchronization utility transferring Spotify tracks to YouTube Music using exact and fuzzy string matching with duplicate guards.',
    architectureNote:
      'Pulls playlist track metadata from the Spotify API, scores YouTube search candidates via fuzzy matching, and populates target playlists idempotently.',
    highlights: [
      'Exact and configurable fuzzy matching to resolve cross-platform track titles',
      'Duplicate prevention and scheduled cron execution support',
    ],
    stack: ['TypeScript', 'Node.js', 'Spotify API', 'YouTube API'],
    pipeline: [
      { label: 'Spotify API', detail: 'Playlist tracks' },
      { label: 'Fuzzy Matcher', detail: 'Title scoring' },
      { label: 'YouTube API', detail: 'Track lookup' },
      { label: 'Playlist Sync', detail: 'Deduplicated' },
    ],
  },
  {
    name: 'PolymarketAgent',
    discipline: 'ai',
    featured: false,
    order: 9,
    runtime: 'Python / Claude Tool-Use',
    fallbackLanguage: 'Python',
    summary:
      'Experimental tool-use research agent exploring prediction-market data ingestion and thresholded decision pipelines for study and testing only.',
    architectureNote:
      'Combines multi-source market collectors with a Claude tool-use decision loop and trade history memory strictly in sandboxed test mode.',
    highlights: [
      'Research-only sandbox architecture; not intended for live financial execution',
      'Modular market data collectors feeding a tool-use evaluation loop',
    ],
    stack: ['Python', 'Claude Tool-Use', 'Automation', 'Test Sandbox'],
    pipeline: [
      { label: 'Market Feeds', detail: 'Multi-source' },
      { label: 'Tool-Use Agent', detail: 'Decision loop' },
      { label: 'Threshold Gate', detail: 'Confidence check' },
      { label: 'Audit Memory', detail: 'Test logs' },
    ],
  },
  {
    name: 'Breaker-type-game-v1',
    discipline: 'graphics',
    featured: false,
    order: 10,
    runtime: 'C# / Early Prototype',
    fallbackLanguage: 'C#',
    summary:
      'Early brick-breaker prototype with A-D paddle movement and Space launch, kept in the archive as an early gameplay loop exercise.',
    architectureNote:
      'Minimal arcade loop focused on paddle velocity, collision rebound angles, and brick state transitions.',
    highlights: [
      'Archived first game prototype exploring input polling and 2D collision bounds',
    ],
    stack: ['C#', '2D Collision', 'Arcade Loop'],
    pipeline: [
      { label: 'A-D / Space', detail: 'Player input' },
      { label: 'Paddle Physics', detail: 'Velocity + bounds' },
      { label: 'Brick Grid', detail: 'Hit detection' },
    ],
  },
  {
    name: 'portfolio',
    discipline: 'web',
    featured: false,
    order: 11,
    runtime: 'React 19 / Vite / Canvas 2D',
    fallbackLanguage: 'TypeScript',
    summary:
      'This static Engine Workbench portfolio built with React, TypeScript, Tailwind CSS v4, build-time GitHub snapshots, and a custom Canvas 2D force graph.',
    architectureNote:
      'Replaces the earlier Next.js static export and unused Express backend with build-time GitHub sync, a split-pane Inspector, and collision-free force simulation.',
    highlights: [
      'Build-time GitHub API snapshot avoids client-side 60 req/hr rate limits',
      'Custom physics and label collision-avoidance engine for the Universe graph',
    ],
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind CSS', 'Canvas 2D'],
    pipeline: [
      { label: 'GitHub Sync', detail: 'Build snapshot' },
      { label: 'Curated Layer', detail: 'Typed merge' },
      { label: 'Workbench UI', detail: 'Scene + Inspector' },
      { label: 'GitHub Pages', detail: 'Static dist' },
    ],
  },
];

const snapshotByName = new Map<string, GitHubRepoSnapshot>(
  (rawSnapshots as GitHubRepoSnapshot[]).map((repo) => [repo.name.toLowerCase(), repo]),
);

function formatMonth(isoDate: string): string {
  if (!isoDate) return '2026-04';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '2026-04';
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function inferDiscipline(snapshot: GitHubRepoSnapshot): DisciplineId {
  const lang = (snapshot.language ?? '').toLowerCase();
  const text = `${snapshot.name} ${snapshot.description} ${snapshot.topics.join(' ')}`.toLowerCase();

  if (lang === 'rust' || text.includes('win32') || text.includes('hid') || text.includes('wasapi')) {
    return 'systems';
  }
  if (
    lang === 'c#' ||
    lang === 'c++' ||
    text.includes('unity') ||
    text.includes('krita') ||
    text.includes('3d') ||
    text.includes('game')
  ) {
    return 'graphics';
  }
  if (
    text.includes('ollama') ||
    text.includes('gemma') ||
    text.includes('agent') ||
    text.includes('mcp') ||
    text.includes('llm')
  ) {
    return 'ai';
  }
  return 'web';
}

function buildProjects(): ProjectEntry[] {
  const seen = new Set<string>();

  const curatedEntries: ProjectEntry[] = CURATED_SEEDS.map((seed) => {
    const snap = snapshotByName.get(seed.name.toLowerCase());
    seen.add(seed.name.toLowerCase());

    return {
      id: seed.name,
      name: snap?.name ?? seed.name,
      discipline: seed.discipline,
      featured: seed.featured,
      runtime: seed.runtime,
      language: snap?.language ?? seed.fallbackLanguage,
      summary: seed.summary,
      architectureNote: seed.architectureNote,
      highlights: seed.highlights,
      stack: seed.stack,
      pipeline: seed.pipeline,
      repoUrl: snap?.htmlUrl || `https://github.com/LgrappaG/${seed.name}`,
      homepageUrl: snap?.homepage ? snap.homepage : undefined,
      stars: snap?.stargazersCount ?? 0,
      forks: snap?.forksCount ?? 0,
      updatedMonth: formatMonth(snap?.pushedAt ?? snap?.updatedAt ?? ''),
      topics: snap?.topics ?? [],
    };
  });

  // Include any new public GitHub repos automatically in the archive without manual code edits.
  const extraEntries: ProjectEntry[] = (rawSnapshots as GitHubRepoSnapshot[])
    .filter((snap) => !seen.has(snap.name.toLowerCase()))
    .map((snap) => {
      const discipline = inferDiscipline(snap);
      const language = snap.language ?? 'Code';
      return {
        id: snap.name,
        name: snap.name,
        discipline,
        featured: false,
        runtime: language,
        language,
        summary: snap.description || `Public ${language} repository by LgrappaG.`,
        architectureNote:
          snap.description || 'Synchronized directly from the public GitHub repository snapshot.',
        highlights: [
          snap.topics.length > 0
            ? `Repository topics: ${snap.topics.join(', ')}`
            : `Primary language: ${language}`,
        ],
        stack: snap.topics.length > 0 ? [language, ...snap.topics.slice(0, 5)] : [language],
        pipeline: [
          { label: 'Source Repo', detail: language },
          { label: 'GitHub Snapshot', detail: 'Build-time sync' },
        ],
        repoUrl: snap.htmlUrl,
        homepageUrl: snap.homepage ? snap.homepage : undefined,
        stars: snap.stargazersCount,
        forks: snap.forksCount,
        updatedMonth: formatMonth(snap.pushedAt || snap.updatedAt),
        topics: snap.topics,
      };
    });

  return [...curatedEntries, ...extraEntries];
}

export const PROJECTS: ProjectEntry[] = buildProjects();

export function findProjectById(id: string | null | undefined): ProjectEntry | undefined {
  if (!id) return undefined;
  const normalized = id.toLowerCase();
  return PROJECTS.find((project) => project.id.toLowerCase() === normalized);
}
