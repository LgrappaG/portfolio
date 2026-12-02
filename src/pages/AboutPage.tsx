import { DISCIPLINES, DISCIPLINE_ORDER } from '@/data/projects';

const TECHNICAL_SCOPE = [
  {
    discipline: 'systems' as const,
    title: 'Desktop & Native Systems',
    tools: 'Rust, Win32 (windows-sys), Tauri 2, WASAPI loopback, USB HID, Bluetooth',
    proof:
      'Built Discord-Translator for per-process local voice translation and Aula-Battery as a sub-megabyte Win32 GDI tray monitor.',
  },
  {
    discipline: 'graphics' as const,
    title: '3D Graphics, Game Engines & VR/XR',
    tools: 'Unity, C#, Python, PyQt5, OpenGL, GLSL, ufbx / gltf, Blender, Meta Quest / SteamVR',
    proof:
      'Created krita-3d-model-preview for live brush-to-OpenGL texture painting on FBX/GLB models and UnityAI for C# mechanic generation.',
  },
  {
    discipline: 'web' as const,
    title: 'Interactive Web & Visual Editors',
    tools: 'TypeScript, React 18/19, Vite, Tailwind CSS, Canvas 2D, Bootstrap 4 export',
    proof:
      'Engineered DesignBox with Figma-style snap guides, persistent rulers, and non-destructive F2U CSS sanitization.',
  },
  {
    discipline: 'ai' as const,
    title: 'Local AI & Agent Tooling',
    tools: 'Ollama, Gemma 4, ONNX Runtime, Whisper, llama.cpp, Unity MCP, Python',
    proof:
      'Combined local inference sidecars and structured skill orchestration in Workflows-Agents and Gemma4Jarvis without cloud lock-in.',
  },
];

const WORKING_PRINCIPLES = [
  {
    label: 'Local-First Execution',
    detail:
      'Audio capture, embeddings, LLM translation, and 3D mesh parsing stay on the user machine whenever hardware permits.',
  },
  {
    label: 'Direct Runtime Boundaries',
    detail:
      'Prefer direct Win32 calls, zero-copy OpenGL texture uploads, and strict typed IPC contracts over heavy abstraction wrappers.',
  },
  {
    label: 'Verified Tooling',
    detail:
      'Ship measurable checks alongside code, from 305+ automated UnityAI tests to build-time GitHub data snapshots.',
  },
];

export function AboutPage() {
  const aboutImageUrl = `${import.meta.env.BASE_URL}images/about.jpg`;

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-8 lg:py-12 max-w-6xl">
      <header className="pb-8 border-b border-[var(--border-line)]">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
          About LgrappaG
        </h1>
        <p className="mt-3 font-mono-tech text-xs text-[var(--text-muted)]">
          Handle: LgrappaG / Nor¹
        </p>
      </header>

      <div className="pt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 lg:gap-12 items-start">
        <div className="space-y-10 min-w-0">
          <section aria-labelledby="bio-heading" className="space-y-4">
            <h2
              id="bio-heading"
              className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]"
            >
              Profile
            </h2>
            <p className="text-base leading-relaxed text-[var(--text-primary)]">
              I build native desktop utilities, 3D and game engine tooling, visual web editors, and local AI pipelines. My recent repositories focus on practical software that runs close to the operating system or graphics pipeline rather than thin cloud wrappers.
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
              Depending on the problem, that means writing pure Win32 HID listeners in Rust, wiring Krita brush strokes directly into an OpenGL viewport, designing precision canvas editors in TypeScript, or running Unity C# and VR/XR workflows backed by local models.
            </p>
          </section>

          <section aria-labelledby="scope-heading">
            <h2
              id="scope-heading"
              className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)] pb-3 border-b border-[var(--border-line)]"
            >
              Technical Scope
            </h2>
            <div>
              {TECHNICAL_SCOPE.map((item) => {
                const meta = DISCIPLINES[item.discipline];
                return (
                  <div
                    key={item.title}
                    className="py-4 border-b border-[var(--border-line)] space-y-1.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 shrink-0"
                        style={{ backgroundColor: `var(${meta.inkVar})` }}
                      />
                      <h3 className="text-base font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                    </div>
                    <p className="pl-5 font-mono-tech text-xs text-[var(--text-muted)]">
                      {item.tools}
                    </p>
                    <p className="pl-5 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.proof}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="principles-heading">
            <h2
              id="principles-heading"
              className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)] pb-3 border-b border-[var(--border-line)]"
            >
              Engineering Approach
            </h2>
            <div>
              {WORKING_PRINCIPLES.map((item) => (
                <div
                  key={item.label}
                  className="py-3.5 border-b border-[var(--border-line)] grid grid-cols-1 sm:grid-cols-[190px_minmax(0,1fr)] gap-2 sm:gap-6"
                >
                  <span className="font-mono-tech text-xs font-medium text-[var(--text-primary)]">
                    {item.label}
                  </span>
                  <span className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.detail}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="disciplines-summary">
            <h2
              id="disciplines-summary"
              className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)] pb-3 border-b border-[var(--border-line)]"
            >
              Color Legend
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 border-b border-[var(--border-line)]">
              {DISCIPLINE_ORDER.map((id) => {
                const meta = DISCIPLINES[id];
                return (
                  <div
                    key={id}
                    className="py-3 pr-4 flex items-start gap-2.5 border-t border-[var(--border-line)] first:border-t-0 sm:nth-[2]:border-t-0"
                  >
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 mt-1 shrink-0"
                      style={{ backgroundColor: `var(${meta.inkVar})` }}
                    />
                    <div>
                      <div className="font-mono-tech text-xs font-medium text-[var(--text-primary)]">
                        {meta.label}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                        {meta.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Preserved Personal Cat Signature */}
        <figure className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
          <img
            src={aboutImageUrl}
            alt="Tabby cat portrait kept as a personal signature on the About page"
            className="w-full aspect-[4/5] object-cover block"
          />
          <figcaption className="px-3 py-2.5 border-t border-[var(--border-line)] flex items-center justify-between font-mono-tech text-xs text-[var(--text-muted)]">
            <span>specimen / about.jpg</span>
            <span>Nor¹</span>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
