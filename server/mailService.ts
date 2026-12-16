import crypto from 'crypto';
import nodemailer from 'nodemailer';
import {
  APPLICATION_MODE_LABELS,
  type MailLogEntry,
  type MailServiceHealth,
  type ServiceRecord,
} from '../src/types/records.ts';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || '';
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';
  const fromAddress = process.env.MAIL_FROM?.trim() || user || '';
  const adminNotifyEmail = process.env.ADMIN_NOTIFY_EMAIL?.trim() || user || '';

  return {
    configured: Boolean(host && user && pass),
    host,
    port,
    user,
    pass,
    fromAddress,
    adminNotifyEmail,
  };
}

export function getMailServiceHealth(): MailServiceHealth {
  const cfg = getSmtpConfig();
  return {
    configured: cfg.configured,
    host: cfg.configured ? cfg.host : null,
    port: cfg.port,
    fromAddress: cfg.configured ? cfg.fromAddress : null,
    adminNotifyEmail: cfg.adminNotifyEmail || null,
  };
}

export async function dispatchApplicationMail(
  record: ServiceRecord,
  options?: {
    kind?: MailLogEntry['kind'];
    customSubject?: string;
    customBody?: string;
  }
): Promise<MailLogEntry> {
  const cfg = getSmtpConfig();
  const kind = options?.kind ?? 'submission_confirmation';
  const modeLabel = APPLICATION_MODE_LABELS[record.mode];
  const nowIso = new Date().toISOString();

  const subject =
    options?.customSubject?.trim() ||
    `InteractUp Application Received [${record.id}] — ${modeLabel}`;

  const defaultBodyText = [
    `Hello ${record.fullName},`,
    '',
    `Thank you for connecting with InteractUp (www.interactup.in). Your ${modeLabel} application has been recorded in our central Service Records system.`,
    '',
    `Reference ID: ${record.id}`,
    `Organization / Campus: ${record.organization}`,
    `Preferred Chapter Hub: ${record.city}`,
    `Current Stage: ${record.status}`,
    record.notes ? `Focus Brief: ${record.notes}` : '',
    '',
    'Our chapter and partnerships team reviews incoming applications within 48 hours and will follow up directly on this thread.',
    '',
    'Warm regards,',
    'InteractUp Desk · www.interactup.in',
  ]
    .filter(Boolean)
    .join('\n');

  const bodyText = options?.customBody?.trim() || defaultBodyText;

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #0F172A; line-height: 1.6;">
      <div style="background: #0F172A; color: #FFFFFF; padding: 20px 24px; border-radius: 12px 12px 0 0;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #FBBF24;">InteractUp India · Service Desk</p>
        <h1 style="margin: 6px 0 0; font-size: 20px;">${escapeHtml(subject)}</h1>
      </div>
      <div style="border: 1px solid #E2E8F0; border-top: none; padding: 24px; border-radius: 0 0 12px 12px; background: #FFFFFF;">
        <p style="margin-top: 0;">Hello <strong>${escapeHtml(record.fullName)}</strong>,</p>
        <p style="white-space: pre-line;">${escapeHtml(
          options?.customBody?.trim() ||
            `Your ${modeLabel} application has been recorded in our central Service Records system.`
        )}</p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 14px 16px; margin: 18px 0;">
          <p style="margin: 0 0 6px; font-size: 13px;"><strong>Reference ID:</strong> ${escapeHtml(record.id)}</p>
          <p style="margin: 0 0 6px; font-size: 13px;"><strong>Pathway:</strong> ${escapeHtml(modeLabel)}</p>
          <p style="margin: 0 0 6px; font-size: 13px;"><strong>Organization:</strong> ${escapeHtml(record.organization)}</p>
          <p style="margin: 0 0 6px; font-size: 13px;"><strong>Chapter Hub:</strong> ${escapeHtml(record.city)}</p>
          <p style="margin: 0; font-size: 13px;"><strong>Status:</strong> ${escapeHtml(record.status)}</p>
          ${
            record.notes
              ? `<p style="margin: 8px 0 0; font-size: 13px;"><strong>Submitted Brief:</strong> ${escapeHtml(record.notes)}</p>`
              : ''
          }
        </div>
        <p style="margin-bottom: 0; font-size: 13px; color: #475569;">InteractUp · National Youth Leadership & Innovation Network</p>
      </div>
    </div>
  `;

  if (!cfg.configured) {
    return {
      id: `MAIL-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      kind,
      recipient: record.email,
      adminRecipient: cfg.adminNotifyEmail || null,
      subject,
      previewText: bodyText.slice(0, 260),
      status: 'awaiting_smtp_config',
      messageId: null,
      error:
        'Mail service awaits SMTP_HOST, SMTP_USER, and SMTP_PASS configuration in Settings > Secrets.',
      createdAt: nowIso,
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });

    const applicantInfo = await transporter.sendMail({
      from: cfg.fromAddress,
      to: record.email,
      subject,
      text: bodyText,
      html: htmlBody,
    });

    if (cfg.adminNotifyEmail && kind === 'submission_confirmation') {
      await transporter.sendMail({
        from: cfg.fromAddress,
        to: cfg.adminNotifyEmail,
        replyTo: record.email,
        subject: `[New Intake ${record.id}] ${modeLabel} — ${record.organization}`,
        text: `New InteractUp application submitted:\n\nID: ${record.id}\nName: ${record.fullName}\nEmail: ${record.email}\nPathway: ${modeLabel}\nOrganization: ${record.organization}\nChapter Hub: ${record.city}\nNotes: ${record.notes || 'None'}`,
      });
    }

    return {
      id: `MAIL-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      kind,
      recipient: record.email,
      adminRecipient: kind === 'submission_confirmation' ? cfg.adminNotifyEmail || null : null,
      subject,
      previewText: bodyText.slice(0, 260),
      status: 'sent',
      messageId: applicantInfo.messageId || null,
      error: null,
      createdAt: nowIso,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SMTP delivery error';
    return {
      id: `MAIL-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      kind,
      recipient: record.email,
      adminRecipient: cfg.adminNotifyEmail || null,
      subject,
      previewText: bodyText.slice(0, 260),
      status: 'failed',
      messageId: null,
      error: message.slice(0, 240),
      createdAt: nowIso,
    };
  }
}

export async function dispatchSmtpTestEmail(targetEmail: string): Promise<{
  ok: boolean;
  messageId?: string | null;
  error?: string;
}> {
  const cfg = getSmtpConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      error: 'Configure SMTP_HOST, SMTP_USER, and SMTP_PASS in Settings > Secrets first.',
    };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });
    const info = await transporter.sendMail({
      from: cfg.fromAddress,
      to: targetEmail,
      subject: 'InteractUp Mail Service Verification',
      text: 'This is a verification email confirming your InteractUp Operations & Application Mail Service is active.',
    });
    return { ok: true, messageId: info.messageId || null };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message.slice(0, 240) : 'SMTP test failed.',
    };
  }
}
