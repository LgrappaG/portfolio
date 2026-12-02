import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { DISCIPLINES } from '@/data/projects';
import type { ProjectEntry } from '@/types/portfolio';
import { PipelineDiagram } from './PipelineDiagram';

interface ProjectInspectorProps {
  project: ProjectEntry;
  mode?: 'work' | 'universe';
  onClose?: () => void;
}

export function ProjectInspector({ project, mode = 'work', onClose }: ProjectInspectorProps) {
  const discipline = DISCIPLINES[project.discipline];
  const inkColor = `var(${discipline.inkVar})`;

  return (
    <aside
      aria-label={`Inspector for ${project.name}`}
      className="flex flex-col min-w-0 bg-[var(--bg-surface)] text-[var(--text-primary)]"
    >
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-line)]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span
              aria-hidden="true"
              className="inline-block w-2.5 h-2.5 shrink-0"
              style={{ backgroundColor: inkColor }}
            />
            <span className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              {discipline.label}
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] break-words">
            {project.name}
          </h2>
          <p className="font-mono-tech text-xs text-[var(--text-muted)] mt-1">
            {project.runtime}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-1.5 border border-[var(--border-line)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 border-b border-[var(--border-line)] font-mono-tech text-xs">
        <div className="px-4 py-2.5 border-r border-[var(--border-line)]">
          <span className="block text-[10px] uppercase text-[var(--text-muted)]">Updated</span>
          <span className="text-[var(--text-primary)]">{project.updatedMonth}</span>
        </div>
        <div className="px-4 py-2.5 border-r border-[var(--border-line)]">
          <span className="block text-[10px] uppercase text-[var(--text-muted)]">Stars</span>
          <span className="text-[var(--text-primary)]">{project.stars}</span>
        </div>
        <div className="px-4 py-2.5">
          <span className="block text-[10px] uppercase text-[var(--text-muted)]">Forks</span>
          <span className="text-[var(--text-primary)]">{project.forks}</span>
        </div>
      </div>

      <div className="p-5 space-y-5 min-w-0">
        <p className="text-sm leading-relaxed text-[var(--text-secondary)] break-words">
          {project.architectureNote}
        </p>

        <PipelineDiagram
          projectName={project.name}
          discipline={project.discipline}
          stages={project.pipeline}
        />

        <div>
          <h3 className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-2">
            Technical Notes
          </h3>
          <ul className="border-t border-[var(--border-line)]">
            {project.highlights.map((item, idx) => (
              <li
                key={idx}
                className="py-2 border-b border-[var(--border-line)] text-xs leading-relaxed text-[var(--text-secondary)]"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)] mb-2">
            Stack
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {project.stack.map((tech) => (
              <span
                key={tech}
                className="font-mono-tech text-[11px] px-2 py-1 border border-[var(--border-line)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-1 flex flex-wrap gap-2">
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide bg-[var(--accent-solid)] text-[var(--accent-solid-text)] hover:opacity-90 transition-opacity"
          >
            Open Repository
          </a>

          {mode === 'work' ? (
            <Link
              to={`/universe?focus=${encodeURIComponent(project.id)}`}
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            >
              Inspect in Universe
            </Link>
          ) : (
            <Link
              to={`/?project=${encodeURIComponent(project.id)}`}
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            >
              Open in Work Index
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
