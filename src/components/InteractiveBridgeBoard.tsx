import { ArrowRight, Building2, Globe2, GraduationCap, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { ActionMode } from './ActionDrawer';

interface InteractiveBridgeBoardProps {
  onSelectPathway: (mode: ActionMode, context: string) => void;
  onAskGuide: (prompt: string) => void;
}

type BridgeNodeId = 'youth' | 'campus' | 'industry' | 'global';

interface BridgeNode {
  id: BridgeNodeId;
  title: string;
  subtitle: string;
  gives: string;
  receives: string;
  exampleProgram: string;
  actionMode: ActionMode;
  cta: string;
}

const BRIDGE_NODES: BridgeNode[] = [
  {
    id: 'youth',
    title: 'Students & Young Professionals',
    subtitle: 'Talent & Voice',
    gives: 'Curiosity, peer energy, fresh perspectives, and active participation in weekly circles.',
    receives: 'Public speaking poise, case-solving rigor, mentorship, and Founders Office fellowships.',
    exampleProgram: 'Connect Circles & National Case Leagues',
    actionMode: 'student',
    cta: 'Join as a Member',
  },
  {
    id: 'campus',
    title: 'Colleges & Institutions',
    subtitle: 'Academic Hubs',
    gives: 'Student communities, campus venues, faculty coordination, and regional leadership.',
    receives: 'Turnkey 14-day chapter playbooks, national visibility, and 3-day immersion cohorts.',
    exampleProgram: 'Official Campus Chapters & New Delhi Immersions',
    actionMode: 'college',
    cta: 'Launch a Chapter',
  },
  {
    id: 'industry',
    title: 'Companies & Brand Partners',
    subtitle: 'Mentors & Real Briefs',
    gives: 'Live business challenges, executive jury mentors, and internship/hiring pathways.',
    receives: 'Pre-vetted top-5% execution talent, high-trust youth engagement, and CSR impact.',
    exampleProgram: 'Corporate Bridge & Sponsored Case Leagues',
    actionMode: 'partner',
    cta: 'Co-Create a Challenge',
  },
  {
    id: 'global',
    title: 'Entrepreneurs & Global Cohorts',
    subtitle: 'Ventures & Summits',
    gives: 'Early-stage startup prototypes, civic initiatives, and cross-border youth dialogue.',
    receives: 'Cross-city co-founder matching, investor/operator feedback, and global delegations.',
    exampleProgram: 'Network to Net Worth & International Summits',
    actionMode: 'entrepreneur',
    cta: 'Enter Builder Collective',
  },
];

interface TimelineStage {
  day: string;
  phase: string;
  title: string;
  whatHappens: string;
  youthOutcome: string;
  partnerOutcome: string;
  activeConnections: [BridgeNodeId, BridgeNodeId];
}

const TIMELINE_STAGES: TimelineStage[] = [
  {
    day: 'Day 01',
    phase: 'Discover & Speak',
    title: 'Enter a Connect Circle or Campus Chapter',
    whatHappens:
      'Students join a 12–16 member peer pod on campus or online, tackling their first 60-second JAM or structured debate round.',
    youthOutcome: 'Breaks initial stage hesitation with rubric-based peer feedback.',
    partnerOutcome: 'Colleges activate vibrant weekly leadership culture within 14 days.',
    activeConnections: ['youth', 'campus'],
  },
  {
    day: 'Day 30',
    phase: 'Simulate & Compete',
    title: 'Step into Live Market & Case Challenges',
    whatHappens:
      'Cross-campus teams tackle real industry briefs in Network to Net Worth and zonal case leagues evaluated by corporate operators.',
    youthOutcome: 'Transforms classroom theory into boardroom-ready strategy and execution.',
    partnerOutcome: 'Brands observe real problem-solving behavior instead of static resumes.',
    activeConnections: ['campus', 'industry'],
  },
  {
    day: 'Day 60',
    phase: 'Immerse & Pitch',
    title: 'Attend 3-Day New Delhi & Zonal Immersions',
    whatHappens:
      'Selected delegations converge for intensive simulations, strategic mind games, founder pitches, and corporate studio roundtables.',
    youthOutcome: 'Builds lifelong pan-India peer networks and executive presence.',
    partnerOutcome: 'Institutions and brands showcase leadership across 45+ partner campuses.',
    activeConnections: ['industry', 'global'],
  },
  {
    day: 'Day 90',
    phase: 'Lead & Deploy',
    title: 'Graduate to Fellowships & Global Delegations',
    whatHappens:
      'High-agency performers step into Founders Office internships, corporate summer cohorts, chapter presidencies, or international summits.',
    youthOutcome: 'Verified impact portfolio, leadership roles, and career launchpads.',
    partnerOutcome: 'High-retention fellows and thriving campus ecosystems year-round.',
    activeConnections: ['youth', 'global'],
  },
];

function NodeIcon({ id, active }: { id: BridgeNodeId; active: boolean }) {
  const cls = `h-5 w-5 ${active ? 'text-white' : 'text-[#1D4ED8]'}`;
  if (id === 'youth') return <Users className={cls} />;
  if (id === 'campus') return <GraduationCap className={cls} />;
  if (id === 'industry') return <Building2 className={cls} />;
  return <Globe2 className={cls} />;
}

export function InteractiveBridgeBoard({
  onSelectPathway,
  onAskGuide,
}: InteractiveBridgeBoardProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<BridgeNodeId>('youth');
  const [stageIndex, setStageIndex] = useState(0);

  const activeNode =
    BRIDGE_NODES.find((n) => n.id === selectedNodeId) ?? BRIDGE_NODES[0];
  const activeStage = TIMELINE_STAGES[stageIndex];

  const handleStageSelect = (idx: number) => {
    setStageIndex(idx);
    setSelectedNodeId(TIMELINE_STAGES[idx].activeConnections[0]);
  };

  return (
    <section
      id="core-idea"
      className="border-t border-slate-200 bg-white py-20"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#1D4ED8]">
              The Core Idea · Interactive Ecosystem Simulator
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl text-balance">
              One living bridge connecting talent, campuses, industry, and global stages.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-slate-600">
            Click any stakeholder pillar or scrub through the 90-day journey below to see how InteractUp turns ambition into real-world outcomes.
          </p>
        </div>

        {/* Interactive 90-Day Timeline Scrubber */}
        <div className="mt-10 rounded-2xl border border-slate-200 bg-[#F8F9FA] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <p className="text-xs font-semibold text-slate-800">
              Simulate the 90-Day InteractUp Journey
            </p>
            <span className="text-xs text-slate-500">
              Step {stageIndex + 1} of {TIMELINE_STAGES.length} · {activeStage.phase}
            </span>
          </div>

          <div
            role="tablist"
            aria-label="90-day InteractUp progression stages"
            className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4"
          >
            {TIMELINE_STAGES.map((stage, idx) => {
              const isSelected = idx === stageIndex;
              return (
                <button
                  key={stage.day}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleStageSelect(idx)}
                  className={`rounded-xl border p-3.5 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    isSelected
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <p
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isSelected ? 'text-amber-400' : 'text-[#1D4ED8]'
                    }`}
                  >
                    {stage.day}
                  </p>
                  <p className="mt-1 font-display text-sm font-bold">{stage.phase}</p>
                </button>
              );
            })}
          </div>

          {/* Interactive Bridge Diagram + Live Inspector */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            {/* Left: 4 Interactive Ecosystem Nodes + Animated Bridge Connectors */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Click any node to inspect its role in the bridge
                  </p>
                  <span className="font-mono text-xs font-medium text-[#1D4ED8]">
                    Active link: {activeStage.activeConnections[0].toUpperCase()} ↔{' '}
                    {activeStage.activeConnections[1].toUpperCase()}
                  </span>
                </div>

                {/* 2x2 Connected Node Grid */}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {BRIDGE_NODES.map((node) => {
                    const isSelected = node.id === selectedNodeId;
                    const isInStage = activeStage.activeConnections.includes(node.id);
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNodeId(node.id)}
                        className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                          isSelected
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : isInStage
                            ? 'border-amber-400 bg-amber-50/70 text-[#0F172A]'
                            : 'border-slate-200 bg-[#F8F9FA] text-[#0F172A] hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                              isSelected ? 'bg-white/15' : 'bg-white border border-slate-200'
                            }`}
                          >
                            <NodeIcon id={node.id} active={isSelected} />
                          </div>
                          <span
                            className={`text-[11px] font-medium ${
                              isSelected ? 'text-blue-100' : 'text-slate-500'
                            }`}
                          >
                            {node.subtitle}
                          </span>
                        </div>
                        <p className="mt-3 font-display text-base font-bold leading-snug">
                          {node.title}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Stage Narrative */}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStage.day}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <p className="text-xs font-semibold text-[#1D4ED8]">
                      {activeStage.day} · {activeStage.title}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {activeStage.whatHappens}
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-slate-600">
                      <p>
                        <strong className="text-[#0F172A]">Youth gain:</strong>{' '}
                        {activeStage.youthOutcome}
                      </p>
                      <p>
                        <strong className="text-[#0F172A]">Partner gain:</strong>{' '}
                        {activeStage.partnerOutcome}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Right: Selected Node Deep-Dive Card */}
            <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0B101B] p-6 text-white lg:col-span-5">
              <div>
                <p className="text-xs font-medium text-amber-400">
                  Ecosystem Role · {activeNode.subtitle}
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold text-white">
                  {activeNode.title}
                </h3>

                <div className="mt-6 space-y-4 border-y border-slate-800 py-5">
                  <div>
                    <p className="text-xs font-semibold text-slate-400">What They Contribute</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-200">
                      {activeNode.gives}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400">What They Unlock</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-200">
                      {activeNode.receives}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400">Primary Arena</p>
                    <p className="mt-1 text-sm font-semibold text-amber-300">
                      {activeNode.exampleProgram}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onSelectPathway(
                      activeNode.actionMode,
                      `${activeNode.title} — ${activeNode.exampleProgram}`
                    )
                  }
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
                >
                  {activeNode.cta}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskGuide(
                      `Explain in detail how ${activeNode.title} participate in ${activeNode.exampleProgram} at InteractUp.`
                    )
                  }
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-4 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white cursor-pointer"
                >
                  Ask AI Guide About This Role
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
