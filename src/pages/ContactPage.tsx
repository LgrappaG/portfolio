import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';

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
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
      <header className="max-w-2xl mb-12">
        <h1 className="font-serif-display text-5xl sm:text-6xl leading-[1.03] tracking-[-0.015em] text-[var(--text-primary)]">
          Get in touch.
        </h1>
        <p className="mt-4 text-base sm:text-lg leading-relaxed text-[var(--text-secondary)]">
          Open to game development, Unity and VR/XR projects, 3D tooling, or native desktop and web software.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-12 items-center">
        <div className="bg-[var(--surface-glass)] backdrop-blur-md border border-[var(--border-line)] divide-y divide-[var(--border-line)] min-w-0">
          {/* Email Row */}
          <div className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="min-w-0">
              <div className="font-mono-tech text-xs text-[var(--text-muted)] mb-1">Email</div>
              <a
                href={`mailto:${EMAIL_ADDRESS}`}
                className="text-lg font-medium text-[var(--text-primary)] underline decoration-[var(--accent)] underline-offset-4 break-all"
              >
                {EMAIL_ADDRESS}
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--border-line)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <a
                href={`mailto:${EMAIL_ADDRESS}`}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--on-accent)] hover:opacity-90 transition-opacity"
              >
                <span>Open mail</span>
                <ArrowUpRight size={13} />
              </a>
            </div>
          </div>

          {/* GitHub Row */}
          <div className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="font-mono-tech text-xs text-[var(--text-muted)] mb-1">GitHub</div>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-lg font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-[var(--accent)] transition-colors"
              >
                github.com/LgrappaG ↗
              </a>
            </div>
            <span className="font-mono-tech text-xs text-[var(--text-muted)]">
              Async · Worldwide
            </span>
          </div>

          {/* Context Note */}
          <div className="p-6">
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              When writing by email, it helps to mention your target platform or engine version (Unity, Godot, VR/XR, Windows), whether inference or tooling needs to run offline, and any existing repository constraints.
            </p>
          </div>
        </div>

        {/* Unboxed Transparent PNG Cutout */}
        <figure className="flex flex-col items-center">
          <img
            src={contactImageUrl}
            alt="Orange cat sitting inside an open desktop PC case"
            className="w-full max-w-[300px] mx-auto h-auto object-contain drop-shadow-[0_22px_34px_rgba(0,0,0,0.65)]"
          />
          <figcaption className="mt-3 text-xs text-[var(--text-muted)] text-center">
            checking airflow
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
