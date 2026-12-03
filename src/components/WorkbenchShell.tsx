import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '@/lib/theme';

interface WorkbenchShellProps {
  children: ReactNode;
}

type NavSectionKey = 'work' | 'universe' | 'about' | 'contact';

const NAV_ITEMS: Array<{
  key: NavSectionKey;
  label: string;
  to: string;
  sectionId: string | null;
}> = [
  { key: 'work', label: 'Work', to: '/', sectionId: 'work' },
  { key: 'universe', label: 'Universe', to: '/universe', sectionId: null },
  { key: 'about', label: 'About', to: '/about', sectionId: 'about' },
  { key: 'contact', label: 'Contact', to: '/contact', sectionId: 'contact' },
];

export function WorkbenchShell({ children }: WorkbenchShellProps) {
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSectionKey>('work');
  const location = useLocation();
  const navigate = useNavigate();
  const backdropUrl = `${import.meta.env.BASE_URL}images/Background.jpg`;

  const isMonolithRoute = location.pathname !== '/universe';

  useEffect(() => {
    if (!isMonolithRoute) {
      setActiveSection('universe');
      return;
    }

    if (location.pathname === '/about') {
      setActiveSection('about');
    } else if (location.pathname === '/contact') {
      setActiveSection('contact');
    } else {
      setActiveSection('work');
    }

    const sectionIds: NavSectionKey[] = ['work', 'universe', 'about', 'contact'];

    const computeActiveSection = () => {
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight > 0 && scrollBottom >= docHeight - 40) {
        setActiveSection('contact');
        return;
      }

      const marker = window.scrollY + 140;
      let current: NavSectionKey = 'work';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (top <= marker) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    computeActiveSection();
    window.addEventListener('scroll', computeActiveSection, { passive: true });
    window.addEventListener('resize', computeActiveSection);
    return () => {
      window.removeEventListener('scroll', computeActiveSection);
      window.removeEventListener('resize', computeActiveSection);
    };
  }, [isMonolithRoute, location.pathname]);

  const handleSectionClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    item: (typeof NAV_ITEMS)[number],
  ) => {
    setMobileMenuOpen(false);
    if (!item.sectionId || !isMonolithRoute) return;

    e.preventDefault();
    setActiveSection(item.key);
    if (location.pathname !== item.to) {
      navigate(item.to, { replace: false });
    }
    window.requestAnimationFrame(() => {
      document.getElementById(item.sectionId!)?.scrollIntoView({ behavior: 'smooth' });
    });
  };

  return (
    <div className="relative min-h-screen flex flex-col text-[var(--text-primary)]">
      {/* Single Atmospheric Knight Poster Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[var(--bg-canvas)]"
      >
        <img
          src={backdropUrl}
          alt=""
          className="w-full h-full object-cover object-center scale-[1.03] opacity-[0.13] sepia-[0.2] blur-[1.5px] dark:opacity-100 dark:sepia-0 dark:blur-[2px] dark:brightness-[0.42] dark:contrast-[1.08]"
        />
        <div
          className="absolute inset-0 hidden dark:block"
          style={{
            background:
              'radial-gradient(circle at 62% 22%, rgba(20, 17, 16, 0.28) 0%, rgba(20, 17, 16, 0.80) 72%, rgba(20, 17, 16, 0.94) 100%)',
          }}
        />
        <div
          className="absolute inset-0 dark:hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(243, 236, 226, 0.72) 0%, rgba(243, 236, 226, 0.91) 100%)',
          }}
        />
      </div>

      <a
        href="#workbench-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-3 py-1.5 focus:bg-[var(--accent)] focus:text-[var(--on-accent)] focus:text-xs font-mono-tech"
      >
        Skip to content
      </a>

      {/* Quiet Editorial Header with Scroll-Spy */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-line)] bg-[var(--surface-glass)] backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <Link
            to="/"
            onClick={() => {
              setMobileMenuOpen(false);
              if (isMonolithRoute) {
                setActiveSection('work');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="flex items-baseline gap-2.5 shrink-0"
          >
            <span className="font-serif-display text-2xl tracking-tight text-[var(--text-primary)]">
              LgrappaG
            </span>
            <span className="font-mono-tech text-xs text-[var(--accent)]">
              Nor¹
            </span>
          </Link>

          <div className="flex items-center gap-6">
            <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-6">
              {NAV_ITEMS.map((item) => {
                const isCurrent = isMonolithRoute
                  ? activeSection === item.key
                  : item.key === 'universe';

                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={(e) => handleSectionClick(e, item)}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`ui-press text-sm ${
                      isCurrent
                        ? 'text-[var(--text-primary)] font-medium underline decoration-[var(--accent)] decoration-2 underline-offset-8'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="ui-press p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="ui-press sm:hidden p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="sm:hidden border-t border-[var(--border-line)] bg-[var(--surface-solid)] px-5 py-4 space-y-2"
          >
            {NAV_ITEMS.map((item) => {
              const isCurrent = isMonolithRoute
                ? activeSection === item.key
                : item.key === 'universe';
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={(e) => handleSectionClick(e, item)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`block py-1.5 text-sm ${
                    isCurrent
                      ? 'text-[var(--accent)] font-medium'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main id="workbench-main" className="flex-1 min-w-0">
        {children}
      </main>
    </div>
  );
}
