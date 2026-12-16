import { ArrowRight } from 'lucide-react';
import { AUDIENCE_PROFILES, type AudienceId } from '../data/interactupData';

interface AudienceJourneySectionProps {
  activeAudience: AudienceId;
  onSelectAudience: (id: AudienceId) => void;
  onAction: (mode: 'student' | 'college' | 'partner' | 'entrepreneur', context?: string) => void;
}

export function AudienceJourneySection({
  activeAudience,
  onSelectAudience,
  onAction,
}: AudienceJourneySectionProps) {
  const current = AUDIENCE_PROFILES.find((p) => p.id === activeAudience) ?? AUDIENCE_PROFILES[0];

  return (
    <section id="audiences" className="border-t border-slate-200 bg-white py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#1D4ED8]">01. Tailored Ecosystem Pathways</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl text-balance">
              Built for every stakeholder shaping India&apos;s next generation.
            </h2>
          </div>

          {/* Interactive Segmented Control for 4 Core Audiences */}
          <div
            role="tablist"
            aria-label="Select your role in the InteractUp network"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1.5"
          >
            {AUDIENCE_PROFILES.map((profile) => {
              const isActive = profile.id === activeAudience;
              return (
                <button
                  key={profile.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => onSelectAudience(profile.id)}
                  className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    isActive
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {profile.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Audience Content Grid */}
        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Core Narrative & Outcomes */}
          <div className="lg:col-span-6">
            <p className="text-xs font-medium text-slate-500">{current.label}</p>
            <h3 className="mt-2 font-display text-2xl font-bold leading-snug text-[#0F172A] sm:text-3xl text-balance">
              {current.headline}
            </h3>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-slate-600">
              {current.summary}
            </p>

            {/* Quantified Proof Strip (adjacent to claim) */}
            <div className="mt-8 grid grid-cols-1 gap-6 border-y border-slate-200 py-6 sm:grid-cols-3">
              {current.outcomes.map((item) => (
                <div key={item.label}>
                  <p className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
                    {item.metric}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{item.label}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{item.context}</p>
                </div>
              ))}
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => onAction(current.actionType, current.label)}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              >
                {current.ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Editorial Numbered Pathway Sequence */}
          <div className="lg:col-span-6">
            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-[#F8F9FA]">
              {current.pathways.map((step, idx) => (
                <div key={step.title} className="p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span className="text-xs font-medium text-slate-500">{step.timeline}</span>
                  </div>
                  <h4 className="mt-2 font-display text-lg font-bold text-[#0F172A]">
                    {step.title}
                  </h4>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
