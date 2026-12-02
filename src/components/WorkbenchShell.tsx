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

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:flex">
      <a
        href="#workbench-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-[var(--accent-solid)] focus:text-[var(--accent-solid-text)] focus:text-xs font-mono-tech"
      >
        Skip to content
      </a>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 border-b border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="flex items-center justify-between px-4 h-14">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-baseline gap-2 font-bold tracking-tight text-base text-[var(--text-primary)]"
          >
            <span>LgrappaG</span>
            <span className="font-mono-tech text-xs font-normal text-[var(--text-muted)]">
              Nor¹
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 border border-[var(--border-line)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="p-2 border border-[var(--border-line)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] cursor-pointer"
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[var(--border-line)] bg-[var(--bg-surface)] px-4 py-3 space-y-1"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 text-sm font-medium border ${
                    isActive
                      ? 'bg-[var(--bg-active)] border-[var(--border-strong)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 bg-[var(--text-primary)]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}

            <div className="pt-2 mt-2 border-t border-[var(--border-line)] flex items-center gap-4 px-3 py-1 font-mono-tech text-xs">
              <a
                href="https://github.com/LgrappaG"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
              >
                GitHub
              </a>
              <a
                href="mailto:rondomman422@gmail.com"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
              >
                Email
              </a>
            </div>
          </nav>
        )}
      </header>

      {/* Desktop Left Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[var(--border-line)] bg-[var(--bg-surface)]">
        <div className="p-6 border-b border-[var(--border-line)]">
          <Link to="/" className="block group">
            <div className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              LgrappaG
            </div>
            <div className="font-mono-tech text-xs text-[var(--text-muted)] mt-0.5">
              Nor¹
            </div>
          </Link>
          <p className="mt-4 text-xs leading-relaxed text-[var(--text-secondary)]">
            Systems, desktop tooling, Unity and 3D plugins, and local AI software.
          </p>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 text-sm font-medium border transition-colors ${
                  isActive
                    ? 'bg-[var(--bg-active)] border-[var(--border-strong)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 bg-[var(--text-primary)]"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-[var(--border-line)] space-y-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-mono-tech border border-[var(--border-line)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          <div className="flex items-center justify-between px-1 font-mono-tech text-xs text-[var(--text-secondary)]">
            <a
              href="https://github.com/LgrappaG"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--text-primary)] underline underline-offset-4"
            >
              GitHub
            </a>
            <a
              href="mailto:rondomman422@gmail.com"
              className="hover:text-[var(--text-primary)] underline underline-offset-4"
            >
              Email
            </a>
          </div>
        </div>
      </aside>

      <main id="workbench-main" className="flex-1 min-w-0">
        {children}
      </main>
    </div>
  );
}
