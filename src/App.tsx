import { ArrowRight, Compass, MessageSquareText } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { useState } from 'react';
import { ActionDrawer, type ActionMode } from './components/ActionDrawer';
import { AudienceJourneySection } from './components/AudienceJourneySection';
import { ConnectCircleArena } from './components/ConnectCircleArena';
import { DelegatePassStudio } from './components/DelegatePassStudio';
import { Header } from './components/Header';
import { ImpactLedger } from './components/ImpactLedger';
import { InteractiveBridgeBoard } from './components/InteractiveBridgeBoard';
import { InteractiveStoryboard } from './components/InteractiveStoryboard';
import { NetworkGlobe3D } from './components/NetworkGlobe3D';
import { PartnershipBuilder } from './components/PartnershipBuilder';
import { ProgramShowcase } from './components/ProgramShowcase';
import { SupportBotDrawer } from './components/SupportBotDrawer';
import {
  CHAPTER_HUBS,
  type AudienceId,
  type ChapterNode,
} from './data/interactupData';

interface HeroMatchOption {
  id: AudienceId;
  roleLabel: string;
  goal: string;
  matchedProgram: string;
  format: string;
  outcome: string;
  actionMode: ActionMode;
  targetSection: string;
}

const HERO_MATCHES: HeroMatchOption[] = [
  {
    id: 'students',
    roleLabel: 'Student / Young Pro',
    goal: 'Build speaking poise & career readiness',
    matchedProgram: 'Connect Circles & Founders Office Fellowships',
    format: 'Weekly Hybrid Pods · 12–16 Peers',
    outcome: '120+ annual speaking rounds & project internships',
    actionMode: 'student',
    targetSection: '#connect-lab',
  },
  {
    id: 'colleges',
    roleLabel: 'College / Faculty',
    goal: 'Activate campus leadership & immersions',
    matchedProgram: 'Official Campus Chapters & 3-Day Summits',
    format: '14-Day Turnkey MOU Launch · Pan-India',
    outcome: '45+ partner campuses & New Delhi immersion quotas',
    actionMode: 'college',
    targetSection: '#partners',
  },
  {
    id: 'partners',
    roleLabel: 'Company / Brand',
    goal: 'Source execution-vetted young talent',
    matchedProgram: 'Corporate Case Leagues & Hiring Labs',
    format: 'Zonal (15) or National (45+) Campus Footprint',
    outcome: 'Top-5% pre-evaluated builders & CSR impact report',
    actionMode: 'partner',
    targetSection: '#partners',
  },
  {
    id: 'entrepreneurs',
    roleLabel: 'Aspiring Founder',
    goal: 'Pitch ventures & join global summits',
    matchedProgram: 'Network to Net Worth & International Delegations',
    format: 'Monthly Pitch Arenas · Cross-City Cohorts',
    outcome: '280+ mentored youth initiatives across 14 cities',
    actionMode: 'entrepreneur',
    targetSection: '#network',
  },
];

