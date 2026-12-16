import { Compass, Download } from 'lucide-react';
import { useState } from 'react';
import { CHAPTER_HUBS } from '../data/interactupData';

type PassRole = 'Student Leader' | 'Campus Faculty' | 'Brand Partner' | 'Venture Builder';

const PASS_ROLES: PassRole[] = [
  'Student Leader',
  'Campus Faculty',
  'Brand Partner',
  'Venture Builder',
];

const TRACK_THEMES: Record<PassRole, { code: string; accent: string; track: string }> = {
  'Student Leader': { code: 'IU-STL', accent: '#3B82F6', track: 'Connect Circles & Case Leagues' },
  'Campus Faculty': { code: 'IU-FAC', accent: '#10B981', track: 'Campus Chapter & Immersion' },
  'Brand Partner': { code: 'IU-PRT', accent: '#F59E0B', track: 'National Challenges & Hiring' },
  'Venture Builder': { code: 'IU-BLD', accent: '#F97316', track: 'Entrepreneurship & Pitch' },
};

export function DelegatePassStudio() {
  const [holderName, setHolderName] = useState('Aarav Sharma');
  const [orgName, setOrgName] = useState('Delhi University Chapter');
  const [role, setRole] = useState<PassRole>('Student Leader');
  const [hubCity, setHubCity] = useState('New Delhi & NCR');
  const [downloaded, setDownloaded] = useState(false);

  const theme = TRACK_THEMES[role];
  const displayName = holderName.trim() || 'InteractUp Delegate';
  const displayOrg = orgName.trim() || 'National Youth Network';

  // Procedural 2D Canvas PNG export (zero external images, zero 404s)
  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Obsidian architectural background
    ctx.fillStyle = '#0B101B';
    ctx.fillRect(0, 0, 1200, 680);

    // Subtle geometric grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 80; x < 1200; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 680);
      ctx.stroke();
    }
    for (let y = 80; y < 680; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1200, y);
      ctx.stroke();
    }

    // Architectural Accent Frame
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(44, 44, 1112, 592);

    // Header Wordmark & Serial
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 40px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('InteractUp', 88, 118);

    ctx.fillStyle = theme.accent;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(`${theme.code} · 2026 NATIONAL PASS`, 88, 156);

    // Holder Name & Organization
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 64px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(displayName.slice(0, 26), 88, 320);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(displayOrg.slice(0, 42), 88, 372);

    // Footer metadata blocks
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(88, 468);
    ctx.lineTo(1112, 468);
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PATHWAY ROLE', 88, 514);
    ctx.fillText('CHAPTER HUB', 460, 514);
    ctx.fillText('PRIMARY TRACK', 800, 514);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(role, 88, 552);
    ctx.fillText(hubCity, 460, 552);
    ctx.fillText(theme.track, 800, 552);

    // Decorative Geometric Seal on right
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1030, 185, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1030, 185, 44, 0, Math.PI * 2);
    ctx.stroke();

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `interactup-pass-${displayName.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = dataUrl;
    link.click();

    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2600);
  };

  return (
    <section className="border-t border-slate-200 bg-white py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#1D4ED8]">07. Interactive Credential Studio</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl text-balance">
            Generate your custom InteractUp Delegate &amp; Builder Pass.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Personalize your network card with your role and regional chapter hub, then export it as a crisp PNG badge.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          {/* Controls */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-[#F8F9FA] p-6 lg:col-span-5">
            <div>
              <label htmlFor="pass-name" className="block text-xs font-semibold text-slate-800">
                Full Name
              </label>
              <input
                id="pass-name"
                type="text"
                maxLength={28}
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="pass-org" className="block text-xs font-semibold text-slate-800">
                College, Venture, or Brand
              </label>
              <input
                id="pass-org"
                type="text"
                maxLength={42}
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-800">Pathway Role</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {PASS_ROLES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setRole(item)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                      role === item
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="pass-hub" className="block text-xs font-semibold text-slate-800">
                Chapter Hub
              </label>
              <select
                id="pass-hub"
                value={hubCity}
                onChange={(e) => setHubCity(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              >
                {CHAPTER_HUBS.map((h) => (
                  <option key={h.id} value={h.city}>
                    {h.city}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleDownloadPng}
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
            >
              <Download className="h-4 w-4" />
              {downloaded ? 'Pass Downloaded as PNG' : 'Download Delegate Pass (PNG)'}
            </button>
          </div>

          {/* Live Architectural Pass Preview */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0B101B] p-6 text-white shadow-xl sm:p-9">
              {/* Architectural Grid SVG Backdrop */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
              >
                <defs>
                  <pattern id="pass-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#94A3B8" strokeWidth="0.6" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#pass-grid)" />
              </svg>

              <div
                className="relative rounded-xl border p-6 sm:p-8"
                style={{ borderColor: theme.accent }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-2xl font-bold tracking-tight text-white">
                      InteractUp
                    </p>
                    <p
                      className="mt-1 font-mono text-xs font-semibold"
                      style={{ color: theme.accent }}
                    >
                      {theme.code} · 2026 NATIONAL DELEGATE PASS
                    </p>
                  </div>
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full border"
                    style={{ borderColor: theme.accent }}
                  >
                    <Compass className="h-5 w-5" style={{ color: theme.accent }} />
                  </div>
                </div>

                <div className="mt-10">
                  <p className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl truncate">
                    {displayName}
                  </p>
                  <p className="mt-1.5 text-base font-medium text-slate-300 truncate">
                    {displayOrg}
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-4 border-t border-slate-800 pt-5 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Pathway Role</p>
                    <p className="mt-0.5 text-sm font-semibold text-white">{role}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Chapter Hub</p>
                    <p className="mt-0.5 text-sm font-semibold text-white">{hubCity}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-400">Primary Track</p>
                    <p className="mt-0.5 text-sm font-semibold text-white">{theme.track}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
