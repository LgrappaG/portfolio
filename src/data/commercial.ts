import type { DisciplineId } from '@/types/portfolio';

export const PROFILE = {
  fullName: 'İdrisbakihan Aslan',
  handle: 'LgrappaG',
  tag: 'Nor¹',
  role: 'Unity, Graphics & Systems Engineer',
  recentCompany: 'Aweb Yazılım A.Ş.',
  location: 'Kocaeli, Turkey',
  timezone: 'Remote · UTC+3',
  languages: 'Turkish (Native) · English (C2 Fluent)',
  email: 'idrisaslan422@gmail.com',
  githubUrl: 'https://github.com/LgrappaG',
  linkedinUrl: 'https://www.linkedin.com/in/idrisbakihan-aslan-453745349/',
} as const;

export interface CommercialCaseStudy {
  id: string;
  name: string;
  client: string;
  role: string;
  platform: string;
  period: string;
  ndaLabel: string;
  discipline: DisciplineId;
  summary: string;
  architectureNote: string;
  highlights: string[];
  stack: string[];
}

export const COMMERCIAL_WORKS: CommercialCaseStudy[] = [
  {
    id: 'artevren',
    name: 'Artevren',
    client: 'Aweb Yazılım A.Ş.',
    role: 'Game & VR Developer',
    platform: 'Meta Quest / OpenXR · Unity',
    period: '2026',
    ndaLabel: 'Commercial · Under NDA',
    discipline: 'graphics',
    summary:
      'Commercial spatial and VR metaverse platform targeting standalone Meta Quest headsets with async 3D scene streaming, headset auth, avatar rigging, and 72–120 Hz optimization.',
    architectureNote:
      'Streams JSON scene graphs, transforms, 360° media, and GLB/glTF assets via async C# REST clients (UnityWebRequest, glTFast, Draco) with persistent disk caching, paired with QR-code JWT headset login, multiplayer state replication, and runtime Avaturn / Ready Player Me IK.',
    highlights: [
      'Async C# REST streaming (UnityWebRequest, glTFast, Draco) with persistent local disk cache for runtime GLB scenes and 360° media',
      'QR-code headset auth (HTTP short polling + JWT bearer tokens), multiplayer VR session sync, and shared-space REST integrations',
      'Avaturn & Ready Player Me runtime avatar rigging bound to IK/controllers, OpenXR grabbing, NPC voiceover, and parcel teleport UI',
      'Vulkan / GLES3 profiling with GPU instancing, texture atlasing, LODs, object pooling, and dynamic light capping for 72/90/120 Hz budgets',
    ],
    stack: [
      'Unity',
      'C# async/await',
      'OpenXR',
      'Meta Quest',
      'glTFast / Draco',
      'JWT / REST',
      'Avaturn / RPM',
      'Vulkan / GLES3',
    ],
  },
  {
    id: 'choban',
    name: 'Choban',
    client: 'Aweb Yazılım A.Ş.',
    role: 'Sole Developer',
    platform: 'PC & Mobile · Unity 6 / URP',
    period: '2026',
    ndaLabel: 'Commercial · Under NDA',
    discipline: 'graphics',
    summary:
      'Commercial cross-platform herd simulation game built solo in Unity 6, combining procedural quadruped IK, Fermat-spiral flocking AI, HLSL compute-shader foliage, and globe-scale geospatial streaming.',
    architectureNote:
      'Runs an HLSL compute shader populating an AppendStructuredBuffer for GPU-culled DrawMeshInstancedIndirect foliage alongside a custom FABRIK quadruped solver with terrain-normal foot placement, FSM/NavMesh herding and predator–prey AI, and async Lon/Lat parcel streaming with runtime 3×3 NavMesh baking.',
    highlights: [
      'Custom FABRIK quadruped IK solver with bend constraints, knee clearance, diagonal trot gait, and velocity-projected raycast foot placement',
      'FSM + NavMesh flocking using Fermat’s spiral (137.5°) distribution, whistle formations, sheepdog commands (Drive / Heel / Patrol), and fire-reactive wolf packs',
      'HLSL compute shader writing heightmap-normal foliage into AppendStructuredBuffer rendered via DrawMeshInstancedIndirect with GPU obstacle culling',
      'Async commercial REST parcel streaming (glTFast, Draco, disk cache), Lon/Lat camera, 5-point terrain alignment, runtime 3×3 NavMesh baking, and multi-stance locomotion',
    ],
    stack: [
      'Unity 6',
      'C#',
      'URP',
      'HLSL Compute',
      'FABRIK IK',
      'DrawMeshInstancedIndirect',
      'NavMesh',
      'glTFast / Draco',
    ],
  },
];

