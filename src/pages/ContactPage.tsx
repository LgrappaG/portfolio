import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const EMAIL_ADDRESS = 'rondomman422@gmail.com';
const GITHUB_URL = 'https://github.com/LgrappaG';

export function ContactPage() {
  const [copied, setCopied] = useState(false);
  const contactImageUrl = `${import.meta.env.BASE_URL}images/contact.png`;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL_ADDRESS);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-8 lg:py-12 max-w-6xl">
      <header className="pb-8 border-b border-[var(--border-line)]">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
          Contact
        </h1>
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          Direct channels for desktop systems, Unity and 3D tooling, VR/XR projects, or custom interactive web software.
        </p>
      </header>

      <div className="pt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-8 lg:gap-12 items-start">
        <div className="space-y-8 min-w-0">
          <section aria-labelledby="channels-heading">
            <h2
              id="channels-heading"
              className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)] pb-3 border-b border-[var(--border-line)]"
            >
              Direct Channels
            </h2>

            <div className="border-b border-[var(--border-line)] py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="font-mono-tech text-xs uppercase text-[var(--text-muted)]">
                  Email
                </div>
                <a
                  href={`mailto:${EMAIL_ADDRESS}`}
                  className="mt-1 inline-block text-base sm:text-lg font-semibold text-[var(--text-primary)] underline underline-offset-4"
                >
                  {EMAIL_ADDRESS}
                </a>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-mono-tech border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy Email'}</span>
                </button>

                <a
                  href={`mailto:${EMAIL_ADDRESS}`}
                  className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-mono-tech bg-[var(--accent-solid)] text-[var(--accent-solid-text)] hover:opacity-90 transition-opacity"
                >
                  Open Mail Client
                </a>
              </div>
            </div>

            <div className="border-b border-[var(--border-line)] py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="font-mono-tech text-xs uppercase text-[var(--text-muted)]">
                  GitHub
                </div>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-base sm:text-lg font-semibold text-[var(--text-primary)] underline underline-offset-4"
                >
                  github.com/LgrappaG
                </a>
              </div>

              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-mono-tech border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors"
              >
                Open Profile
              </a>
            </div>

            <div className="border-b border-[var(--border-line)] py-5 grid grid-cols-1 sm:grid-cols-[180px_minmax(0,1fr)] gap-2">
              <span className="font-mono-tech text-xs uppercase text-[var(--text-muted)]">
                Availability
              </span>
              <span className="text-sm text-[var(--text-secondary)]">
                Remote collaboration worldwide, async-friendly across time zones.
              </span>
            </div>
          </section>

          <section aria-labelledby="notes-heading" className="space-y-3">
            <h2
              id="notes-heading"
              className="font-mono-tech text-xs uppercase tracking-wider text-[var(--text-muted)]"
            >
              Project Context
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              When writing by email, useful details include target operating system or engine version, whether inference or tooling must run offline, and any existing repository or prototype constraints.
            </p>
          </section>
        </div>

        {/* Preserved Personal Cat Signature */}
        <figure className="border border-[var(--border-line)] bg-[var(--bg-surface)]">
          <img
            src={contactImageUrl}
            alt="Orange cat sitting inside an open desktop PC case kept as a personal signature on the Contact page"
            className="w-full aspect-[4/3] object-cover block"
          />
          <figcaption className="px-3 py-2.5 border-t border-[var(--border-line)] flex items-center justify-between font-mono-tech text-xs text-[var(--text-muted)]">
            <span>hardware_check / contact.png</span>
            <span>LgrappaG</span>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
