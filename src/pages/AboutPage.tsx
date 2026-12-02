import { Link } from 'react-router-dom';

const TECHNICAL_AREAS = [
  {
    title: 'Game Development',
    tools: 'Unity (C#) · Godot · Gameplay Mechanics · Game Physics · 2D & 3D',
    note: 'Five years building gameplay loops, physics interactions, and Unity Editor tooling backed by automated tests.',
    projectId: 'UnityAI',
  },
  {
    title: 'VR / XR & 3D Tooling',
    tools: 'Meta Quest · SteamVR · OpenGL · GLSL · Blender · Python / PyQt5',
    note: 'VR locomotion and interaction rigs alongside an in-Krita OpenGL 3D texture viewport with dirty-rect GPU sync.',
    projectId: 'krita-3d-model-preview',
  },
  {
    title: 'Desktop & Native Systems',
    tools: 'Rust · Win32 (windows-sys) · Tauri 2 · WASAPI · USB HID',
    note: 'Per-process voice translation in Discord-Translator and a sub-megabyte Win32 GDI tray monitor in Aula-Battery.',
    projectId: 'Discord-Translator',
  },
  {
    title: 'Local AI & Web Tools',
    tools: 'Ollama · ONNX Runtime · Whisper · Unity MCP · TypeScript · React',
    note: 'Offline multi-agent Unity pipelines and visual web editors with smart snap guides and CSS sanitization.',
    projectId: 'Workflows-Agents',
  },
];

const EXPERIENCE = [
  {
    period: '2021 — Present',
    role: 'Independent Game & Systems Developer',
    place: 'Independent',
    detail:
      'Commercial and indie Unity/C# game projects, VR/XR interaction systems, custom 3D editor plugins, and native Windows utilities.',
  },
  {
    period: '2020 — 2021',
    role: 'Game Developer',
    place: 'Game Studio',
    detail:
      'Developed Unity games focusing on physics systems, core gameplay mechanics, and player feel.',
  },
  {
    period: '2019 — 2020',
    role: 'Foundations',
    place: 'Personal Projects',
    detail:
      'Built early C# games and prototypes, focusing on input handling, 2D/3D collision, and game design basics.',
  },
];

export function AboutPage() {
  const aboutImageUrl = `${import.meta.env.BASE_URL}images/about.jpg`;

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
      <header className="max-w-2xl mb-12">
        <h1 className="font-serif-display text-5xl sm:text-6xl leading-[1.03] tracking-[-0.015em] text-[var(--text-primary)]">
          About
        </h1>
        <p className="mt-4 text-base sm:text-lg leading-relaxed text-[var(--text-secondary)]">
          LgrappaG / Nor¹ — Game Developer & Systems Engineer.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-10 items-start">
        <div className="space-y-10 min-w-0">
          {/* Bio */}
          <section
            aria-label="Profile"
            className="bg-[var(--surface-glass)] backdrop-blur-md border border-[var(--border-line)] p-6 sm:p-8 space-y-4"
          >
            <p className="text-base leading-relaxed text-[var(--text-primary)]">
              I've spent 5+ years developing games, gameplay mechanics, physics systems, and VR/XR experiences in Unity and C#, with Godot and Blender in the toolkit alongside them.
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
              Over time that engine and graphics work naturally extended into building the tools around it: native Rust utilities for Windows, OpenGL 3D texture viewports inside Krita, visual web editors in TypeScript, and local AI workflows that run without cloud lock-in.
            </p>
          </section>

          {/* 2-Column Typographic Technical Areas */}
          <section aria-labelledby="areas-heading" className="space-y-4">
            <h2
              id="areas-heading"
              className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]"
            >
              Areas of work
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TECHNICAL_AREAS.map((area) => (
                <div
                  key={area.title}
                  className="bg-[var(--surface-glass)] backdrop-blur-md border border-[var(--border-line)] p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <h3 className="text-base font-medium text-[var(--text-primary)]">
                      {area.title}
                    </h3>
                    <p className="font-mono-tech text-[11px] text-[var(--accent)] leading-relaxed">
                      {area.tools}
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {area.note}
                    </p>
                  </div>

                  <Link
                    to={`/?project=${encodeURIComponent(area.projectId)}`}
                    className="text-xs text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--accent)] transition-colors self-start"
                  >
                    See {area.projectId} →
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* Experience Timeline */}
          <section
            aria-labelledby="experience-heading"
            className="bg-[var(--surface-glass)] backdrop-blur-md border border-[var(--border-line)] divide-y divide-[var(--border-line)]"
          >
            <div className="px-6 py-3 font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]">
              <h2 id="experience-heading">Experience</h2>
            </div>
            {EXPERIENCE.map((item) => (
              <div
                key={item.period}
                className="px-6 py-4 grid grid-cols-1 sm:grid-cols-[170px_minmax(0,1fr)] gap-1.5 sm:gap-6"
              >
                <div>
                  <div className="font-mono-tech text-xs text-[var(--accent)]">
                    {item.period}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    {item.place}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    {item.role}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </section>
        </div>

        {/* Simple Natural Cat Photo */}
        <figure className="bg-[var(--surface-glass)] backdrop-blur-md border border-[var(--border-line)] p-2.5">
          <img
            src={aboutImageUrl}
            alt="Tabby cat sticking its tongue out on the About page"
            className="w-full aspect-[4/5] object-cover block"
          />
          <figcaption className="pt-2.5 px-1 text-xs text-[var(--text-muted)]">
            blep. currently ignoring compiler warnings.
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
