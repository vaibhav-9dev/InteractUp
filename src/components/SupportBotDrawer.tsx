import {
  ArrowRight,
  Compass,
  MessageSquareText,
  RotateCcw,
  Send,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ActionMode } from './ActionDrawer';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

interface SupportBotDrawerProps {
  open: boolean;
  initialPrompt?: string;
  onOpenChange: (open: boolean) => void;
  onOpenIntake: (mode: ActionMode, context: string) => void;
}

const AUDIENCE_ROLES: { id: ActionMode; label: string; starterPrompts: string[] }[] = [
  {
    id: 'student',
    label: 'Student',
    starterPrompts: [
      'How do weekly Connect Circles help with stage fear?',
      'What internships are offered in the Founders Office?',
      'Which city chapters are currently most active?',
    ],
  },
  {
    id: 'college',
    label: 'College',
    starterPrompts: [
      'How long does it take to launch an InteractUp Campus Chapter?',
      'What happens during a 3-day New Delhi Campus Immersion?',
      'How do faculty coordinators work with InteractUp?',
    ],
  },
  {
    id: 'partner',
    label: 'Brand Partner',
    starterPrompts: [
      'How can our company sponsor a national case league?',
      'How does InteractUp pre-evaluate top 5% student talent?',
      'Can we align campus activations with our CSR goals?',
    ],
  },
  {
    id: 'entrepreneur',
    label: 'Entrepreneur',
    starterPrompts: [
      'How can I pitch my startup idea in Network to Net Worth?',
      'How do I connect with builders in other cities?',
      'How do International Youth Summit delegations work?',
    ],
  },
];

function FormattedBotText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return null;

        const cleanBold = (str: string) => {
          const segments = str.split(/(\*\*[^*]+\*\*)/g);
          return segments.map((seg, i) =>
            seg.startsWith('**') && seg.endsWith('**') ? (
              <strong key={i} className="font-semibold text-[#0F172A]">
                {seg.slice(2, -2)}
              </strong>
            ) : (
              <span key={i}>{seg}</span>
            )
          );
        };

        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1 w-1 rounded-full bg-[#1D4ED8] shrink-0" aria-hidden="true" />
              <span>{cleanBold(line.slice(2))}</span>
            </div>
          );
        }

        return <p key={idx}>{cleanBold(line)}</p>;
      })}
    </div>
  );
}

