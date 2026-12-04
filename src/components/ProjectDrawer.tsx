import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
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

const EASE_OUT_EXPO: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function ProjectDrawer({ item, onClose }: ProjectDrawerProps) {
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  const isCommercial = item?.kind === 'commercial';
  const name = item
    ? isCommercial
      ? item.work.name
      : item.project.name
    : '';
  const metaLine = item
    ? isCommercial
      ? `${item.work.client} · ${item.work.ndaLabel} · ${item.work.period}`
      : `${DISCIPLINES[item.project.discipline].label} · ${item.project.updatedMonth}`
    : '';
  const subLine = item
    ? isCommercial
      ? `${item.work.role} · ${item.work.platform}`
      : item.project.runtime
    : '';
  const architectureNote = item
    ? isCommercial
      ? item.work.architectureNote
      : item.project.architectureNote
    : '';
  const highlights = item
    ? isCommercial
      ? item.work.highlights
      : item.project.highlights
    : [];
  const stack = item ? (isCommercial ? item.work.stack : item.project.stack) : [];

  const diagramTarget = item
    ? isCommercial
      ? {
          id: item.work.id,
          name: item.work.name,
          runtime: item.work.platform,
        }
      : item.project
    : null;

  return (
    <AnimatePresence>
      {item && diagramTarget && (
        <motion.div
          key="project-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Architecture dossier for ${name}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[3px]"
          onClick={onClose}
        >
          <motion.aside
            key={isCommercial ? item.work.id : item.project.id}
            initial={{ x: 32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 24, opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            onClick={(e) => e.stopPropagation()}
            className="glass-surface w-full max-w-[560px] h-full border-y-0 border-r-0 text-[var(--text-primary)] overflow-y-auto p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-line)] pb-5">
              <div className="min-w-0">
                <div className="font-mono-tech text-xs text-[var(--accent)]">{metaLine}</div>
                <h2 className="font-display font-semibold text-2xl sm:text-3xl leading-tight text-[var(--text-primary)] mt-1 break-words">
                  {name}
                </h2>
                <p className="font-mono-tech text-xs text-[var(--text-muted)] mt-1">{subLine}</p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close project dossier"
                className="ui-press p-2 rounded border border-[var(--border-line)] bg-[var(--surface-solid)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-md border border-[var(--border-line)] bg-[var(--surface-elevated)] p-3 sm:p-4 schematic-flow-active">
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

            <div className="pt-4 border-t border-[var(--border-line)] flex flex-wrap gap-2">
              {stack.map((tech) => (
                <span
                  key={tech}
                  className="px-2.5 py-1 rounded border border-[var(--border-line)] bg-[var(--surface-elevated)] font-mono-tech text-[11px] text-[var(--text-secondary)]"
                >
                  {tech}
                </span>
              ))}
            </div>

            {isCommercial ? (
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href={`mailto:${PROFILE.email}?subject=${encodeURIComponent(`Architecture inquiry: ${item.work.name}`)}`}
                  className="ui-press inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-medium bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-90"
                >
                  <span>Commercial work under NDA — Ask about architecture</span>
                  <ArrowUpRight size={13} />
                </a>

                <a
                  href={PROFILE.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight size={12} />
                </a>
              </div>
            ) : (
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href={item.project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ui-press inline-flex items-center gap-1.5 px-4 py-2 rounded text-xs font-medium bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-90"
                >
                  <span>View on GitHub</span>
                  <ArrowUpRight size={13} />
                </a>

                {item.project.homepageUrl && (
                  <a
                    href={item.project.homepageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4"
                  >
                    <span>Project page</span>
                    <ArrowUpRight size={12} />
                  </a>
                )}

                <Link
                  to={`/universe?focus=${encodeURIComponent(item.project.id)}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4"
                >
                  <span>Open in Universe</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
