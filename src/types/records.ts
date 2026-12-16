export type ApplicationMode = 'student' | 'college' | 'partner' | 'entrepreneur';

export type RecordStatus = 'New' | 'In Review' | 'Approved' | 'Scheduled' | 'Archived';

export type MailDeliveryStatus = 'sent' | 'awaiting_smtp_config' | 'failed';

export interface MailLogEntry {
  id: string;
  kind: 'submission_confirmation' | 'coordinator_followup' | 'test_dispatch';
  recipient: string;
  adminRecipient: string | null;
  subject: string;
  previewText: string;
  status: MailDeliveryStatus;
  messageId: string | null;
  error: string | null;
  createdAt: string;
}

export interface ServiceRecord {
  id: string;
  mode: ApplicationMode;
  fullName: string;
  email: string;
  organization: string;
  city: string;
  notes: string;
  status: RecordStatus;
  coordinatorNotes: string;
  assignedLead: string;
  mailStatus: MailDeliveryStatus;
  mailLastAttemptAt: string;
  mailMessageId: string | null;
  mailError: string | null;
  mailLogs: MailLogEntry[];
  submittedAt: string;
  updatedAt: string;
  sourcePath: string;
}

export interface CreateApplicationPayload {
  mode: ApplicationMode;
  fullName: string;
  email: string;
  organization: string;
  city: string;
  notes: string;
}

export interface PublicSubmissionReceipt {
  id: string;
  mode: ApplicationMode;
  fullName: string;
  email: string;
  organization: string;
  city: string;
  notes: string;
  status: RecordStatus;
  mailStatus: MailDeliveryStatus;
  mailMessageId: string | null;
  mailError: string | null;
  submittedAt: string;
}

export interface MailServiceHealth {
  configured: boolean;
  host: string | null;
  port: number;
  fromAddress: string | null;
  adminNotifyEmail: string | null;
}

export interface OpsAuthStatus {
  mode: 'env_passcode' | 'claimed_passcode' | 'needs_setup';
  authenticated: boolean;
}

export const APPLICATION_MODE_LABELS: Record<ApplicationMode, string> = {
  student: 'Student / Young Pro',
  college: 'College / Institution',
  partner: 'Brand / Corporate',
  entrepreneur: 'Entrepreneur / Builder',
};

export const RECORD_STATUSES: RecordStatus[] = [
  'New',
  'In Review',
  'Approved',
  'Scheduled',
  'Archived',
];
