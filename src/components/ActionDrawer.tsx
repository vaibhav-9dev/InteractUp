import { CheckCircle2, Loader2, Mail, MailCheck, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { PublicSubmissionReceipt } from '../types/records';

export type ActionMode = 'student' | 'college' | 'partner' | 'entrepreneur';

interface ActionDrawerProps {
  open: boolean;
  initialMode: ActionMode;
  initialContext?: string;
  onClose: () => void;
}

const RECEIPT_STORAGE_KEY = 'interactup_receipts_v2';

const MODE_META: Record<
  ActionMode,
  { label: string; title: string; orgLabel: string; orgPlaceholder: string }
> = {
  student: {
    label: 'Student / Young Pro',
    title: 'Join InteractUp Youth Network',
    orgLabel: 'College or Company',
    orgPlaceholder: 'e.g. Delhi University / Associate Consultant',
  },
  college: {
    label: 'College / Institution',
    title: 'Launch an Official Campus Chapter',
    orgLabel: 'Institution Name',
    orgPlaceholder: 'e.g. National Institute of Technology',
  },
  partner: {
    label: 'Brand / Corporate',
    title: 'Propose a Brand or Hiring Partnership',
    orgLabel: 'Company / Brand Name',
    orgPlaceholder: 'e.g. Acme FinTech India',
  },
  entrepreneur: {
    label: 'Entrepreneur / Builder',
    title: 'Join Entrepreneurship & Venture Cohort',
    orgLabel: 'Venture or Initiative Name',
    orgPlaceholder: 'e.g. CivicPulse Builders',
  },
};

export function ActionDrawer({
  open,
  initialMode,
  initialContext,
  onClose,
}: ActionDrawerProps) {
  const [mode, setMode] = useState<ActionMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [city, setCity] = useState('New Delhi & NCR');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState<PublicSubmissionReceipt | null>(null);
  const [recentReceipts, setRecentReceipts] = useState<PublicSubmissionReceipt[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECEIPT_STORAGE_KEY);
      if (raw) {
        setRecentReceipts(JSON.parse(raw) as PublicSubmissionReceipt[]);
      }
    } catch {
      // Ignore storage read issues
    }
  }, []);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setNotes(initialContext || '');
      setError('');
      setSubmittedReceipt(null);
      setIsSubmitting(false);
    }
  }, [open, initialMode, initialContext]);

  if (!open) return null;

  const meta = MODE_META[mode];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedOrg = organization.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (trimmedOrg.length < 2) {
      setError(`Please enter your ${meta.orgLabel.toLowerCase()}.`);
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          fullName: trimmedName,
          email: trimmedEmail,
          organization: trimmedOrg,
          city: city.trim() || 'New Delhi & NCR',
          notes: notes.trim(),
        }),
      });

      const data = (await res.json()) as {
        receipt?: PublicSubmissionReceipt;
        error?: string;
      };

      if (!res.ok || !data.receipt) {
        setError(data.error || 'Unable to submit application right now. Please try again.');
        return;
      }

      const nextList = [data.receipt, ...recentReceipts].slice(0, 5);
      setRecentReceipts(nextList);
      try {
        localStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(nextList));
      } catch {
        // Ignore storage quota issues
      }

      setSubmittedReceipt(data.receipt);
      setFullName('');
      setEmail('');
      setOrganization('');
    } catch {
      setError('Network error while connecting to the InteractUp Intake Desk. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const removeReceipt = (id: string) => {
    const nextList = recentReceipts.filter((item) => item.id !== id);
    setRecentReceipts(nextList);
    try {
      localStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore storage errors
    }
  };

  const formatDate = (iso: string) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-drawer-title"
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/60"
    >
      <div className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-xs font-medium text-[#1D4ED8]">InteractUp Intake Desk</p>
            <h2 id="action-drawer-title" className="font-display text-xl font-bold text-[#0F172A]">
              {meta.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application drawer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 p-6">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1">
            {(Object.keys(MODE_META) as ActionMode[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                  setSubmittedReceipt(null);
                  setError('');
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === key
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {MODE_META[key].label}
              </button>
            ))}
          </div>

          {submittedReceipt ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-display text-lg font-bold text-slate-900">
                    Application Recorded · {submittedReceipt.id}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    Thank you, {submittedReceipt.fullName}. Your {MODE_META[submittedReceipt.mode].label} brief for{' '}
                    <span className="font-semibold">{submittedReceipt.organization}</span> has been logged into InteractUp&apos;s central Service Records desk.
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  {submittedReceipt.mailStatus === 'sent' ? (
                    <>
                      <MailCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Confirmation Email Dispatched</span>
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>
                        {submittedReceipt.mailStatus === 'awaiting_smtp_config'
                          ? 'Queued in Service Mail Desk'
                          : 'Application Saved · Email Retry Queued'}
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1 text-slate-600">
                  {submittedReceipt.mailStatus === 'sent'
                    ? `A confirmation copy was sent to ${submittedReceipt.email}.`
                    : `Your application (${submittedReceipt.id}) is stored centrally. Mail dispatch to ${submittedReceipt.email} will complete once the organizer configures SMTP credentials.`}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setSubmittedReceipt(null)}
                  className="h-10 rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] cursor-pointer"
                >
                  Submit Another Brief
                </button>
                <a
                  href="https://www.interactup.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Visit interactup.in
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
                >
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="iu-fullname" className="block text-xs font-semibold text-slate-800">
                  Full Name
                </label>
                <input
                  id="iu-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div>
                <label htmlFor="iu-email" className="block text-xs font-semibold text-slate-800">
                  Email Address (confirmation will be sent here)
                </label>
                <input
                  id="iu-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@institution.edu.in"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="iu-org" className="block text-xs font-semibold text-slate-800">
                    {meta.orgLabel}
                  </label>
                  <input
                    id="iu-org"
                    type="text"
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder={meta.orgPlaceholder}
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>

                <div>
                  <label htmlFor="iu-city" className="block text-xs font-semibold text-slate-800">
                    Preferred Chapter Hub
                  </label>
                  <select
                    id="iu-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  >
                    <option value="New Delhi & NCR">New Delhi &amp; NCR</option>
                    <option value="Mumbai">Mumbai</option>
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Pune">Pune</option>
                    <option value="Jaipur">Jaipur</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Global Youth Bridge">Global Youth Bridge</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="iu-notes" className="block text-xs font-semibold text-slate-800">
                  Focus Area / Program Brief
                </label>
                <textarea
                  id="iu-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share the program, campus chapter timeline, or partnership goal..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Recording &amp; Sending Confirmation...
                  </>
                ) : (
                  'Submit Application Brief'
                )}
              </button>
            </form>
          )}

          {recentReceipts.length > 0 && (
            <div className="border-t border-slate-200 pt-5">
              <p className="text-xs font-semibold text-slate-800">
                Your Recent Receipts ({recentReceipts.length})
              </p>
              <div className="mt-3 space-y-2.5">
                {recentReceipts.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8F9FA] p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-[#1D4ED8]">
                        {entry.id} · {formatDate(entry.submittedAt)}
                      </p>
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {entry.organization}
                      </p>
                      <p className="truncate text-xs text-slate-600">
                        {entry.fullName} · {entry.city} · Mail:{' '}
                        {entry.mailStatus === 'sent'
                          ? 'Sent'
                          : entry.mailStatus === 'awaiting_smtp_config'
                          ? 'Queued'
                          : 'Retry needed'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeReceipt(entry.id)}
                      aria-label={`Remove local receipt ${entry.id}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-slate-700 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
