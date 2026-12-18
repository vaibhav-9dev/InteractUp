import { CheckCircle2, Mic, Pause, Play, RotateCcw, Shuffle, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ConnectCircleArenaProps {
  onJoinCircle: (promptTitle: string) => void;
}

interface SpeakingPrompt {
  id: string;
  track: 'JAM Speaking' | 'Boardroom Case' | 'Founder Pitch';
  durationSec: number;
  prompt: string;
  angle: string;
  sampleStarter: string;
}

interface CoachEvaluation {
  readinessBand: string;
  strongestPoint: string;
  improvements: string[];
  openingHookRewrite: string;
}

const PROMPTS: SpeakingPrompt[] = [
  {
    id: 'tier2-talent',
    track: 'Boardroom Case',
    durationSec: 60,
    prompt: 'Design a 90-day campus-to-corporate leadership bridge for Tier-2 engineering colleges.',
    angle: 'Focus on mentor scarcity, live case evaluation, and measurable placement lift.',
    sampleStarter:
      'Point: Tier-2 campuses do not lack engineering rigor; they lack structured corporate exposure. Reason: Launching bi-weekly alumni-moderated case circles gives students boardroom feedback before placement season. Example: A 40-student pilot tracking mock pitch readiness can raise shortlist conversion within one semester.',
  },
  {
    id: 'ai-voice',
    track: 'JAM Speaking',
    durationSec: 60,
    prompt: 'In an era of AI-generated answers, original spoken conviction is the rarest currency.',
    angle: 'Open with a 10-second personal hook, contrast speed vs. clarity, and end with one call to action.',
    sampleStarter:
      'Point: Anyone can generate a polished paragraph in seconds, but standing in front of a room and defending an idea under pressure still reveals who truly understands the problem. When we practice speaking live every week, we build clarity that cannot be outsourced.',
  },
  {
    id: 'civic-startup',
    track: 'Founder Pitch',
    durationSec: 90,
    prompt: 'Pitch a youth-led social venture solving urban campus sustainability with zero grant dependency.',
    angle: 'Define unit economics, campus distribution, and first-90-day pilot milestone.',
    sampleStarter:
      'Problem: Hostel campuses discard thousands of reusable textbooks and electronics every May. Shift: Our student-run circular marketplace charges a 10% verification fee and partners with campus chapters for zero-cost distribution. Pilot goal: 500 transactions in 90 days.',
  },
  {
    id: 'global-summit',
    track: 'JAM Speaking',
    durationSec: 60,
    prompt: 'Why cross-border student collaborations outperform isolated classroom projects.',
    angle: 'Highlight diverse user empathy, communication friction, and real deployment scale.',
    sampleStarter:
      'Point: Working solely with classmates hides our blind spots. Reason: Collaborating across cities and countries forces us to communicate concisely and test assumptions with unfamiliar audiences. That friction is exactly what turns a classroom idea into a real venture.',
  },
  {
    id: 'brand-challenge',
    track: 'Boardroom Case',
    durationSec: 90,
    prompt: 'How should a consumer fintech brand replace passive campus banners with high-trust student leagues?',
    angle: 'Structure your case around brand recall, product adoption, and top-5% hiring.',
    sampleStarter:
      'Situation: Students ignore banner sponsorships at college fests. Complication: Brands spend heavily with near-zero retention. Answer: Co-host a 3-round financial literacy and product case league across 25 campus chapters, turning top finalists into paid campus fellows.',
  },
];

const FRAMEWORKS = [
  {
    id: 'prep',
    name: 'PREP Method',
    steps: [
      'Point — State your core thesis in 1 sentence',
      'Reason — Give the primary structural driver',
      'Example — Cite one grounded real-world case',
      'Point — Restate your takeaway cleanly',
    ],
  },
  {
    id: 'scqa',
    name: 'SCQA Case',
    steps: [
      'Situation — Baseline facts everyone agrees on',
      'Complication — What broke or changed',
      'Question — The strategic decision required',
      'Answer — Your concrete recommendation',
    ],
  },
  {
    id: 'pitch',
    name: '30-Sec Hook',
    steps: [
      'Problem — Who hurts and how often',
      'Shift — Why your execution works now',
      'Proof — Early signal or pilot metric',
      'Ask — Next concrete collaboration step',
    ],
  },
];

export function ConnectCircleArena({ onJoinCircle }: ConnectCircleArenaProps) {
  const [promptIndex, setPromptIndex] = useState(0);
  const [frameworkId, setFrameworkId] = useState<'prep' | 'scqa' | 'pitch'>('prep');
  const [secondsLeft, setSecondsLeft] = useState(PROMPTS[0].durationSec);
  const [running, setRunning] = useState(false);
  const [notes, setNotes] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState('');
  const [evaluation, setEvaluation] = useState<CoachEvaluation | null>(null);

  const currentPrompt = PROMPTS[promptIndex];
  const currentFramework = FRAMEWORKS.find((f) => f.id === frameworkId) ?? FRAMEWORKS[0];

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      setRunning(false);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, secondsLeft]);

  const spinPrompt = () => {
    const nextIdx =
      (promptIndex + 1 + Math.floor(Math.random() * (PROMPTS.length - 1))) % PROMPTS.length;
    setPromptIndex(nextIdx);
    setSecondsLeft(PROMPTS[nextIdx].durationSec);
    setRunning(false);
    setEvaluation(null);
    setCoachError('');
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(currentPrompt.durationSec);
  };

  const evaluatePitch = async () => {
    const trimmed = notes.trim();
    if (trimmed.length < 15) {
      setCoachError(
        'Write a brief 2-3 sentence outline (or click "Load Sample Outline") before requesting AI coaching.'
      );
      return;
    }

    setCoachLoading(true);
    setCoachError('');
    setEvaluation(null);

    try {
      const res = await fetch('/api/coach/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptTitle: currentPrompt.prompt,
          track: currentPrompt.track,
          framework: currentFramework.name,
          notes: trimmed,
        }),
      });
      const raw = await res.text();
      let payload: Partial<CoachEvaluation> & { error?: string } = {};
      try {
        payload = JSON.parse(raw) as Partial<CoachEvaluation> & { error?: string };
      } catch {
        // Non-JSON response (for example HTTP 404 or 504)
      }
      if (!res.ok) {
        throw new Error(
          payload.error ||
            `Could not reach AI Speaking Coach (HTTP ${res.status}).`
        );
      }
      setEvaluation(payload as CoachEvaluation);
    } catch (err) {
      setCoachError(
        err instanceof Error ? err.message : 'Unable to reach AI Coach right now.'
      );
    } finally {
      setCoachLoading(false);
    }
  };

  const progress = currentPrompt.durationSec > 0 ? secondsLeft / currentPrompt.durationSec : 0;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <section id="connect-lab" className="border-t border-slate-200 bg-white py-20">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#1D4ED8]">
              03. Interactive Connect Circle &amp; AI Coach
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl text-balance">
              Test your speaking agility with live AI moderator feedback.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-slate-600">
            Practice InteractUp&apos;s 60-second JAM and case pitch format, draft your outline, and get structured feedback from the AI Speaking Coach.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-[#F8F9FA] p-6 sm:p-8 lg:grid-cols-12">
          {/* Left Stage: Prompt Card, Radial Countdown & AI Coach Output */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">
                  {currentPrompt.track} · {currentPrompt.durationSec}s Round
                </span>
                <button
                  type="button"
                  onClick={spinPrompt}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  New Prompt
                </button>
              </div>

              <h3 className="mt-5 font-display text-2xl font-bold leading-snug text-[#0F172A] text-balance">
                &ldquo;{currentPrompt.prompt}&rdquo;
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Moderator tip: {currentPrompt.angle}
              </p>

              {/* AI Coach Feedback Surface */}
              {evaluation && (
                <div className="mt-6 rounded-xl border border-[#1D4ED8]/25 bg-[#F8FAFC] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#1D4ED8] shrink-0" />
                      <span className="text-xs font-bold text-[#0F172A]">
                        AI Moderator Feedback · {evaluation.readinessBand}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">{currentFramework.name}</span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-slate-700">
                    <strong className="text-[#0F172A]">What works:</strong>{' '}
                    {evaluation.strongestPoint}
                  </p>

                  <ul className="mt-3 space-y-1.5">
                    {evaluation.improvements.map((tip, i) => (
                      <li key={tip} className="flex items-start gap-2 text-xs text-slate-700">
                        <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                          0{i + 1}
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 border-t border-slate-200 pt-3">
                    <p className="text-[11px] font-semibold text-slate-500">
                      Suggested Spoken Opening Hook
                    </p>
                    <p className="mt-1 text-xs font-medium italic leading-relaxed text-[#0F172A]">
                      &ldquo;{evaluation.openingHookRewrite}&rdquo;
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Radial Timer + Playback Controls */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-6 border-t border-slate-100 pt-6">
              <div className="flex items-center gap-4">
                <div className="relative flex h-24 w-24 items-center justify-center shrink-0">
                  <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="6"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke={secondsLeft <= 10 ? '#D97706' : '#1D4ED8'}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <span className="absolute font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                    {secondsLeft}s
                  </span>
                </div>

                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {running
                      ? 'Speaking Round Active'
                      : secondsLeft === 0
                      ? 'Time Complete'
                      : 'Ready to Speak'}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Structure your opening, 1 concrete example, and closing point.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (secondsLeft === 0) setSecondsLeft(currentPrompt.durationSec);
                    setRunning((r) => !r);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {running ? 'Pause' : secondsLeft === 0 ? 'Restart Round' : 'Start Timer'}
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label="Reset round timer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Panel: Speaking Framework, Draft Input & AI Coach Action */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-800">Speaking Framework</p>
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {FRAMEWORKS.map((fw) => (
                    <button
                      key={fw.id}
                      type="button"
                      onClick={() => setFrameworkId(fw.id as typeof frameworkId)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        frameworkId === fw.id
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      {fw.name}
                    </button>
                  ))}
                </div>
              </div>

              <ul className="mt-4 space-y-2 border-y border-slate-100 py-4">
                {currentFramework.steps.map((step, i) => (
                  <li key={step} className="flex items-start gap-2.5 text-xs text-slate-700">
                    <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                      0{i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between gap-2">
                <label htmlFor="jam-notes" className="text-xs font-semibold text-slate-800">
                  Your Speaking Outline
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setNotes(currentPrompt.sampleStarter);
                    setCoachError('');
                  }}
                  className="text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Load Sample Outline
                </button>
              </div>
              <textarea
                id="jam-notes"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write 2-4 sentences or bullet points to receive AI Coach feedback..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#F8F9FA] p-3 text-xs leading-relaxed text-slate-900 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
              />

              {coachError && (
                <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                  {coachError}
                </p>
              )}
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => void evaluatePitch()}
                disabled={coachLoading}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5 text-amber-400" />
                {coachLoading ? 'Analyzing Structure...' : 'Evaluate Outline with AI Coach'}
              </button>

              <button
                type="button"
                onClick={() =>
                  onJoinCircle(
                    `Connect Circle Trial (${currentPrompt.track}: "${currentPrompt.prompt.slice(0, 60)}...")`
                  )
                }
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5" />
                Book a Live Moderated Connect Circle Seat
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