export function findCommercialById(id: string | null | undefined): CommercialCaseStudy | undefined {
  if (!id) return undefined;
  const normalized = id.toLowerCase();
  return COMMERCIAL_WORKS.find((item) => item.id.toLowerCase() === normalized);
}

export interface ExperienceEntry {
  period: string;
  organization: string;
  role: string;
  meta: string;
  progression?: string;
  summary: string;
  linkedWorkIds?: string[];
}

export const EXPERIENCE_TIMELINE: ExperienceEntry[] = [
  {
    period: 'Jan 2026 — Nov 2026',
    organization: 'Aweb Yazılım A.Ş.',
    role: 'Game & VR Developer',
    meta: 'Remote · Commercial Work Under NDA',
    progression:
      'Development Intern (Jan–Mar 2026) → Freelance VR Developer (Mar–Jun 2026) → Full-Time Game / VR Developer (Jul–Nov 2026)',
    summary:
      'Promoted from intern to full-time developer within six months. Built async glTFast/Draco streaming, QR/JWT headset auth, and Meta Quest 72–120 Hz optimization for Artevren, and served as sole developer on Choban (Unity 6 quadruped FABRIK IK, HLSL compute-shader foliage, Fermat-spiral flocking AI, and geospatial parcel streaming).',
    linkedWorkIds: ['artevren', 'choban'],
  },
  {
    period: 'Jan 2026',
    organization: 'Global Game Jam 2026 — Museum Heist',
    role: 'Gameplay Programmer (Unity C#)',
    meta: '48h Team Jam · 3D First-Person Stealth',
    summary:
      'Developed core stealth gameplay under 48-hour jam pressure using Git and Unity Version Control: vision-cone guard and camera detection, FSM guard AI, decoupled static-event alarm cascade, and kinematic physics object grabbing.',
  },
  {
    period: '2022 — Present',
    organization: 'Independent Game & Systems Development',
    role: 'Game & Systems Developer',
    meta: 'Unity / C# · Rust · OpenGL · TypeScript',
    summary:
      '3–4 years building gameplay mechanics, physics and VR/XR interaction systems, custom 3D editor plugins (Krita OpenGL viewport), native Win32/Tauri desktop utilities, and local AI workflows.',
  },
];

export const EDUCATION = {
  degree: 'Associate Degree in Computer Programming',
  institution: 'Kocaeli Health and Technology University (KOSTÜ)',
  period: 'Jan 2024 — Jun 2026',
  coursework:
    'Object-Oriented Programming (C#, C++), Data Structures & Algorithms, System Analysis & Design, Databases, SDLC',
  languages: 'Turkish (Native), English (C2 — Professional Working Proficiency)',
} as const;

export interface SkillGroup {
  category: string;
  items: string;
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    category: 'Engine & XR',
    items:
      'Unity 6, C# (async/await), URP, OpenXR, Addressables, Unity Netcode, Unity Version Control (UVCS)',
  },
  {
    category: 'Graphics & Performance',
    items:
      'HLSL, Compute Shaders, AppendStructuredBuffer, DrawMeshInstancedIndirect, GPU Instancing, Shader Graph, LOD, Texture Atlasing, Object Pooling, Vulkan / GLES3 (Meta Quest)',
  },
  {
    category: 'Gameplay & AI',
    items:
      'Custom FABRIK & Two-Bone IK, Procedural Gait, Blend Trees, FSM, GOAP, NavMesh & Runtime Baking, Flocking & Steering',
  },
  {
    category: 'Systems, Tools & Backend',
    items:
      'Rust, Tauri 2, Win32 API / USB HID, WASAPI, ONNX Runtime, TypeScript (strict), React 18/19, Python (asyncio), Node.js, REST / WebSockets / JWT, PostgreSQL, Redis, Docker, Blender',
  },
];
