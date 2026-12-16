import { ArrowUpRight, Compass, X } from 'lucide-react';
import { useState } from 'react';
import { PROGRAMS, type ProgramItem } from '../data/interactupData';

interface ProgramShowcaseProps {
  onApplyProgram: (mode: 'student' | 'college' | 'partner' | 'entrepreneur', programTitle: string) => void;
}

type CategoryFilter = 'All' | ProgramItem['category'];

const CATEGORIES: CategoryFilter[] = ['All', 'Immersion', 'Leadership', 'Competitions', 'Fellowships'];

function ProgramImage({ src, alt, title }: { src?: string; alt?: string; title: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-[#1E3A8A] p-6 text-center text-white">
        <Compass className="h-8 w-8 text-amber-400" />
        <p className="mt-3 font-display text-base font-semibold">{title}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
    />
  );
}

export function ProgramShowcase({ onApplyProgram }: ProgramShowcaseProps) {
  const [filter, setFilter] = useState<CategoryFilter>('All');
  const [selectedProgram, setSelectedProgram] = useState<ProgramItem | null>(null);

  const visiblePrograms =
    filter === 'All' ? PROGRAMS : PROGRAMS.filter((item) => item.category === filter);

  return (
    <section id="programs" className="border-t border-slate-200 bg-[#F8F9FA] py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#1D4ED8]">05. Flagship Platforms</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl text-balance">
              Real arenas where ideas are challenged, built, and deployed.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter InteractUp programs by category"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
          >
            {CATEGORIES.map((category) => {
              const active = filter === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(category)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    active
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Asymmetric Editorial Bento Grid */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-12">
          {visiblePrograms.map((program, idx) => {
            const isLead = idx === 0 && visiblePrograms.length >= 3;
            const spanClass = isLead ? 'md:col-span-7' : visiblePrograms.length === 1 ? 'md:col-span-12' : 'md:col-span-5';
            const evenGrid = idx >= 2 && visiblePrograms.length === 4 ? 'md:col-span-6' : spanClass;

            return (
              <article
                key={program.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-slate-300 ${evenGrid}`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <ProgramImage src={program.image} alt={program.imageAlt} title={program.title} />
                </div>

                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    {/* Zero-pill metadata line */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                        {program.index}.
                      </span>
                      <span>{program.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.format}</span>
                    </div>

                    <h3 className="mt-3 font-display text-xl font-bold text-[#0F172A] sm:text-2xl">
                      {program.title}
                    </h3>

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                      {program.summary}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                    <p className="text-xs font-medium text-slate-700">{program.outcomeStat}</p>
                    <button
                      type="button"
                      onClick={() => setSelectedProgram(program)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                    >
                      Inspect Brief
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Program Brief Modal */}
      {selectedProgram && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="program-brief-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="aspect-[16/9] w-full overflow-hidden bg-slate-900">
              <ProgramImage
                src={selectedProgram.image}
                alt={selectedProgram.imageAlt}
                title={selectedProgram.title}
              />
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {selectedProgram.category} · {selectedProgram.duration} · {selectedProgram.audience}
                  </p>
                  <h3
                    id="program-brief-title"
                    className="mt-1.5 font-display text-2xl font-bold text-[#0F172A]"
                  >
                    {selectedProgram.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProgram(null)}
                  aria-label="Close program brief"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 shrink-0 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                {selectedProgram.summary}
              </p>

              <div className="mt-6 border-t border-slate-200 pt-5">
                <p className="text-xs font-semibold text-slate-900">Key Curriculum &amp; Outcomes</p>
                <ul className="mt-3 space-y-2.5">
                  {selectedProgram.highlights.map((bullet, i) => (
                    <li key={bullet} className="flex items-start gap-3 text-sm text-slate-700">
                      <span className="font-mono text-xs font-semibold text-[#1D4ED8] mt-0.5 tabular-nums">
                        0{i + 1}
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
                <p className="text-xs font-medium text-slate-600">{selectedProgram.format}</p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedProgram(null)}
                    className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const prog = selectedProgram;
                      setSelectedProgram(null);
                      onApplyProgram(prog.actionType, prog.title);
                    }}
                    className="h-10 rounded-lg bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Register / Request Brief
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
