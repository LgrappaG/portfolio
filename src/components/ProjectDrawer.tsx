import { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DISCIPLINES } from '@/data/projects';
import { PROFILE, type CommercialCaseStudy } from '@/data/commercial';
import { ArchitectureDiagram } from '@/components/ArchitectureDiagram';
import type { ProjectEntry } from '@/types/portfolio';

export type DrawerItem =
  | { kind: 'oss'; project: ProjectEntry }
  | { kind: 'commercial'; work: CommercialCaseStudy };

interface ProjectDrawerProps {
  item: DrawerItem | null;
  onClose: () => void;
}

export function ProjectDrawer({ item, onClose }: ProjectDrawerProps) {
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const isCommercial = item.kind === 'commercial';
  const name = isCommercial ? item.work.name : item.project.name;
  const metaLine = isCommercial
    ? `${item.work.client} · ${item.work.ndaLabel} · ${item.work.period}`
    : `${DISCIPLINES[item.project.discipline].label} · ${item.project.updatedMonth}`;
  const subLine = isCommercial
    ? `${item.work.role} · ${item.work.platform}`
    : item.project.runtime;
  const architectureNote = isCommercial
    ? item.work.architectureNote
    : item.project.architectureNote;
  const highlights = isCommercial ? item.work.highlights : item.project.highlights;
  const stack = isCommercial ? item.work.stack : item.project.stack;

  const diagramTarget = isCommercial
    ? {
        id: item.work.id,
        name: item.work.name,
        runtime: item.work.platform,
      }
    : item.project;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Architecture dossier for ${name}`}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="drawer-enter w-full max-w-[540px] h-full border-l border-[var(--border-line)] bg-[var(--surface-solid)] text-[var(--text-primary)] overflow-y-auto p-6 sm:p-7 space-y-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-line)] pb-5">
          <div className="min-w-0">
            <div className="font-mono-tech text-xs text-[var(--accent)]">{metaLine}</div>
            <h2 className="font-serif-display text-3xl sm:text-4xl leading-tight tracking-tight text-[var(--text-primary)] mt-1 break-words">
              {name}
            </h2>
            <p className="font-mono-tech text-xs text-[var(--text-muted)] mt-1">{subLine}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project dossier"
            className="ui-press p-2 border border-[var(--border-line)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="border border-[var(--border-line)] bg-[var(--bg-canvas)] p-3 sm:p-4">
          <ArchitectureDiagram project={diagramTarget} />
        </div>

        <div className="space-y-2">
          <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            Architecture
          </div>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] break-words">
            {architectureNote}
          </p>
        </div>

        {highlights.length > 0 && (
          <div className="pt-4 border-t border-[var(--border-line)] space-y-2.5">
            <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Engineering Details
            </div>
            <ul className="space-y-2">
              {highlights.map((entry, idx) => (
                <li
                  key={idx}
                  className="flex gap-2.5 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]"
                >
                  <span aria-hidden="true" className="text-[var(--accent)] shrink-0">
                    —
                  </span>
                  <span>{entry}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-4 border-t border-[var(--border-line)] font-mono-tech text-xs text-[var(--text-muted)] leading-relaxed">
          {stack.join(' · ')}
        </div>

        {isCommercial ? (
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <a
              href={`mailto:${PROFILE.email}?subject=${encodeURIComponent(`Architecture inquiry: ${item.work.name}`)}`}
              className="ui-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-90"
            >
              <span>Commercial work under NDA — Ask about architecture</span>
              <ArrowUpRight size={13} />
            </a>

            <a
              href={PROFILE.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4"
            >
              LinkedIn ↗
            </a>
          </div>
        ) : (
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <a
              href={item.project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-90"
            >
              <span>View on GitHub</span>
              <ArrowUpRight size={13} />
            </a>

            {item.project.homepageUrl && (
              <a
                href={item.project.homepageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4"
              >
                Project page ↗
              </a>
            )}

            <Link
              to={`/universe?focus=${encodeURIComponent(item.project.id)}`}
              onClick={onClose}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4"
            >
              Open in Universe →
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
