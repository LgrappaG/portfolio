import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DISCIPLINES, DISCIPLINE_ORDER, PROJECTS, findProjectById } from '@/data/projects';
import { ProjectInspector } from '@/components/ProjectInspector';
import type { DisciplineId, ProjectEntry } from '@/types/portfolio';

type FilterOption = DisciplineId | 'all';

export function WorkPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<FilterOption>('all');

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

  const selectedProject: ProjectEntry = useMemo(() => {
    return findProjectById(selectedId) ?? visibleProjects[0] ?? defaultProject;
  }, [selectedId, visibleProjects, defaultProject]);

  const handleSelectProject = (project: ProjectEntry) => {
    setSelectedId(project.id);
    setSearchParams({ project: project.id }, { replace: true });
  };

  const renderProjectRow = (project: ProjectEntry, compact: boolean) => {
    const isSelected = selectedProject.id === project.id;
    const discipline = DISCIPLINES[project.discipline];
    const inkColor = `var(${discipline.inkVar})`;

    return (
      <div key={project.id} className="border-b border-[var(--border-line)]">
        <button
          type="button"
          onClick={() => handleSelectProject(project)}
          aria-pressed={isSelected}
          className={`w-full text-left px-4 sm:px-6 transition-colors cursor-pointer ${
            compact ? 'py-3.5' : 'py-5'
          } ${
            isSelected
              ? 'bg-[var(--bg-active)]'
              : 'bg-transparent hover:bg-[var(--bg-hover)]'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5 sm:gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 shrink-0"
                style={{ backgroundColor: inkColor }}
              />
              <span
                className={`font-semibold tracking-tight text-[var(--text-primary)] truncate ${
                  compact ? 'text-sm' : 'text-base sm:text-lg'
                }`}
              >
                {project.name}
              </span>
            </div>

            <div className="flex items-center gap-4 pl-5 sm:pl-0 shrink-0 font-mono-tech text-xs text-[var(--text-muted)]">
              <span>{project.runtime}</span>
              <span>{project.updatedMonth}</span>
            </div>
          </div>

          <p
            className={`mt-2 pl-5 text-sm leading-relaxed text-[var(--text-secondary)] ${
              compact ? 'line-clamp-1' : 'line-clamp-2'
            }`}
          >
            {project.summary}
          </p>
        </button>

        {/* Mobile inline inspector right below the active row */}
        {isSelected && (
          <div className="lg:hidden border-t border-[var(--border-strong)]">
            <ProjectInspector project={project} mode="work" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_430px] min-h-screen">
      {/* Left Scene: Hero + Filter + Index */}
      <div className="min-w-0">
        <header className="px-4 sm:px-6 lg:px-8 pt-8 pb-6 border-b border-[var(--border-line)]">
          <h1 className="text-3xl sm:text-4xl xl:text-[42px] font-bold tracking-tight leading-[1.12] text-[var(--text-primary)] max-w-2xl">
            Native tools, 3D pipelines, and local AI systems.
          </h1>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
            Selected work spanning Rust Windows utilities, in-Krita and Unity 3D tooling, visual web editors, and offline LLM workflows. Select any row to inspect its architecture and stack.
          </p>

          <div
            role="tablist"
            aria-label="Filter projects by discipline"
            className="mt-6 flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 font-mono-tech text-xs border transition-colors cursor-pointer ${
                filter === 'all'
                  ? 'bg-[var(--accent-solid)] text-[var(--accent-solid-text)] border-[var(--accent-solid)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-line)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              All ({counts.all})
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
                  className={`inline-flex items-center gap-2 px-3 py-1.5 font-mono-tech text-xs border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-solid)] text-[var(--accent-solid-text)] border-[var(--accent-solid)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-line)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 shrink-0"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-solid-text)'
                        : `var(${meta.inkVar})`,
                    }}
                  />
                  <span>
                    {meta.label} ({counts[id]})
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {featuredProjects.length > 0 && (
          <section aria-labelledby="featured-heading">
            <div className="px-4 sm:px-6 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-surface)] flex items-center justify-between">
              <h2
                id="featured-heading"
                className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]"
              >
                Featured Projects
              </h2>
              <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                {featuredProjects.length} shown
              </span>
            </div>
            <div>{featuredProjects.map((project) => renderProjectRow(project, false))}</div>
          </section>
        )}

        {archiveProjects.length > 0 && (
          <section aria-labelledby="archive-heading">
            <div className="px-4 sm:px-6 py-2.5 border-b border-[var(--border-line)] bg-[var(--bg-surface)] flex items-center justify-between">
              <h2
                id="archive-heading"
                className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]"
              >
                Repository Archive
              </h2>
              <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                {archiveProjects.length} shown
              </span>
            </div>
            <div>{archiveProjects.map((project) => renderProjectRow(project, true))}</div>
          </section>
        )}
      </div>

      {/* Desktop Right Pane: Live Inspector */}
      <div className="hidden lg:block min-w-0 border-l border-[var(--border-line)] bg-[var(--bg-surface)] lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="px-5 py-3 border-b border-[var(--border-line)] flex items-center justify-between bg-[var(--bg-canvas)]">
          <span className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Inspector
          </span>
          <span className="font-mono-tech text-xs text-[var(--text-muted)]">
            {selectedProject.language}
          </span>
        </div>
        <ProjectInspector project={selectedProject} mode="work" />
      </div>
    </div>
  );
}
