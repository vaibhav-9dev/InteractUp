import { ArrowRight, Check, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { SUMMIT_PILLARS } from '../data/interactupData';

interface PartnershipBuilderProps {
  onSubmitBlueprint: (mode: 'college' | 'partner' | 'entrepreneur', summary: string) => void;
}

type BuilderMode = 'college' | 'brand';

interface AiBriefResult {
  headline: string;
  executiveSummary: string;
  milestones: string[];
  recommendedMetric: string;
}

export function PartnershipBuilder({ onSubmitBlueprint }: PartnershipBuilderProps) {
  const [builderMode, setBuilderMode] = useState<BuilderMode>('college');
  const [orgNameInput, setOrgNameInput] = useState('');

  // College Chapter Configurator State
  const [campusSize, setCampusSize] = useState<'under-1500' | '1500-5000' | '5000-plus'>('1500-5000');
  const [campusCadence, setCampusCadence] = useState<'chapter-only' | 'chapter-plus-immersion'>(
    'chapter-plus-immersion'
  );
  const [campusTracks, setCampusTracks] = useState<string[]>([
    'Connect Circles',
    'Case Leagues',
  ]);

  // Brand & Partner Configurator State
  const [brandObjective, setBrandObjective] = useState<'hiring' | 'innovation' | 'summit'>('innovation');
  const [brandReach, setBrandReach] = useState<'zonal' | 'national'>('national');

  // AI Custom Brief State
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState('');
  const [aiBrief, setAiBrief] = useState<AiBriefResult | null>(null);

  const toggleTrack = (track: string) => {
    setCampusTracks((prev) =>
      prev.includes(track) ? (prev.length > 1 ? prev.filter((t) => t !== track) : prev) : [...prev, track]
    );
  };

  const estimatedStudents =
    campusSize === 'under-1500' ? 140 : campusSize === '1500-5000' ? 320 : 580;
  const eventsPerYear =
    (campusCadence === 'chapter-plus-immersion' ? 14 : 8) + campusTracks.length * 2;

  const brandTeamsEstimate = brandReach === 'national' ? 240 : 85;
  const brandCampusesEstimate = brandReach === 'national' ? 45 : 15;

  const brandDeliverables =
    brandObjective === 'hiring'
      ? [
          'Pre-vetted top-5% finalist shortlist assessed on live case execution',
          'Dedicated jury & mentorship hours for your engineering or strategy leaders',
          'Co-branded campus recruitment briefings across selected hubs',
        ]
      : brandObjective === 'innovation'
      ? [
          'Custom multi-round product, AI, or market-entry problem statement track',
          'Full prototype & strategy deck repository from participating student teams',
          'Finalist demo day with live product testing and deployment rights option',
        ]
      : [
          'Flagship experiential pavilion & keynote ownership at New Delhi / Zonal Summits',
          'Direct engagement with 1,200+ in-person student delegates and chapter presidents',
          'Audited CSR & youth impact outcome report from a registered national NGO',
        ];

  const currentConfigSummary =
    builderMode === 'college'
      ? `Campus Size: ${campusSize}, Cadence: ${campusCadence}, Tracks: ${campusTracks.join(', ')}, Projected Active Students: ${estimatedStudents}+`
      : `Brand Objective: ${brandObjective}, Scope: ${brandReach} (${brandCampusesEstimate} campuses, ${brandTeamsEstimate}+ teams)`;

  const generateAiBrief = async () => {
    setBriefLoading(true);
    setBriefError('');
    setAiBrief(null);

    try {
      const res = await fetch('/api/blueprint/brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: builderMode,
          orgName: orgNameInput.trim(),
          configSummary: currentConfigSummary,
        }),
      });
      const raw = await res.text();
      let payload: Partial<AiBriefResult> & { error?: string } = {};
      try {
        payload = JSON.parse(raw) as Partial<AiBriefResult> & { error?: string };
      } catch {
        // Non-JSON response (for example HTTP 404 or 504)
      }
      if (!res.ok) {
        throw new Error(
          payload.error ||
            `Could not reach AI Proposal Advisor (HTTP ${res.status}).`
        );
      }
      setAiBrief(payload as AiBriefResult);
    } catch (err) {
      setBriefError(
        err instanceof Error ? err.message : 'Unable to reach AI Proposal Advisor right now.'
      );
    } finally {
      setBriefLoading(false);
    }
  };

  return (
    <section id="partners" className="border-t border-slate-200 bg-white py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* Interactive Partnership & Campus Blueprint Configurator */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#1D4ED8]">
              06. Institutional &amp; Brand Studio
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl text-balance">
              Configure a campus chapter or corporate challenge in sixty seconds.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Choose partnership blueprint mode"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={builderMode === 'college'}
              onClick={() => {
                setBuilderMode('college');
                setAiBrief(null);
                setBriefError('');
              }}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                builderMode === 'college'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              For Colleges &amp; Universities
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={builderMode === 'brand'}
              onClick={() => {
                setBuilderMode('brand');
                setAiBrief(null);
                setBriefError('');
              }}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                builderMode === 'brand'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              For Companies &amp; Brands
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-[#F8F9FA] p-6 sm:p-8 lg:grid-cols-12">
          {builderMode === 'college' ? (
            <>
              <div className="space-y-6 lg:col-span-7">
                <div>
                  <label htmlFor="college-name-input" className="block text-sm font-semibold text-[#0F172A]">
                    01. College or Institution Name (Optional for AI Brief)
                  </label>
                  <input
                    id="college-name-input"
                    type="text"
                    value={orgNameInput}
                    onChange={(e) => setOrgNameInput(e.target.value)}
                    placeholder="e.g. Symbiosis Institute of Technology, Pune"
                    className="mt-2.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F172A]">
                    02. Campus Student Population
                  </label>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {[
                      { id: 'under-1500', label: 'Under 1,500' },
                      { id: '1500-5000', label: '1,500 – 5,000' },
                      { id: '5000-plus', label: '5,000+ Campus' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCampusSize(opt.id as typeof campusSize)}
                        className={`rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                          campusSize === opt.id
                            ? 'border-[#1D4ED8] bg-white text-[#1D4ED8]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F172A]">
                    03. Engagement Architecture
                  </label>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setCampusCadence('chapter-only')}
                      className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                        campusCadence === 'chapter-only'
                          ? 'border-[#1D4ED8] bg-white text-[#0F172A]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-bold">Core Campus Chapter</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Weekly Connect Circles &amp; inter-campus competition access
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCampusCadence('chapter-plus-immersion')}
                      className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                        campusCadence === 'chapter-plus-immersion'
                          ? 'border-[#1D4ED8] bg-white text-[#0F172A]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-bold">Chapter + 3-Day Immersion</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Includes New Delhi or zonal executive leadership immersion
                      </p>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F172A]">
                    04. Active Student Tracks
                  </label>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[
                      'Connect Circles',
                      'Case Leagues',
                      'Innovation Sprints',
                      'Entrepreneurship Pods',
                    ].map((track) => {
                      const active = campusTracks.includes(track);
                      return (
                        <button
                          key={track}
                          type="button"
                          onClick={() => toggleTrack(track)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-[#0F172A] bg-[#0F172A] text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" />}
                          {track}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Output Summary Panel */}
              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">Projected Semester Blueprint</p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#0F172A]">
                    Official Campus Chapter Plan
                  </h3>

                  <div className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-100 py-4">
                    <div>
                      <p className="font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
                        {estimatedStudents}+
                      </p>
                      <p className="text-xs text-slate-500">Active Student Participants</p>
                    </div>
                    <div>
                      <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                        {eventsPerYear}
                      </p>
                      <p className="text-xs text-slate-500">Annual Sessions &amp; Leagues</p>
                    </div>
                  </div>

                  <ul className="mt-4 space-y-2 text-xs text-slate-600">
                    <li>14-day turnkey launch with Faculty Coordinator MOU kit</li>
                    <li>Selected tracks: {campusTracks.join(', ')}</li>
                    <li>Direct quota for National Case Leagues &amp; Youth Summits</li>
                  </ul>

                  {briefError && (
                    <p role="alert" className="mt-3 text-xs font-medium text-red-700">
                      {briefError}
                    </p>
                  )}

                  {aiBrief && (
                    <div className="mt-4 rounded-xl border border-[#1D4ED8]/25 bg-[#F8FAFC] p-4">
                      <p className="text-xs font-bold text-[#0F172A]">{aiBrief.headline}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {aiBrief.executiveSummary}
                      </p>
                      <ul className="mt-2.5 space-y-1 text-xs text-slate-700">
                        {aiBrief.milestones.map((m, i) => (
                          <li key={m} className="flex items-start gap-2">
                            <span className="font-mono font-semibold text-[#1D4ED8]">0{i + 1}</span>
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2.5 border-t border-slate-200 pt-2 text-[11px] font-semibold text-[#1D4ED8]">
                        Success Metric: {aiBrief.recommendedMetric}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-6 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => void generateAiBrief()}
                    disabled={briefLoading}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-60 cursor-pointer"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    {briefLoading ? 'Drafting AI Proposal...' : 'Generate AI Custom Proposal Brief'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSubmitBlueprint(
                        'college',
                        aiBrief
                          ? `${aiBrief.headline} — ${aiBrief.executiveSummary}`
                          : `Campus Chapter Blueprint (${currentConfigSummary})`
                      )
                    }
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] cursor-pointer"
                  >
                    Request Chapter MOU Kit
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-6 lg:col-span-7">
                <div>
                  <label htmlFor="brand-name-input" className="block text-sm font-semibold text-[#0F172A]">
                    01. Company or Brand Name (Optional for AI Brief)
                  </label>
                  <input
                    id="brand-name-input"
                    type="text"
                    value={orgNameInput}
                    onChange={(e) => setOrgNameInput(e.target.value)}
                    placeholder="e.g. Razorpay / Tata Consumer / Early-Stage SaaS"
                    className="mt-2.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F172A]">
                    02. Primary Partnership Objective
                  </label>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {[
                      { id: 'innovation', label: 'Innovation Challenge' },
                      { id: 'hiring', label: 'Execution Hiring' },
                      { id: 'summit', label: 'Summit Sponsorship' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBrandObjective(opt.id as typeof brandObjective)}
                        className={`rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                          brandObjective === opt.id
                            ? 'border-[#1D4ED8] bg-white text-[#1D4ED8]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[#0F172A]">
                    03. Campus Footprint Scope
                  </label>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setBrandReach('zonal')}
                      className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                        brandReach === 'zonal'
                          ? 'border-[#1D4ED8] bg-white text-[#0F172A]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-bold">Zonal Focus (15 Campuses)</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Targeted Delhi NCR, Bengaluru, or Mumbai metropolitan cluster
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBrandReach('national')}
                      className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                        brandReach === 'national'
                          ? 'border-[#1D4ED8] bg-white text-[#0F172A]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-xs font-bold">Pan-India Scale (45+ Campuses)</p>
                      <p className="mt-1 text-xs text-slate-500">
                        National distribution across Tier-1 &amp; Tier-2 chapters
                      </p>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">Projected Partner Outcomes</p>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#0F172A]">
                    Co-Branded Challenge Architecture
                  </h3>

                  <div className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-100 py-4">
                    <div>
                      <p className="font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
                        {brandTeamsEstimate}+
                      </p>
                      <p className="text-xs text-slate-500">Competing Student Teams</p>
                    </div>
                    <div>
                      <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                        {brandCampusesEstimate}
                      </p>
                      <p className="text-xs text-slate-500">Activated Campuses</p>
                    </div>
                  </div>

                  <ul className="mt-4 space-y-2 text-xs text-slate-600">
                    {brandDeliverables.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>

                  {briefError && (
                    <p role="alert" className="mt-3 text-xs font-medium text-red-700">
                      {briefError}
                    </p>
                  )}

                  {aiBrief && (
                    <div className="mt-4 rounded-xl border border-[#1D4ED8]/25 bg-[#F8FAFC] p-4">
                      <p className="text-xs font-bold text-[#0F172A]">{aiBrief.headline}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {aiBrief.executiveSummary}
                      </p>
                      <ul className="mt-2.5 space-y-1 text-xs text-slate-700">
                        {aiBrief.milestones.map((m, i) => (
                          <li key={m} className="flex items-start gap-2">
                            <span className="font-mono font-semibold text-[#1D4ED8]">0{i + 1}</span>
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2.5 border-t border-slate-200 pt-2 text-[11px] font-semibold text-[#1D4ED8]">
                        Success Metric: {aiBrief.recommendedMetric}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-6 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => void generateAiBrief()}
                    disabled={briefLoading}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-60 cursor-pointer"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    {briefLoading ? 'Drafting AI Proposal...' : 'Generate AI Custom Proposal Brief'}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSubmitBlueprint(
                        'partner',
                        aiBrief
                          ? `${aiBrief.headline} — ${aiBrief.executiveSummary}`
                          : `Brand Partnership (${currentConfigSummary})`
                      )
                    }
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] cursor-pointer"
                  >
                    Request Custom Partner Deck
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* InteractUp Three Core Impact Pillars & International Summits */}
        <div className="mt-16 rounded-2xl border border-slate-800 bg-[#0B101B] p-6 text-white sm:p-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-amber-400">
                National &amp; Global Impact Architecture
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
                Building bridges between ambitious youth, institutions, and global platforms.
              </h3>
            </div>
            <div className="text-left lg:text-right">
              <p className="font-mono text-xl font-bold text-amber-400 tabular-nums">
                India &amp; Global Cohorts
              </p>
              <p className="text-xs text-slate-400">
                National Competitions · Leadership Labs · International Youth Summits
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {SUMMIT_PILLARS.map((pillar) => (
              <div
                key={pillar.stage}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#111827] p-6"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-amber-400">{pillar.stage}</p>
                  <h4 className="mt-2 font-display text-lg font-bold text-white">{pillar.title}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{pillar.focus}</p>
                </div>
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <p className="text-xs font-medium text-slate-400">Format: {pillar.deliverable}</p>
                  <p className="mt-1.5 text-xs font-semibold text-slate-200">{pillar.outcomeNote}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-6">
            <p className="text-sm text-slate-300">
              Explore active delegations, apply for upcoming cohorts, or collaborate with InteractUp leadership.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#programs"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:border-slate-500 whitespace-nowrap shrink-0"
              >
                Browse Flagship Programs
              </a>
              <button
                type="button"
                onClick={() =>
                  onSubmitBlueprint('entrepreneur', 'International Youth Summit & Leadership Delegation Inquiry')
                }
                className="inline-flex h-10 items-center justify-center rounded-lg bg-amber-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply for Upcoming Cohort
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