export default function App() {
  const [activeAudience, setActiveAudience] = useState<AudienceId>('students');
  const [selectedHub, setSelectedHub] = useState<ChapterNode>(CHAPTER_HUBS[0]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<ActionMode>('student');
  const [drawerContext, setDrawerContext] = useState<string>('');
  const [botOpen, setBotOpen] = useState(false);
  const [botPrompt, setBotPrompt] = useState<string>('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const openAction = (mode: ActionMode, context = '') => {
    setDrawerMode(mode);
    setDrawerContext(context);
    setDrawerOpen(true);
  };

  const openBotWithPrompt = (prompt = '') => {
    if (prompt) setBotPrompt(prompt);
    setBotOpen(true);
  };

  const currentMatch =
    HERO_MATCHES.find((m) => m.id === activeAudience) ?? HERO_MATCHES[0];

  return (
    <div id="top" className="min-h-screen bg-[#F8F9FA] text-[#0F172A]">
      {/* Thin GPU-composited scroll progress rail */}
      <motion.div
        style={{ scaleX }}
        className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-[#1D4ED8]"
        aria-hidden="true"
      />

      <Header onOpenAction={(mode) => openAction(mode)} />

      <main>
        {/* Hero Section: Main Idea + Interactive Opportunity Matcher + 16:9 Editorial Visual */}
        <section className="bg-[#F8F9FA] pt-10 pb-16 sm:pt-14 sm:pb-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
              {/* Left Narrative + Interactive Role Matcher */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col justify-between lg:col-span-6"
              >
                <div>
                  <p className="text-sm font-medium text-[#1D4ED8]">
                    Registered National-Level Youth NGO · India &amp; Global Cohorts
                  </p>
                  <h1 className="mt-3 font-display text-[clamp(2.2rem,3.9vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-[#0F172A] text-balance">
                    Where ambitious young talent builds real leadership, ventures, and voice.
                  </h1>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                    InteractUp bridges students, colleges, corporate partners, and aspiring founders through national competitions, Connect Circles, 3-day campus immersions, and international youth summits.
                  </p>

                  {/* Interactive Opportunity Matcher right inside the Hero */}
                  <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800">
                        Who are you? Select to preview your InteractUp track:
                      </span>
                    </div>

                    <div
                      role="tablist"
                      aria-label="Quick InteractUp pathway selector"
                      className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4"
                    >
                      {HERO_MATCHES.map((opt) => {
                        const active = opt.id === activeAudience;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setActiveAudience(opt.id)}
                            className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap truncate cursor-pointer ${
                              active
                                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                                : 'border-slate-200 bg-[#F8F9FA] text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {opt.roleLabel.split(' /')[0]}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3.5">
                      <p className="text-xs text-slate-500">
                        Goal: <span className="font-medium text-slate-700">{currentMatch.goal}</span>
                      </p>
                      <p className="mt-1 font-display text-base font-bold text-[#0F172A]">
                        {currentMatch.matchedProgram}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {currentMatch.format} · {currentMatch.outcome}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      openAction(
                        currentMatch.actionMode,
                        `Matched Track: ${currentMatch.matchedProgram}`
                      )
                    }
                    className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#0F172A] px-6 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
                  >
                    Start This Pathway
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <a
                    href="#core-idea"
                    className="inline-flex h-12 items-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Simulate 90-Day Bridge
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      openBotWithPrompt(
                        `I am exploring InteractUp as a ${currentMatch.roleLabel}. What should my first step be?`
                      )
                    }
                    className="inline-flex h-12 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquareText className="h-4 w-4" />
                    Ask AI Guide
                  </button>
                </div>
              </motion.div>

              {/* Right 16:9 Editorial Summit Visual */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6"
              >
                <div className="relative h-full min-h-[320px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_youth_summit_1797347328180.jpg"
                      alt="Young Indian university students and founders collaborating around an architectural table at an InteractUp summit"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-[#1E3A8A] p-8 text-center text-white">
                      <Compass className="h-10 w-10 text-amber-400" />
                      <p className="mt-3 font-display text-xl font-bold">
                        InteractUp National Youth Collective
                      </p>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 text-white">
                    <p className="text-xs font-medium text-amber-300">
                      National Youth Collective · New Delhi NCR &amp; 22 States
                    </p>
                    <p className="mt-1 font-display text-lg font-bold">
                      Experiential leadership circles, corporate case leagues, and global youth cohorts.
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Full-Width 4-Column National Proof Strip */}
            <div className="mt-12 grid grid-cols-2 gap-6 border-t border-slate-200 pt-8 lg:grid-cols-4">
              <div>
                <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums sm:text-3xl">
                  18,400+
                </p>
                <p className="mt-1 text-sm font-medium text-slate-600">
                  Students &amp; Young Professionals
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums sm:text-3xl">
                  45+
                </p>
                <p className="mt-1 text-sm font-medium text-slate-600">
                  Partner Campus Chapters
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums sm:text-3xl">
                  22 States
                </p>
                <p className="mt-1 text-sm font-medium text-slate-600">
                  Plus Global Online Cohorts
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums sm:text-3xl">
                  3-Day
                </p>
                <p className="mt-1 text-sm font-medium text-slate-600">
                  New Delhi &amp; Zonal Immersions
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Core Idea & 90-Day Ecosystem Bridge Simulator */}
        <InteractiveBridgeBoard
          onSelectPathway={(mode, ctx) => openAction(mode, ctx)}
          onAskGuide={(prompt) => openBotWithPrompt(prompt)}
        />

        {/* 01. Multi-Audience Pathways (Synced with Hero Matcher) */}
        <AudienceJourneySection
          activeAudience={activeAudience}
          onSelectAudience={setActiveAudience}
          onAction={(mode, ctx) => openAction(mode, ctx)}
        />

        {/* 02. Interactive 3D National Chapter & Impact Constellation */}
        <section id="network" className="border-t border-slate-200 bg-[#0F172A] py-20 text-white">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-amber-400">
                  02. Interactive 3D National Constellation
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
                  Explore active city chapters, layer orbits, and global youth bridges in 3D.
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-slate-300">
                Orbit the constellation, drag the Layer Orbit slider to inspect architectural strata, or click any beacon to view chapter metrics.
              </p>
            </div>

            <NetworkGlobe3D
              selectedHub={selectedHub}
              onSelectHub={setSelectedHub}
              onJoinChapter={(hub) =>
                openAction('student', `Connect with ${hub.city} Hub (${hub.flagshipEvent})`)
              }
            />
          </div>
        </section>

        {/* 03. Interactive Connect Circle 60-Second Speaking & AI Coach Lab */}
        <ConnectCircleArena
          onJoinCircle={(promptTitle) => openAction('student', promptTitle)}
        />

        {/* 04. Kinetic 3-Chapter Editorial Storyboard */}
        <InteractiveStoryboard
          onStartJourney={(context) => openAction('student', context)}
        />

        {/* 05. Flagship Programs Showcase */}
        <ProgramShowcase
          onApplyProgram={(mode, programTitle) => openAction(mode, `Program Interest: ${programTitle}`)}
        />

        {/* 06. Institutional & Corporate Partnership Builder + AI Brief Studio */}
        <PartnershipBuilder
          onSubmitBlueprint={(mode, summary) => openAction(mode, summary)}
        />

        {/* 07. Interactive Delegate & Builder Pass PNG Generator */}
        <DelegatePassStudio />

        {/* 08. Verified Impact Ledger & Testimonials */}
        <ImpactLedger />
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-display text-xl font-bold text-[#0F172A]">InteractUp</p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
                Registered national-level youth NGO empowering students, colleges, brands, and aspiring founders across India through leadership, innovation, and collaboration.
              </p>
            </div>

            <div className="md:col-span-3">
              <p className="text-xs font-semibold text-slate-900">Navigate</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <a href="#core-idea" className="hover:text-[#0F172A]">
                    90-Day Ecosystem Bridge
                  </a>
                </li>
                <li>
                  <a href="#audiences" className="hover:text-[#0F172A]">
                    Audience Pathways
                  </a>
                </li>
                <li>
                  <a href="#network" className="hover:text-[#0F172A]">
                    3D Chapter Network
                  </a>
                </li>
                <li>
                  <a href="#connect-lab" className="hover:text-[#0F172A]">
                    Connect Circle AI Lab
                  </a>
                </li>
                <li>
                  <a href="#programs" className="hover:text-[#0F172A]">
                    Flagship Programs
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4">
              <p className="text-xs font-semibold text-slate-900">Connect &amp; Support</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <a
                    href="https://www.interactup.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#1D4ED8]"
                  >
                    Official Website (interactup.in)
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openBotWithPrompt()}
                    className="text-left hover:text-[#1D4ED8] cursor-pointer"
                  >
                    Chat with InteractUp AI Guide
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openAction('college', 'Campus Chapter & Immersion Inquiry')}
                    className="text-left hover:text-[#1D4ED8] cursor-pointer"
                  >
                    Launch a Campus Chapter
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openAction('partner', 'Footer Partnership Inquiry')}
                    className="text-left font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Submit Application or Partnership Brief
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <p>&copy; {new Date().getFullYear()} InteractUp National Youth Organization. All rights reserved.</p>
            <p>New Delhi NCR · Pan-India Campus Chapters · Global Youth Delegations</p>
          </div>
        </div>
      </footer>

      <ActionDrawer
        open={drawerOpen}
        initialMode={drawerMode}
        initialContext={drawerContext}
        onClose={() => setDrawerOpen(false)}
      />

      <SupportBotDrawer
        open={botOpen}
        initialPrompt={botPrompt}
        onOpenChange={setBotOpen}
        onOpenIntake={(mode, ctx) => openAction(mode, ctx)}
      />
    </div>
  );
}
