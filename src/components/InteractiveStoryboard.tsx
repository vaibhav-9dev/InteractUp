import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

interface InteractiveStoryboardProps {
  onStartJourney: (context: string) => void;
}

const STORY_CHAPTERS = [
  {
    index: '01',
    kicker: 'Chapter One · Campus Courtyard',
    title: 'Confidence begins when a student claims the floor for sixty seconds.',
    body: 'Inside weekly Connect Circles across 45+ colleges, first-time speakers debate live policy, pitch product critiques, and receive structured peer feedback without judgment.',
    metric: '120+ Annual Speaking Circles',
    image: '/src/assets/images/program_connect_circle_1797347330711.jpg',
    imageAlt: 'University students gathered in an outdoor Connect Circle debate session',
  },
  {
    index: '02',
    kicker: 'Chapter Two · New Delhi & Zonal Summits',
    title: 'Classroom theory collides with live market simulations and sprints.',
    body: 'Three-day campus immersions and national case leagues challenge multidisciplinary teams to build solutions, negotiate boardroom cases, and defend ideas before mentors.',
    metric: '3-Day Flagship Immersions',
    image: '/src/assets/images/program_campus_immersion_1797347329263.jpg',
    imageAlt: 'Young speaker presenting at an InteractUp national university auditorium',
  },
  {
    index: '03',
    kicker: 'Chapter Three · Industry & Global Stage',
    title: 'High-agency builders step straight into fellowships and global summits.',
    body: 'Top performers transition from campus chapters into Founders Office fellowships, brand-sponsored innovation cohorts, and international youth leadership delegations.',
    metric: '240+ Fellows & Corporate Placements',
    image: '/src/assets/images/program_corporate_bridge_1797347330913.jpg',
    imageAlt: 'Young entrepreneurs pitching strategy to corporate mentors across a conference table',
  },
];

export function InteractiveStoryboard({ onStartJourney }: InteractiveStoryboardProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = STORY_CHAPTERS[activeIdx];

  return (
    <section className="border-t border-slate-200 bg-[#0B101B] py-20 text-white">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-amber-400">04. Interactive Arc</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
              From first campus circle to national deployment.
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {STORY_CHAPTERS.map((chap, idx) => (
              <button
                key={chap.index}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`rounded-lg border px-3.5 py-2 font-mono text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  idx === activeIdx
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                {chap.index}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Interactive Chapter Selector Rail */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-5">
            <div className="space-y-3">
              {STORY_CHAPTERS.map((chap, idx) => {
                const isSelected = idx === activeIdx;
                return (
                  <button
                    key={chap.index}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`w-full rounded-xl border p-5 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-amber-400/80 bg-[#111827] text-white'
                        : 'border-slate-800 bg-[#0F172A]/70 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-amber-400">
                        {chap.index}.
                      </span>
                      <span className="text-xs text-slate-400">{chap.metric}</span>
                    </div>
                    <p className="mt-2 font-display text-lg font-bold leading-snug text-white">
                      {chap.title}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onStartJourney(`Story Arc Interest: ${current.kicker}`)}
              className="mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-amber-400 cursor-pointer"
            >
              Step Into Chapter {current.index}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Right Animated Documentary Frame */}
          <div className="lg:col-span-7">
            <div className="relative h-full min-h-[380px] overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.index}
                  initial={{ opacity: 0, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="relative h-full w-full min-h-[380px]"
                >
                  <img
                    src={current.image}
                    alt={current.imageAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  {/* Measured contrast scrim ensuring > 4.5:1 legibility */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                    <p className="text-xs font-medium text-amber-300">{current.kicker}</p>
                    <h3 className="mt-2 font-display text-2xl font-bold text-white text-balance">
                      {current.title}
                    </h3>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-200">
                      {current.body}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