export function SupportBotDrawer({
  open,
  initialPrompt,
  onOpenChange,
  onOpenIntake,
}: SupportBotDrawerProps) {
  const [audienceRole, setAudienceRole] = useState<ActionMode>('student');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Welcome to InteractUp. Ask me about our Connect Circles, Campus Chapters, 3-day Immersions, Brand Partnerships, or Fellowships—and I will point you to the exact pathway.',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [streaming, setStreaming] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastInitialPromptRef = useRef<string>('');

  const currentRoleMeta =
    AUDIENCE_ROLES.find((r) => r.id === audienceRole) ?? AUDIENCE_ROLES[0];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  const sendMessage = async (rawPrompt: string) => {
    const text = rawPrompt.trim();
    if (!text || streaming) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const botId = `m-${Date.now() + 1}`;
    const placeholderBot: ChatMessage = {
      id: botId,
      role: 'model',
      text: '',
    };

    const historySnapshot = messages
      .filter((m) => m.id !== 'welcome' && !m.isError && m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg, placeholderBot]);
    setInputValue('');
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          audience: currentRoleMeta.label,
          history: historySnapshot,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const rawErr = await response.text().catch(() => '');
        let serverError = '';
        try {
          const parsed = JSON.parse(rawErr) as { error?: string };
          serverError = parsed.error || '';
        } catch {
          // Non-JSON response body (for example 404 or 504 gateway response)
        }
        throw new Error(
          serverError ||
            (response.status === 404
              ? 'AI Guide API route (/api/assistant/chat) was not found (HTTP 404).'
              : `InteractUp AI Guide returned HTTP ${response.status}. Check /api/health and GEMINI_API_KEY in Environment Variables.`)
        );
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming response unavailable.');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          const payload = JSON.parse(jsonStr) as {
            delta?: string;
            error?: string;
            done?: boolean;
          };
          if (payload.error) {
            throw new Error(payload.error);
          }
          if (payload.delta) {
            accumulated += payload.delta;
            setMessages((prev) =>
              prev.map((m) => (m.id === botId ? { ...m, text: accumulated } : m))
            );
          }
        }
      }

      if (!accumulated.trim()) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId
              ? {
                  ...m,
                  text: 'Please clarify what you would like to know about InteractUp programs, chapters, or partnerships.',
                }
              : m
          )
        );
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId && !m.text
              ? { ...m, text: 'Response paused.' }
              : m
          )
        );
      } else {
        const errMsg =
          err instanceof Error ? err.message : 'Something went wrong reaching the AI Guide.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId ? { ...m, text: errMsg, isError: true } : m
          )
        );
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  useEffect(() => {
    if (open && initialPrompt && initialPrompt !== lastInitialPromptRef.current) {
      lastInitialPromptRef.current = initialPrompt;
      void sendMessage(initialPrompt);
    }
  }, [open, initialPrompt]);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const resetChat = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: 'Conversation reset. Ask anything about InteractUp chapters, Connect Circles, campus immersions, or partner programs.',
      },
    ]);
  };

  return (
    <>
      {/* Unobtrusive Floating Launcher (no pulsing dots, compliant height) */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open InteractUp AI Guide & Support Assistant"
          className="fixed right-5 bottom-5 z-40 inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-[#0F172A] px-4 text-xs font-semibold text-white shadow-lg transition-colors duration-150 hover:bg-[#1D4ED8] hover:border-[#1D4ED8] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
        >
          <MessageSquareText className="h-4 w-4 text-amber-400 shrink-0" />
          <span>Ask InteractUp Guide</span>
        </button>
      )}

      {/* Interactive Support & Navigator Drawer */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-bot-title"
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50"
        >
          <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#0F172A] px-5 py-4 text-white">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1D4ED8] shrink-0">
                  <Compass className="h-4 w-4 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 id="support-bot-title" className="font-display text-base font-bold truncate">
                    InteractUp AI Guide
                  </h2>
                  <p className="text-xs text-slate-300 truncate">
                    Programs, Chapters &amp; Partnership Support
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={resetChat}
                  aria-label="Reset chat conversation"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close InteractUp AI Guide"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Audience Context Switcher */}
            <div className="border-b border-slate-200 bg-[#F8F9FA] px-4 py-3">
              <p className="text-[11px] font-semibold text-slate-500">I am exploring as a:</p>
              <div className="mt-2 grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                {AUDIENCE_ROLES.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setAudienceRole(role.id)}
                    className={`rounded-md py-1.5 text-[11px] font-semibold transition-colors truncate px-1 cursor-pointer ${
                      audienceRole === role.id
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {role.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Feed */}
            <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-[#0F172A] text-white'
                        : msg.isError
                        ? 'border border-red-200 bg-red-50 text-red-900'
                        : 'border border-slate-200 bg-[#F8F9FA] text-slate-800'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="text-sm leading-relaxed">{msg.text}</p>
                    ) : msg.text ? (
                      <FormattedBotText text={msg.text} />
                    ) : (
                      <p className="text-xs font-medium text-slate-500">Drafting guidance...</p>
                    )}
                  </div>
                </div>
              ))}

              {/* Contextual Quick Questions */}
              {messages.length <= 2 && !streaming && (
                <div className="pt-2">
                  <p className="text-xs font-semibold text-slate-500">
                    Suggested questions for {currentRoleMeta.label}s:
                  </p>
                  <div className="mt-2 space-y-2">
                    {currentRoleMeta.starterPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] cursor-pointer"
                      >
                        <span>{prompt}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Handoff Bar + Composer */}
            <div className="border-t border-slate-200 bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenIntake(audienceRole, `Guided via AI Support (${currentRoleMeta.label})`);
                  }}
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Ready to apply? Open {currentRoleMeta.label} Form
                </button>
                <a
                  href="#network"
                  onClick={() => onOpenChange(false)}
                  className="text-xs font-medium text-slate-600 hover:text-[#0F172A]"
                >
                  Jump to 3D Map
                </a>
              </div>

              <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={`Ask about ${currentRoleMeta.label.toLowerCase()} opportunities...`}
                  aria-label="Ask InteractUp AI Guide"
                  className="h-11 flex-1 rounded-xl border border-slate-300 bg-[#F8F9FA] px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                />
                {streaming ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    aria-label="Stop generating"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 shrink-0 cursor-pointer"
                  >
                    <Square className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!inputValue.trim()}
                    aria-label="Send question"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F172A] text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-40 shrink-0 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
