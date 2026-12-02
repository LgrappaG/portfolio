import { useState, type ReactNode } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '@/lib/theme';

interface WorkbenchShellProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { label: 'Work', to: '/', end: true },
  { label: 'Universe', to: '/universe', end: false },
  { label: 'About', to: '/about', end: false },
  { label: 'Contact', to: '/contact', end: false },
];

export function WorkbenchShell({ children }: WorkbenchShellProps) {
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const backdropUrl = `${import.meta.env.BASE_URL}images/Background.jpg`;

  return (
    <div className="relative min-h-screen flex flex-col text-[var(--text-primary)]">
      {/* Fixed Poster Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-[var(--bg-canvas)]"
      >
        <img
          src={backdropUrl}
          alt=""
          className="w-full h-full object-cover object-center scale-[1.03] opacity-[0.12] sepia-[0.2] blur-[2px] dark:opacity-100 dark:sepia-0 dark:blur-[3px] dark:brightness-[0.38] dark:contrast-[1.08]"
        />
        <div
          className="absolute inset-0 hidden dark:block"
          style={{
            background:
              'radial-gradient(circle at 50% 25%, rgba(20, 17, 16, 0.35) 0%, rgba(20, 17, 16, 0.82) 78%, rgba(20, 17, 16, 0.94) 100%)',
          }}
        />
        <div
          className="absolute inset-0 dark:hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(243, 236, 226, 0.72) 0%, rgba(243, 236, 226, 0.9) 100%)',
          }}
        />
      </div>

      <a
        href="#workbench-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-3 py-1.5 focus:bg-[var(--accent)] focus:text-[var(--on-accent)] focus:text-xs font-mono-tech"
      >
        Skip to content
      </a>

      {/* Quiet Editorial Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-line)] bg-[var(--surface-glass)] backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-baseline gap-2.5 shrink-0"
          >
            <span className="font-serif-display text-2xl tracking-tight text-[var(--text-primary)]">
              LgrappaG
            </span>
            <span className="font-mono-tech text-xs text-[var(--accent)]">Nor¹</span>
          </Link>

          <div className="flex items-center gap-6">
            <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-6">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `text-sm transition-colors ${
                      isActive
                        ? 'text-[var(--text-primary)] font-medium underline decoration-[var(--accent)] decoration-2 underline-offset-8'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="sm:hidden p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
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
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block py-1.5 text-sm ${
                    isActive
                      ? 'text-[var(--accent)] font-medium'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main id="workbench-main" className="flex-1 min-w-0">
        {children}
      </main>
    </div>
  );
}
