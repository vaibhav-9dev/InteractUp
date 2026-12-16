import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Inbox,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  MailCheck,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  APPLICATION_MODE_LABELS,
  RECORD_STATUSES,
  type ApplicationMode,
  type MailDeliveryStatus,
  type MailServiceHealth,
  type OpsAuthStatus,
  type RecordStatus,
  type ServiceRecord,
} from './types/records';

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export default function RecordsApp() {
  // Session Bearer token kept strictly in React memory (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<OpsAuthStatus['mode'] | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [records, setRecords] = useState<ServiceRecord[]>([]);
  const [mailHealth, setMailHealth] = useState<MailServiceHealth | null>(null);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | ApplicationMode>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RecordStatus>('all');
  const [mailFilter, setMailFilter] = useState<'all' | MailDeliveryStatus>('all');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<RecordStatus>('New');
  const [draftLead, setDraftLead] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [savingRecord, setSavingRecord] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [followupSubject, setFollowupSubject] = useState('');
  const [followupBody, setFollowupBody] = useState('');
  const [sendingMail, setSendingMail] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [showMailPanel, setShowMailPanel] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [retryingAll, setRetryingAll] = useState(false);

  const checkAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/ops/auth/status');
      const data = (await res.json()) as OpsAuthStatus;
      setAuthMode(data.mode);
    } catch {
      setAuthError('Unable to reach the InteractUp Operations server.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  const fetchRecords = useCallback(
    async (tokenOverride?: string) => {
      const activeToken = tokenOverride ?? authToken;
      if (!activeToken) return;
      setRecordsLoading(true);
      setRecordsError('');
      try {
        const res = await fetch('/api/ops/records', {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (res.status === 401) {
          setAuthToken(null);
          setAuthError('Session expired. Please sign in again.');
          return;
        }
        const data = (await res.json()) as {
          records?: ServiceRecord[];
          mailHealth?: MailServiceHealth;
          error?: string;
        };
        if (!res.ok) {
          setRecordsError(data.error || 'Failed to load service records.');
          return;
        }
        const list = data.records || [];
        setRecords(list);
        if (data.mailHealth) setMailHealth(data.mailHealth);
        setSelectedId((prev) => {
          if (prev && list.some((r) => r.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      } catch {
        setRecordsError('Network error loading service records.');
      } finally {
        setRecordsLoading(false);
      }
    },
    [authToken]
  );

  useEffect(() => {
    if (authToken) {
      fetchRecords(authToken);
    }
  }, [authToken, fetchRecords]);

  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedId) || null,
    [records, selectedId]
  );

  useEffect(() => {
    if (selectedRecord) {
      setDraftStatus(selectedRecord.status);
      setDraftLead(selectedRecord.assignedLead);
      setDraftNotes(selectedRecord.coordinatorNotes);
      setFollowupSubject(
        `InteractUp Follow-Up [${selectedRecord.id}] — ${selectedRecord.organization}`
      );
      setFollowupBody('');
      setConfirmDeleteId(null);
      setActionFeedback(null);
    }
  }, [selectedRecord?.id]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError('');

    if (authMode === 'needs_setup') {
      if (passcodeInput.trim().length < 8) {
        setAuthError('Choose a passcode of at least 8 characters.');
        return;
      }
      if (passcodeInput.trim() !== confirmPasscodeInput.trim()) {
        setAuthError('Passcodes do not match.');
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      const endpoint =
        authMode === 'needs_setup' ? '/api/ops/auth/setup' : '/api/ops/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setAuthToken(data.token);
      setAuthMode('claimed_passcode');
    } catch {
      setAuthError('Network error while authenticating.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveRecord = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken || !selectedRecord || savingRecord) return;
    setSavingRecord(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/ops/records/${encodeURIComponent(selectedRecord.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          status: draftStatus,
          assignedLead: draftLead,
          coordinatorNotes: draftNotes,
        }),
      });
      const data = (await res.json()) as { record?: ServiceRecord; error?: string };
      if (!res.ok || !data.record) {
        setActionFeedback({
          type: 'error',
          text: data.error || 'Could not update service record.',
        });
        return;
      }
      setRecords((prev) => prev.map((r) => (r.id === data.record!.id ? data.record! : r)));
      setActionFeedback({ type: 'success', text: 'Service record saved.' });
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error while saving record.' });
    } finally {
      setSavingRecord(false);
    }
  };

  const handleSendRecordMail = async (kind: 'submission_confirmation' | 'coordinator_followup') => {
    if (!authToken || !selectedRecord || sendingMail) return;
    if (kind === 'coordinator_followup' && followupBody.trim().length < 5) {
      setActionFeedback({
        type: 'error',
        text: 'Write a short follow-up message before sending.',
      });
      return;
    }

    setSendingMail(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/ops/records/${encodeURIComponent(selectedRecord.id)}/mail`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          kind,
          subject: kind === 'coordinator_followup' ? followupSubject : undefined,
          message: kind === 'coordinator_followup' ? followupBody : undefined,
        }),
      });
      const data = (await res.json()) as {
        record?: ServiceRecord;
        mailLog?: { status: MailDeliveryStatus; error: string | null };
        error?: string;
      };
      if (!res.ok || !data.record) {
        setActionFeedback({ type: 'error', text: data.error || 'Failed to dispatch email.' });
        return;
      }
      setRecords((prev) => prev.map((r) => (r.id === data.record!.id ? data.record! : r)));
      if (data.mailLog?.status === 'sent') {
        if (kind === 'coordinator_followup') setFollowupBody('');
        setActionFeedback({
          type: 'success',
          text: `Email dispatched cleanly to ${selectedRecord.email}.`,
        });
      } else {
        setActionFeedback({
          type: 'error',
          text:
            data.mailLog?.error ||
            'Mail queued — configure SMTP_HOST, SMTP_USER, and SMTP_PASS in Settings > Secrets.',
        });
      }
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error during mail dispatch.' });
    } finally {
      setSendingMail(false);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/ops/records/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        setActionFeedback({ type: 'error', text: 'Could not delete record.' });
        return;
      }
      setRecords((prev) => {
        const next = prev.filter((r) => r.id !== id);
        if (selectedId === id) {
          setSelectedId(next[0]?.id ?? null);
        }
        return next;
      });
      setConfirmDeleteId(null);
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error deleting record.' });
    }
  };

  const handleRetryAllPending = async () => {
    if (!authToken || retryingAll) return;
    setRetryingAll(true);
    try {
      const res = await fetch('/api/ops/mail/retry-pending', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as {
        attempted?: number;
        sentCount?: number;
        failedCount?: number;
        error?: string;
      };
      await fetchRecords();
      setActionFeedback({
        type: (data.sentCount ?? 0) > 0 ? 'success' : 'error',
        text: `Retried ${data.attempted ?? 0} pending record(s): ${data.sentCount ?? 0} sent, ${
          data.failedCount ?? 0
        } still queued/failed.`,
      });
    } catch {
      setActionFeedback({ type: 'error', text: 'Unable to retry pending emails.' });
    } finally {
      setRetryingAll(false);
    }
  };

  const handleTestSmtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken || testingSmtp) return;
    setTestingSmtp(true);
    setActionFeedback(null);
    try {
      const res = await fetch('/api/ops/mail/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ email: testEmailAddress.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; messageId?: string; error?: string };
      if (!res.ok) {
        setActionFeedback({ type: 'error', text: data.error || 'SMTP test failed.' });
        return;
      }
      setActionFeedback({
        type: 'success',
        text: `Test email sent to ${testEmailAddress.trim()} (${data.messageId || 'delivered'}).`,
      });
      setTestEmailAddress('');
    } catch {
      setActionFeedback({ type: 'error', text: 'Network error testing SMTP connection.' });
    } finally {
      setTestingSmtp(false);
    }
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (modeFilter !== 'all' && rec.mode !== modeFilter) return false;
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      if (mailFilter !== 'all' && rec.mailStatus !== mailFilter) return false;
      if (!q) return true;
      return (
        rec.id.toLowerCase().includes(q) ||
        rec.fullName.toLowerCase().includes(q) ||
        rec.email.toLowerCase().includes(q) ||
        rec.organization.toLowerCase().includes(q) ||
        rec.city.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, modeFilter, statusFilter, mailFilter]);

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'SubmittedAt',
      'Pathway',
      'FullName',
      'Email',
      'Organization',
      'City',
      'Stage',
      'AssignedLead',
      'MailStatus',
      'FocusBrief',
      'CoordinatorNotes',
    ];
    const rows = filteredRecords.map((r) =>
      [
        r.id,
        r.submittedAt,
        APPLICATION_MODE_LABELS[r.mode],
        r.fullName,
        r.email,
        r.organization,
        r.city,
        r.status,
        r.assignedLead,
        r.mailStatus,
        r.notes,
        r.coordinatorNotes,
      ]
        .map((cell) => escapeCsvCell(String(cell ?? '')))
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interactup-service-records-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = useMemo(() => {
    const total = records.length;
    const activeReview = records.filter(
      (r) => r.status === 'New' || r.status === 'In Review'
    ).length;
    const emailsSent = records.filter((r) => r.mailStatus === 'sent').length;
    const mailAttention = records.filter((r) => r.mailStatus !== 'sent').length;
    return { total, activeReview, emailsSent, mailAttention };
  }, [records]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FA] px-4">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
          <Loader2 className="h-5 w-5 animate-spin text-[#1D4ED8]" />
          Loading InteractUp Service Records Desk...
        </div>
      </div>
    );
  }

  if (!authToken) {
    const isSetup = authMode === 'needs_setup';
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0F172A] px-4 py-12 text-white">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1D4ED8] text-white font-display font-bold">
                IU
              </div>
              <div>
                <p className="font-display text-base font-bold text-white">InteractUp Ops</p>
                <p className="text-xs text-slate-400">Standalone Service Records Desk</p>
              </div>
            </div>
            <ShieldCheck className="h-5 w-5 text-amber-400" />
          </div>

          <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-white">
            {isSetup ? 'Set Operations Passcode' : 'Sign In to Service Records'}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {isSetup
              ? 'Create the coordinator passcode for this standalone records portal. You can also override it anytime with OPS_ADMIN_PASSCODE in Settings > Secrets.'
              : 'Enter the coordinator passcode to inspect submitted applications, update stages, and manage automated email delivery.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {authError && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/40 bg-red-950/60 px-4 py-3 text-xs font-medium text-red-200"
              >
                {authError}
              </div>
            )}

            <div>
              <label htmlFor="ops-passcode" className="block text-xs font-semibold text-slate-200">
                Operations Passcode
              </label>
              <div className="relative mt-1.5">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="ops-passcode"
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder={isSetup ? 'Minimum 8 characters' : 'Enter operations passcode'}
                  className="h-11 w-full rounded-lg border border-slate-700 bg-slate-950 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>

            {isSetup && (
              <div>
                <label
                  htmlFor="ops-passcode-confirm"
                  className="block text-xs font-semibold text-slate-200"
                >
                  Confirm Passcode
                </label>
                <input
                  id="ops-passcode-confirm"
                  type="password"
                  required
                  value={confirmPasscodeInput}
                  onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                  placeholder="Repeat operations passcode"
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-60 cursor-pointer"
            >
              {authSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : isSetup ? (
                'Save Passcode & Open Records'
              ) : (
                'Open Service Records'
              )}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
            <span>Separate Portal · /records</span>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
            >
              Public Website
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A]">
      {/* Standalone Operations Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F172A] font-display text-sm font-bold text-white">
              IU
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-[#0F172A]">
                InteractUp Service Records &amp; Mail Desk
              </h1>
              <p className="text-xs text-slate-600">
                Dedicated application maintenance website · Separated from public interactup.in
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowMailPanel((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                mailHealth?.configured
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              {mailHealth?.configured ? 'SMTP Mail Active' : 'Setup SMTP Mail'}
            </button>

            <button
              type="button"
              onClick={() => fetchRecords()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${recordsLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRecords.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => setAuthToken(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Mail Configuration & Diagnostics Drawer */}
        {showMailPanel && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  Transactional Mail Service Status
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  {mailHealth?.configured
                    ? `Active via ${mailHealth.host}:${mailHealth.port} (From: ${mailHealth.fromAddress}, Admin copy: ${mailHealth.adminNotifyEmail || 'None'})`
                    : 'Add SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, and ADMIN_NOTIFY_EMAIL in Settings > Secrets to dispatch real confirmation emails automatically.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRetryAllPending}
                disabled={retryingAll || kpis.mailAttention === 0}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                {retryingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Retry Pending Emails ({kpis.mailAttention})
              </button>
            </div>

            <form
              onSubmit={handleTestSmtp}
              className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4"
            >
              <input
                type="email"
                required
                value={testEmailAddress}
                onChange={(e) => setTestEmailAddress(e.target.value)}
                placeholder="Send test dispatch to email..."
                className="h-9 w-full max-w-xs rounded-lg border border-slate-300 px-3 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="submit"
                disabled={testingSmtp}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                {testingSmtp ? 'Testing...' : 'Send Test Email'}
              </button>
            </form>
          </section>
        )}

        {/* KPI Ledger */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-600">Total Collected Applications</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
              {kpis.total}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-600">Awaiting Review / Active</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
              {kpis.activeReview}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-600">Confirmation Emails Sent</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {kpis.emailsSent}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-600">Mail Queued / Needs Retry</p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
              {kpis.mailAttention}
            </p>
          </div>
        </section>

        {recordsError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {recordsError}
          </div>
        )}

        {/* Filter Bar */}
        <section className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, applicant, email, organization, city..."
              className="h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by pathway"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as 'all' | ApplicationMode)}
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
          >
            <option value="all">All Pathways</option>
            {(Object.keys(APPLICATION_MODE_LABELS) as ApplicationMode[]).map((m) => (
              <option key={m} value={m}>
                {APPLICATION_MODE_LABELS[m]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by workflow status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | RecordStatus)}
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
          >
            <option value="all">All Stages</option>
            {RECORD_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by mail delivery status"
            value={mailFilter}
            onChange={(e) => setMailFilter(e.target.value as 'all' | MailDeliveryStatus)}
            className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
          >
            <option value="all">All Mail States</option>
            <option value="sent">Email Sent</option>
            <option value="awaiting_smtp_config">Queued (SMTP Pending)</option>
            <option value="failed">Delivery Failed</option>
          </select>
        </section>

        {/* Master-Detail Service Records Workspace */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Service Records Ledger */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                <h2 className="font-display text-sm font-bold text-[#0F172A]">
                  Collected Records ({filteredRecords.length})
                </h2>
                <span className="text-xs text-slate-500">Newest first</span>
              </div>

              {filteredRecords.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <Inbox className="h-10 w-10 text-slate-300" />
                  <p className="mt-3 font-display text-base font-semibold text-slate-800">
                    No Service Records Found
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-600">
                    Applications submitted from the public InteractUp website appear here immediately with their mail dispatch status.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredRecords.map((rec) => {
                    const active = rec.id === selectedRecord?.id;
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => setSelectedId(rec.id)}
                        className={`flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors cursor-pointer ${
                          active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#1D4ED8]">
                              {rec.id}
                            </span>
                            <span className="text-xs text-slate-500">
                              {APPLICATION_MODE_LABELS[rec.mode]}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-[#0F172A]">
                            {rec.organization}
                          </p>
                          <p className="truncate text-xs text-slate-600">
                            {rec.fullName} · {rec.email} · {rec.city}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                            {rec.status}
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              rec.mailStatus === 'sent'
                                ? 'text-emerald-700'
                                : rec.mailStatus === 'failed'
                                ? 'text-red-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {rec.mailStatus === 'sent'
                              ? 'Mail Sent'
                              : rec.mailStatus === 'failed'
                              ? 'Mail Failed'
                              : 'Mail Queued'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Record Maintenance & Mail Audit Inspector */}
          <div className="lg:col-span-5">
            {selectedRecord ? (
              <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#1D4ED8]">
                      {selectedRecord.id} · Submitted {formatTimestamp(selectedRecord.submittedAt)}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[#0F172A]">
                      {selectedRecord.organization}
                    </h2>
                    <p className="text-xs text-slate-600">
                      {selectedRecord.fullName} · {selectedRecord.email}
                    </p>
                  </div>

                  {confirmDeleteId === selectedRecord.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord(selectedRecord.id)}
                        className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selectedRecord.id)}
                      aria-label={`Delete record ${selectedRecord.id}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {actionFeedback && (
                  <div
                    role="status"
                    className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                      actionFeedback.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {actionFeedback.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <span>{actionFeedback.text}</span>
                  </div>
                )}

                <div className="rounded-xl border border-slate-200 bg-[#F8F9FA] p-3.5 text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">
                    {APPLICATION_MODE_LABELS[selectedRecord.mode]} · {selectedRecord.city}
                  </p>
                  <p className="mt-1 whitespace-pre-line">
                    {selectedRecord.notes || 'No extra program notes provided by applicant.'}
                  </p>
                </div>

                {/* Record Workflow Update Form */}
                <form onSubmit={handleSaveRecord} className="space-y-3 border-b border-slate-200 pb-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="rec-stage" className="block text-xs font-semibold text-slate-800">
                        Workflow Stage
                      </label>
                      <select
                        id="rec-stage"
                        value={draftStatus}
                        onChange={(e) => setDraftStatus(e.target.value as RecordStatus)}
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900"
                      >
                        {RECORD_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="rec-lead" className="block text-xs font-semibold text-slate-800">
                        Assigned Lead
                      </label>
                      <input
                        id="rec-lead"
                        type="text"
                        value={draftLead}
                        onChange={(e) => setDraftLead(e.target.value)}
                        placeholder="e.g. Delhi Chapter Lead"
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-xs text-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="rec-notes" className="block text-xs font-semibold text-slate-800">
                      Coordinator Notes
                    </label>
                    <textarea
                      id="rec-notes"
                      rows={2}
                      value={draftNotes}
                      onChange={(e) => setDraftNotes(e.target.value)}
                      placeholder="Track call outcomes, MOU links, or onboarding milestones..."
                      className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-xs text-slate-900"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingRecord}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer"
                  >
                    {savingRecord ? 'Saving Changes...' : 'Save Service Record'}
                  </button>
                </form>

                {/* Direct Mail Actions + Delivery Audit Trail */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">
                      Mail Service &amp; Follow-Up
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleSendRecordMail('submission_confirmation')}
                      disabled={sendingMail}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <MailCheck className="h-3.5 w-3.5 text-[#1D4ED8]" />
                      Resend Confirmation
                    </button>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                    <input
                      type="text"
                      value={followupSubject}
                      onChange={(e) => setFollowupSubject(e.target.value)}
                      placeholder="Email subject"
                      className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
                    />
                    <textarea
                      rows={2}
                      value={followupBody}
                      onChange={(e) => setFollowupBody(e.target.value)}
                      placeholder={`Write a direct coordinator reply to ${selectedRecord.email}...`}
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendRecordMail('coordinator_followup')}
                      disabled={sendingMail}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sendingMail ? 'Sending...' : 'Send Follow-Up Email'}
                    </button>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Delivery Audit Trail ({selectedRecord.mailLogs.length})
                    </p>
                    <div className="mt-2 space-y-2">
                      {selectedRecord.mailLogs.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-lg border border-slate-200 bg-white p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-slate-800">
                              {log.id}
                            </span>
                            <span
                              className={`font-semibold ${
                                log.status === 'sent'
                                  ? 'text-emerald-700'
                                  : log.status === 'failed'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {log.status === 'sent'
                                ? 'Sent'
                                : log.status === 'failed'
                                ? 'Failed'
                                : 'Queued (SMTP Pending)'}
                            </span>
                          </div>
                          <p className="mt-1 font-medium text-slate-900">{log.subject}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            To: {log.recipient} · {formatTimestamp(log.createdAt)}
                          </p>
                          {log.error && (
                            <p className="mt-1 text-[11px] text-amber-800">{log.error}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[280px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                Select an application record on the left to update its stage, coordinator notes, or email confirmations.
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
