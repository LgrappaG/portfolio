import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DISCIPLINES, DISCIPLINE_ORDER, PROJECTS, findProjectById } from '@/data/projects';
import { ProjectInspector } from '@/components/ProjectInspector';
import type { DisciplineId, ProjectEntry } from '@/types/portfolio';

type FilterOption = DisciplineId | 'all';

export function WorkPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<FilterOption>('all');
  const projectThumbUrl = `${import.meta.env.BASE_URL}images/project.jpg`;

  const queryProjectId = searchParams.get('project');
  const defaultProject = PROJECTS[0]!;

  const [selectedId, setSelectedId] = useState<string>(() => {
    return findProjectById(queryProjectId)?.id ?? defaultProject.id;
  });

  useEffect(() => {
    const matched = findProjectById(queryProjectId);
    if (matched) {
      setSelectedId(matched.id);
    }
  }, [queryProjectId]);

  const counts = useMemo(() => {
    const map: Record<FilterOption, number> = {
      all: PROJECTS.length,
      systems: 0,
      graphics: 0,
      ai: 0,
      web: 0,
    };
    for (const p of PROJECTS) {
      map[p.discipline] += 1;
    }
    return map;
  }, []);

  const visibleProjects = useMemo(() => {
    if (filter === 'all') return PROJECTS;
    return PROJECTS.filter((p) => p.discipline === filter);
  }, [filter]);

  const featuredProjects = useMemo(
    () => visibleProjects.filter((p) => p.featured),
    [visibleProjects],
  );

  const archiveProjects = useMemo(
    () => visibleProjects.filter((p) => !p.featured),
    [visibleProjects],
  );

  useEffect(() => {
    if (visibleProjects.length === 0) return;
    const stillVisible = visibleProjects.some((p) => p.id === selectedId);
    if (!stillVisible) {
      setSelectedId(visibleProjects[0]!.id);
    }
  }, [visibleProjects, selectedId]);

  const selectedProject: ProjectEntry = useMemo(() => {
    const candidate = findProjectById(selectedId);
    if (candidate && visibleProjects.some((p) => p.id === candidate.id)) {
      return candidate;
    }
    return visibleProjects[0] ?? defaultProject;
  }, [selectedId, visibleProjects, defaultProject]);

  const handleSelectProject = (project: ProjectEntry) => {
    setSelectedId(project.id);
    setSearchParams({ project: project.id }, { replace: true });
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-14">
      {/* Quiet Human Hero */}
      <section aria-label="Introduction" className="max-w-2xl">
        <h1 className="font-serif-display text-5xl sm:text-6xl lg:text-[68px] leading-[1.03] tracking-[-0.015em] text-[var(--text-primary)]">
          Game Developer & Systems Engineer.
        </h1>

        <p className="mt-5 text-base sm:text-lg leading-relaxed text-[var(--text-secondary)]">
          Building games, VR/XR interactions, and gameplay systems in Unity and C# since 2019—alongside native Rust utilities for Windows, OpenGL plugins for Krita, and local AI tools.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <a
            href="https://github.com/LgrappaG"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--text-primary)] underline decoration-[var(--accent)] underline-offset-4 hover:text-[var(--accent)] transition-colors"
          >
            GitHub ↗
          </a>
          <Link
            to="/universe"
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--border-line)] underline-offset-4 transition-colors"
          >
            Universe graph →
          </Link>
          <a
            href="mailto:rondomman422@gmail.com"
            className="font-mono-tech text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            rondomman422@gmail.com
          </a>
        </div>
      </section>

      {/* Filter Row */}
      <div className="space-y-8">
        <div
          role="tablist"
          aria-label="Filter projects by discipline"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[var(--border-line)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`pb-3 text-sm transition-colors cursor-pointer border-b-2 -mb-px ${
              filter === 'all'
                ? 'border-[var(--accent)] text-[var(--text-primary)] font-medium'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            All <span className="font-mono-tech text-xs opacity-70">({counts.all})</span>
          </button>

          {DISCIPLINE_ORDER.map((id) => {
            const meta = DISCIPLINES[id];
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(id)}
                className={`pb-3 text-sm transition-colors cursor-pointer border-b-2 -mb-px ${
                  active
                    ? 'border-[var(--accent)] text-[var(--text-primary)] font-medium'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {meta.label}{' '}
                <span className="font-mono-tech text-xs opacity-70">({counts[id]})</span>
              </button>
            );
          })}
        </div>

        {/* Selected Work + Sticky Detail Sheet */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-8 items-start">
          <div className="space-y-10 min-w-0">
            {featuredProjects.length > 0 && (
              <section aria-labelledby="featured-heading">
                <h2
                  id="featured-heading"
                  className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)] mb-3"
                >
                  Selected Work
                </h2>

                <div className="bg-[var(--surface-glass)] backdrop-blur-md border border-[var(--border-line)] divide-y divide-[var(--border-line)]">
                  {featuredProjects.map((project) => {
                    const isSelected = selectedProject.id === project.id;
                    return (
                      <div key={project.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectProject(project)}
                          aria-pressed={isSelected}
                          className={`w-full text-left px-5 py-4 transition-colors cursor-pointer border-l-2 ${
                            isSelected
                              ? 'border-l-[var(--accent)] bg-[var(--surface-active)]'
                              : 'border-l-transparent hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-base font-medium text-[var(--text-primary)]">
                              {project.name}
                            </span>
                            <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                              {project.runtime} · {project.updatedMonth}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                            {project.summary}
                          </p>
                        </button>

                        {isSelected && (
                          <div className="lg:hidden border-t border-[var(--border-line)]">
                            <ProjectInspector project={project} mode="work" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {archiveProjects.length > 0 && (
              <section aria-labelledby="archive-heading">
                <h2
                  id="archive-heading"
                  className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)] mb-3"
                >
                  Archive & Experiments
                </h2>

                <div className="bg-[var(--surface-glass)] backdrop-blur-md border border-[var(--border-line)] divide-y divide-[var(--border-line)]">
                  {archiveProjects.map((project) => {
                    const isSelected = selectedProject.id === project.id;
                    return (
                      <div key={project.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectProject(project)}
                          aria-pressed={isSelected}
                          className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer border-l-2 ${
                            isSelected
                              ? 'border-l-[var(--accent)] bg-[var(--surface-active)]'
                              : 'border-l-transparent hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-sm font-medium text-[var(--text-primary)]">
                              {project.name}
                            </span>
                            <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                              {project.language} · {project.updatedMonth}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-1">
                            {project.summary}
                          </p>
                        </button>

                        {isSelected && (
                          <div className="lg:hidden border-t border-[var(--border-line)]">
                            <ProjectInspector project={project} mode="work" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Sticky Detail Sheet (Desktop) */}
          <div className="hidden lg:block lg:sticky lg:top-24 min-w-0">
            <ProjectInspector project={selectedProject} mode="work" />
          </div>
        </div>
      </div>

      {/* Quiet Personal Footer with Restored project.jpg */}
      <footer className="pt-8 border-t border-[var(--border-line)] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={projectThumbUrl}
            alt="Small smiling cat photo from LgrappaG archive"
            className="w-11 h-11 rounded-sm object-cover border border-[var(--border-line)] shrink-0"
          />
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            LgrappaG / Nor¹ · public repositories synced at build time.
          </p>
        </div>

        <Link
          to="/contact"
          className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors shrink-0"
        >
          Contact →
        </Link>
      </footer>
    </div>
  );
}
