import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { findProjectById } from '@/data/projects';
import { ProjectInspector } from '@/components/ProjectInspector';
import { UniverseCanvas } from '@/components/UniverseCanvas';
import type { ProjectEntry } from '@/types/portfolio';

export function UniversePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const focusParam = searchParams.get('focus');

  const [selectedId, setSelectedId] = useState<string | null>(() => {
    return findProjectById(focusParam)?.id ?? null;
  });

  useEffect(() => {
    const target = findProjectById(focusParam);
    if (target) {
      setSelectedId(target.id);
    }
  }, [focusParam]);

  const selectedProject: ProjectEntry | undefined = useMemo(
    () => findProjectById(selectedId),
    [selectedId],
  );

  const handleSelectProject = (project: ProjectEntry | null) => {
    const id = project?.id ?? null;
    setSelectedId(id);
    if (id) {
      setSearchParams({ focus: id }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col overflow-hidden">
      <div className="border-b border-[var(--border-line)] bg-[var(--surface-glass)] backdrop-blur-md px-5 sm:px-8 py-2 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="ui-press inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent)]"
        >
          <ArrowLeft size={13} />
          <span>Back to portfolio</span>
        </Link>
        <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
          Drag nodes · Scroll to zoom · Click to inspect schematic
        </span>
      </div>

      <div className="flex-1 relative flex min-h-0">
        <div className="flex-1 min-w-0 min-h-0">
          <UniverseCanvas
            mode="fullscreen"
            focusId={focusParam}
            selectedIdExternal={selectedId}
            onSelectProject={handleSelectProject}
          />
        </div>

        {selectedProject && (
          <div className="absolute inset-0 z-20 lg:static lg:inset-auto lg:w-[420px] lg:shrink-0 border-l border-[var(--border-line)] bg-[var(--surface-glass)] backdrop-blur-md overflow-y-auto p-4">
            <ProjectInspector
              project={selectedProject}
              mode="universe"
              onClose={() => handleSelectProject(null)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
