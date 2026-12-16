import { IMPACT_TESTIMONIALS } from '../data/interactupData';

const NATIONAL_LEDGER = [
  { figure: '18,400+', unit: 'Youth Members', detail: 'Active across 22 Indian states & global online pods' },
  { figure: '45+', unit: 'Campus Chapters', detail: 'Student-led chapters across Tier-1 and Tier-2 institutions' },
  { figure: '120+', unit: 'Annual Sessions', detail: 'Connect Circles, debates, immersions & case leagues' },
  { figure: '240+', unit: 'Fellowships & Roles', detail: 'Founders Office, strategy, and corporate partner placements' },
];

export function ImpactLedger() {
  return (
    <section id="impact" className="border-t border-slate-200 bg-[#F8F9FA] py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#1D4ED8]">08. Measured National Impact</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl text-balance">
            Verified outcomes across students, campuses, and hiring partners.
          </h2>
        </div>

        {/* Tabular National Ledger */}
        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
          {NATIONAL_LEDGER.map((row) => (
            <div key={row.unit} className="bg-white p-6">
              <p className="font-mono text-3xl font-bold text-[#0F172A] tabular-nums">
                {row.figure}
              </p>
              <p className="mt-1.5 text-sm font-semibold text-[#1D4ED8]">{row.unit}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{row.detail}</p>
            </div>
          ))}
        </div>

        {/* Attributable Testimonials (Before -> Outcome -> Attribution) */}
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {IMPACT_TESTIMONIALS.map((item) => (
            <article
              key={item.name}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-7"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{item.category}</p>
                <blockquote className="mt-3 text-sm leading-relaxed text-slate-700">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <div className="space-y-1 text-xs text-slate-500">
                  <p>
                    <span className="font-semibold text-slate-700">Starting point:</span>{' '}
                    {item.beforeState}
                  </p>
                  <p>
                    <span className="font-semibold text-[#1D4ED8]">Outcome:</span> {item.outcome}
                  </p>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="font-display text-sm font-bold text-[#0F172A]">{item.name}</p>
                  <p className="text-xs text-slate-600">
                    {item.role} · {item.organization}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
