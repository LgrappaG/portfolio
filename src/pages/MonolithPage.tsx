import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { DISCIPLINES, DISCIPLINE_ORDER, PROJECTS, findProjectById } from '@/data/projects';
import {
  COMMERCIAL_WORKS,
  EDUCATION,
  EXPERIENCE_TIMELINE,
  PROFILE,
  SKILL_GROUPS,
  findCommercialById,
  type CommercialCaseStudy,
} from '@/data/commercial';
import { ArchitectureDiagram } from '@/components/ArchitectureDiagram';
import { ProjectDrawer, type DrawerItem } from '@/components/ProjectDrawer';
import { UniverseCanvas } from '@/components/UniverseCanvas';
import type { DisciplineId, ProjectEntry } from '@/types/portfolio';

type FilterOption = DisciplineId | 'all';

interface MonolithPageProps {
  initialSection?: 'about' | 'contact';
}

function resolveDrawerFromParam(param: string | null): DrawerItem | null {
  if (!param) return null;
  const commercial = findCommercialById(param);
  if (commercial) return { kind: 'commercial', work: commercial };
  const oss = findProjectById(param);
  if (oss) return { kind: 'oss', project: oss };
  return null;
}

export function MonolithPage({ initialSection }: MonolithPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<FilterOption>('all');
  const queryProjectId = searchParams.get('project');
  const [drawerItem, setDrawerItem] = useState<DrawerItem | null>(() =>
    resolveDrawerFromParam(queryProjectId),
  );
  const [copied, setCopied] = useState(false);

  const aboutImageUrl = `${import.meta.env.BASE_URL}images/about.jpg`;
  const contactImageUrl = `${import.meta.env.BASE_URL}images/contact.png`;
  const projectThumbUrl = `${import.meta.env.BASE_URL}images/project.jpg`;

  useEffect(() => {
    const resolved = resolveDrawerFromParam(queryProjectId);
    if (resolved) {
      setDrawerItem(resolved);
    }
  }, [queryProjectId]);

  useEffect(() => {
    if (!initialSection) return;
    const el = document.getElementById(initialSection);
    if (el) {
      window.requestAnimationFrame(() => {
        el.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }, [initialSection]);

  const openOssProject = useCallback(
    (project: ProjectEntry) => {
      setDrawerItem({ kind: 'oss', project });
      setSearchParams({ project: project.id }, { replace: true });
    },
    [setSearchParams],
  );

  const openCommercialWork = useCallback(
    (work: CommercialCaseStudy) => {
      setDrawerItem({ kind: 'commercial', work });
      setSearchParams({ project: work.id }, { replace: true });
    },
    [setSearchParams],
  );

  const closeDrawer = useCallback(() => {
    setDrawerItem(null);
    if (searchParams.has('project')) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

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

  const flagshipProjects = useMemo(() => featuredProjects.slice(0, 2), [featuredProjects]);
  const ledgerProjects = useMemo(() => {
    const restFeatured = featuredProjects.slice(2);
    const archive = visibleProjects.filter((p) => !p.featured);
    return [...restFeatured, ...archive];
  }, [featuredProjects, visibleProjects]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-24">
      {/* Open Editorial Hero over single knight poster backdrop */}
      <section aria-label="Introduction" className="fade-up max-w-3xl pt-4 sm:pt-8 space-y-6">
        <p className="font-mono-tech text-xs text-[var(--accent)]">
          {PROFILE.handle} · {PROFILE.tag}
        </p>

        <h1 className="font-serif-display text-5xl sm:text-6xl lg:text-[68px] leading-[1.01] tracking-[-0.015em] text-[var(--text-primary)]">
          {PROFILE.role}.
        </h1>

        <p className="text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          3–4 years building Unity &amp; C# gameplay mechanics, VR/XR interactions, custom FABRIK inverse kinematics, and HLSL compute-shader pipelines—including commercial Meta Quest and simulation work at {PROFILE.recentCompany} (Jan–Nov 2026)—alongside open-source desktop, audio, and AI software in Rust, TypeScript, and Python.
        </p>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm pt-1">
          <a
            href={PROFILE.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--text-primary)] underline decoration-[var(--accent)] underline-offset-4 hover:text-[var(--accent)] transition-colors"
          >
            GitHub ↗
          </a>
          <a
            href={PROFILE.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--accent)] transition-colors"
          >
            LinkedIn ↗
          </a>
          <a
            href={`mailto:${PROFILE.email}`}
            className="font-mono-tech text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
          >
            {PROFILE.email}
          </a>
          <a
            href="#universe"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            Universe graph ↓
          </a>
        </div>

        <p className="font-mono-tech text-xs text-[var(--text-muted)]">
          {PROFILE.location} · {PROFILE.timezone} · English C2
        </p>
      </section>

      {/* Work: Commercial NDA + Open-Source */}
      <section id="work" aria-labelledby="commercial-heading" className="scroll-mt-24 space-y-16">
        {/* Commercial Work (Under NDA) */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[var(--border-line)] pb-4">
            <h2
              id="commercial-heading"
              className="font-serif-display text-3xl sm:text-4xl text-[var(--text-primary)]"
            >
              Commercial Work
            </h2>
            <span className="font-mono-tech text-xs text-[var(--text-muted)]">
              {PROFILE.recentCompany} · Jan–Nov 2026 · Under NDA
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {COMMERCIAL_WORKS.map((work) => (
              <button
                key={work.id}
                type="button"
                onClick={() => openCommercialWork(work)}
                className="ui-press group text-left border border-[var(--border-line)] hover:border-[var(--border-strong)] bg-[var(--surface-glass)] backdrop-blur-md p-5 sm:p-6 flex flex-col justify-between gap-5 cursor-pointer"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px]">
                    <span className="text-[var(--accent)]">{work.ndaLabel}</span>
                    <span className="text-[var(--text-muted)]">{work.platform}</span>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-serif-display text-3xl text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                        {work.name}
                      </h3>
                      <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                        {work.role}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {work.summary}
                    </p>
                  </div>

                  <div className="border border-[var(--border-line)] bg-[var(--bg-canvas)]/75 p-2.5">
                    <ArchitectureDiagram
                      project={{ id: work.id, name: work.name, runtime: work.platform }}
                      compact
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-line)] flex items-center justify-between gap-3">
                  <span className="font-mono-tech text-[11px] text-[var(--text-muted)] truncate">
                    {work.stack.slice(0, 4).join(' · ')}
                  </span>
                  <span className="text-xs text-[var(--accent)] shrink-0">
                    Inspect architecture →
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Open-Source & Public Code */}
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-line)] pb-4">
            <h2 className="font-serif-display text-3xl sm:text-4xl text-[var(--text-primary)]">
              Open-Source &amp; Tooling
            </h2>

            <div
              role="tablist"
              aria-label="Filter projects by discipline"
              className="flex flex-wrap items-center gap-x-5 gap-y-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'all'}
                onClick={() => setFilter('all')}
                className={`ui-press pb-1.5 text-sm cursor-pointer border-b-2 ${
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
                    className={`ui-press pb-1.5 text-sm cursor-pointer border-b-2 ${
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
          </div>

          {/* Flagship Open-Source Schematics */}
          {flagshipProjects.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {flagshipProjects.map((project) => {
                const discipline = DISCIPLINES[project.discipline];
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => openOssProject(project)}
                    className="ui-press group text-left border border-[var(--border-line)] hover:border-[var(--border-strong)] bg-[var(--surface-glass)] backdrop-blur-md p-5 sm:p-6 flex flex-col justify-between gap-5 cursor-pointer"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className="font-mono-tech text-[11px] uppercase tracking-wider"
                          style={{ color: `var(${discipline.inkVar})` }}
                        >
                          {discipline.label}
                        </span>
                        <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                          {project.runtime} · {project.updatedMonth}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-serif-display text-3xl text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {project.name}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                          {project.summary}
                        </p>
                      </div>

                      <div className="border border-[var(--border-line)] bg-[var(--bg-canvas)]/75 p-2.5">
                        <ArchitectureDiagram project={project} compact />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--border-line)] flex items-center justify-between gap-3">
                      <span className="font-mono-tech text-[11px] text-[var(--text-muted)] truncate">
                        {project.stack.slice(0, 4).join(' · ')}
                      </span>
                      <span className="text-xs text-[var(--accent)] shrink-0">
                        Inspect schematic →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Clean Editorial Ledger (no heavy card clutter) */}
          {ledgerProjects.length > 0 && (
            <div className="border-t border-[var(--border-line)] divide-y divide-[var(--border-line)]">
              {ledgerProjects.map((project) => {
                const discipline = DISCIPLINES[project.discipline];
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => openOssProject(project)}
                    className="ui-press group w-full text-left py-4 px-2 hover:bg-[var(--surface-hover)] flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 sm:gap-6 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="font-serif-display text-2xl text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {project.name}
                        </span>
                        <span
                          className="font-mono-tech text-[11px]"
                          style={{ color: `var(${discipline.inkVar})` }}
                        >
                          {discipline.label}
                        </span>
                        <span className="font-mono-tech text-xs text-[var(--text-muted)]">
                          {project.runtime} · {project.updatedMonth}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-1">
                        {project.summary}
                      </p>
                    </div>
                    <span className="font-mono-tech text-xs text-[var(--accent)] shrink-0">
                      Inspect →
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Embedded Interactive Universe Band */}
      <section id="universe" aria-labelledby="universe-heading" className="scroll-mt-24 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2
            id="universe-heading"
            className="font-serif-display text-3xl sm:text-4xl text-[var(--text-primary)]"
          >
            Repository Universe
          </h2>
          <p className="font-mono-tech text-xs text-[var(--text-muted)]">
            Drag nodes · Scroll to zoom · Click to inspect schematic
          </p>
        </div>

        <div className="h-[540px]">
          <UniverseCanvas
            mode="embedded"
            selectedIdExternal={drawerItem?.kind === 'oss' ? drawerItem.project.id : null}
            onSelectProject={(project) => {
              if (project) openOssProject(project);
            }}
          />
        </div>
      </section>

      {/* About: Real CV Content in Open Editorial Layout */}
      <section id="about" aria-labelledby="about-heading" className="scroll-mt-24 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[var(--border-line)] pb-4">
          <h2
            id="about-heading"
            className="font-serif-display text-3xl sm:text-4xl text-[var(--text-primary)]"
          >
            About
          </h2>
          <span className="font-mono-tech text-xs text-[var(--text-muted)]">
            {PROFILE.fullName} · {PROFILE.location} · {PROFILE.languages}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_270px] gap-10 lg:gap-12 items-start">
          <div className="space-y-10 min-w-0">
            {/* Concise Bio */}
            <div className="space-y-4">
              <p className="text-base sm:text-lg leading-relaxed text-[var(--text-primary)]">
                I have 3–4 years of experience building Unity, graphics, and systems software—most recently as a Game &amp; VR Developer at {PROFILE.recentCompany} (Jan–Nov 2026), where I was promoted from Development Intern to Freelance and Full-Time Developer within six months.
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
                My commercial work spanned Unity 6 (C#, URP, OpenXR), custom FABRIK inverse kinematics, HLSL GPU compute pipelines, flocking/GOAP AI, async REST/glTF runtime streaming, and 72–120 Hz Meta Quest optimization. Alongside commercial and independent game work, I build verifiable open-source tools in Rust, strict TypeScript, and Python.
              </p>
            </div>

            {/* Experience Ledger */}
            <div className="pt-6 border-t border-[var(--border-line)] space-y-6">
              <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Experience
              </h3>

              <div className="divide-y divide-[var(--border-line)]">
                {EXPERIENCE_TIMELINE.map((item) => (
                  <div
                    key={item.organization}
                    className="py-5 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-[170px_minmax(0,1fr)] gap-2 sm:gap-6"
                  >
                    <div>
                      <div className="font-mono-tech text-xs text-[var(--accent)]">
                        {item.period}
                      </div>
                      <div className="font-mono-tech text-[11px] text-[var(--text-muted)] mt-1">
                        {item.meta}
                      </div>
                    </div>

                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-base font-medium text-[var(--text-primary)]">
                          {item.organization}
                        </span>
                        <span className="text-sm text-[var(--text-secondary)]">— {item.role}</span>
                      </div>

                      {item.progression && (
                        <div className="font-mono-tech text-[11px] text-[var(--text-muted)] leading-relaxed">
                          {item.progression}
                        </div>
                      )}

                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {item.summary}
                      </p>

                      {item.linkedWorkIds && item.linkedWorkIds.length > 0 && (
                        <div className="flex flex-wrap gap-4 pt-1">
                          {item.linkedWorkIds.map((workId) => {
                            const work = findCommercialById(workId);
                            if (!work) return null;
                            return (
                              <button
                                key={work.id}
                                type="button"
                                onClick={() => openCommercialWork(work)}
                                className="ui-press font-mono-tech text-xs text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer"
                              >
                                Inspect {work.name} schematic →
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Technical Skills Matrix */}
            <div className="pt-6 border-t border-[var(--border-line)] space-y-5">
              <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Technical Skills
              </h3>

              <dl className="divide-y divide-[var(--border-line)]">
                {SKILL_GROUPS.map((group) => (
                  <div
                    key={group.category}
                    className="py-3.5 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-[170px_minmax(0,1fr)] gap-1.5 sm:gap-6"
                  >
                    <dt className="font-mono-tech text-xs text-[var(--text-primary)]">
                      {group.category}
                    </dt>
                    <dd className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                      {group.items}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Education & Languages */}
            <div className="pt-6 border-t border-[var(--border-line)] space-y-4">
              <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]">
                Education &amp; Languages
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-[170px_minmax(0,1fr)] gap-2 sm:gap-6">
                <div className="font-mono-tech text-xs text-[var(--accent)]">
                  {EDUCATION.period}
                </div>
                <div className="space-y-1.5">
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    {EDUCATION.degree} — {EDUCATION.institution}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    Coursework: {EDUCATION.coursework}
                  </p>
                  <p className="font-mono-tech text-xs text-[var(--text-muted)]">
                    Languages: {EDUCATION.languages}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <figure className="border border-[var(--border-line)] bg-[var(--surface-glass)] backdrop-blur-md p-2.5">
            <img
              src={aboutImageUrl}
              alt="Tabby cat sticking its tongue out on the About section"
              className="w-full aspect-[4/5] object-cover block"
            />
            <figcaption className="pt-2.5 px-1 font-serif-display italic text-sm text-[var(--text-secondary)]">
              blep. currently ignoring compiler warnings.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Contact & Colophon */}
      <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-24 space-y-10">
        <div className="border-b border-[var(--border-line)] pb-4">
          <h2
            id="contact-heading"
            className="font-serif-display text-3xl sm:text-4xl text-[var(--text-primary)]"
          >
            Contact
          </h2>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
            Open to Unity, graphics, and VR/XR engineering as well as native Rust or TypeScript systems work. Mention target platform, offline constraints, and engine version when writing.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-12 items-center">
          <div className="border-y border-[var(--border-line)] divide-y divide-[var(--border-line)] min-w-0">
            <div className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0">
                <div className="font-mono-tech text-xs text-[var(--text-muted)] mb-1">Email</div>
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="text-lg font-medium text-[var(--text-primary)] underline decoration-[var(--accent)] underline-offset-4 break-all"
                >
                  {PROFILE.email}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="ui-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--border-line)] hover:border-[var(--border-strong)] bg-[var(--surface-solid)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <a
                  href={`mailto:${PROFILE.email}`}
                  className="ui-press inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-90"
                >
                  <span>Open mail</span>
                  <ArrowUpRight size={13} />
                </a>
              </div>
            </div>

            <div className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="font-mono-tech text-xs text-[var(--text-muted)] mb-1">LinkedIn</div>
                <a
                  href={PROFILE.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-base font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-[var(--accent)] transition-colors break-all"
                >
                  linkedin.com/in/idrisbakihan-aslan-453745349 ↗
                </a>
              </div>
              <span className="font-mono-tech text-xs text-[var(--text-muted)] shrink-0">
                {PROFILE.timezone}
              </span>
            </div>

            <div className="py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="font-mono-tech text-xs text-[var(--text-muted)] mb-1">GitHub</div>
                <a
                  href={PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-base font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-[var(--accent)] transition-colors"
                >
                  github.com/LgrappaG ↗
                </a>
              </div>
              <span className="font-mono-tech text-xs text-[var(--text-muted)] shrink-0">
                {PROFILE.languages}
              </span>
            </div>
          </div>

          <figure className="flex flex-col items-center">
            <img
              src={contactImageUrl}
              alt="Orange cat sitting inside an open desktop PC case"
              className="w-full max-w-[290px] mx-auto h-auto object-contain drop-shadow-[0_22px_34px_rgba(0,0,0,0.65)]"
            />
            <figcaption className="mt-3 font-serif-display italic text-sm text-[var(--text-muted)] text-center">
              checking airflow
            </figcaption>
          </figure>
        </div>

        {/* Colophon Footer */}
        <footer className="pt-8 border-t border-[var(--border-line)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={projectThumbUrl}
              alt="Small smiling cat photo from LgrappaG archive"
              className="w-11 h-11 rounded-sm object-cover border border-[var(--border-line)] shrink-0"
            />
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              {PROFILE.fullName} ({PROFILE.handle}) · public repositories synced at build time.
            </p>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <Link
              to="/universe"
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
            >
              Universe →
            </Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="ui-press text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] cursor-pointer"
            >
              Back to top ↑
            </button>
          </div>
        </footer>
      </section>

      <ProjectDrawer item={drawerItem} onClose={closeDrawer} />
    </div>
  );
}
