import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DISCIPLINES } from '@/data/projects';
import { ArchitectureDiagram } from '@/components/ArchitectureDiagram';
import type { ProjectEntry } from '@/types/portfolio';

interface ProjectInspectorProps {
  project: ProjectEntry;
  mode?: 'work' | 'universe';
  onClose?: () => void;
}

export function ProjectInspector({ project, mode = 'work', onClose }: ProjectInspectorProps) {
  const discipline = DISCIPLINES[project.discipline];

  return (
    <aside
      aria-label={`Details for ${project.name}`}
      className="glass-surface rounded-lg p-6 space-y-5 text-[var(--text-primary)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="font-mono-tech text-xs text-[var(--accent)]">
            {discipline.label} · {project.updatedMonth}
          </div>
          <h2 className="font-display font-semibold text-2xl sm:text-3xl leading-tight text-[var(--text-primary)] mt-1 break-words">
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
            aria-label="Close details"
            className="ui-press p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="rounded-md border border-[var(--border-line)] bg-[var(--surface-elevated)] p-2.5">
        <ArchitectureDiagram project={project} compact />
      </div>

      <p className="text-sm leading-relaxed text-[var(--text-secondary)] break-words">
        {project.architectureNote}
      </p>

      {project.highlights.length > 0 && (
        <ul className="pt-4 border-t border-[var(--border-line)] space-y-2.5">
          {project.highlights.map((item, idx) => (
            <li key={idx} className="flex gap-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <span aria-hidden="true" className="text-[var(--accent)] shrink-0">
                —
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="pt-4 border-t border-[var(--border-line)] font-mono-tech text-xs text-[var(--text-muted)] leading-relaxed">
        {project.stack.join(' · ')}
      </div>

      <div className="pt-2 flex flex-wrap items-center gap-4">
        <a
          href={project.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="ui-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-90"
        >
          <span>View on GitHub</span>
          <ArrowUpRight size={13} />
        </a>

        {mode === 'work' ? (
          <Link
            to={`/universe?focus=${encodeURIComponent(project.id)}`}
            className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors"
          >
            <span>Open in Universe</span>
            <ArrowRight size={12} />
          </Link>
        ) : (
          <Link
            to={`/?project=${encodeURIComponent(project.id)}`}
            className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors"
          >
            <span>View in Work</span>
            <ArrowRight size={12} />
          </Link>
        )}
      </div>
    </aside>
  );
}
