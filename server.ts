import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  claimFirstRunPasscode,
  deleteRecordById,
  getAuthMode,
  getRecordById,
  insertRecord,
  issueOpsToken,
  listAllRecords,
  updateRecordFields,
  verifyOpsLoginPasscode,
  verifyOpsToken,
} from './server/recordsStore.ts';
import {
  dispatchApplicationMail,
  dispatchSmtpTestEmail,
  getMailServiceHealth,
} from './server/mailService.ts';
import {
  RECORD_STATUSES,
  type ApplicationMode,
  type PublicSubmissionReceipt,
  type RecordStatus,
  type ServiceRecord,
} from './src/types/records.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_MODES: ApplicationMode[] = ['student', 'college', 'partner', 'entrepreneur'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireOpsAuth(req: Request, res: Response, next: NextFunction) {
  if (!verifyOpsToken(req.headers.authorization)) {
    res.status(401).json({ error: 'Operations sign-in required.' });
    return;
  }
  next();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const INTERACTUP_KNOWLEDGE_PROMPT = `You are the InteractUp Guide, the official AI support and ecosystem navigator for InteractUp (www.interactup.in), a registered national-level youth NGO in India.

Your role:
- Help students, young professionals, college faculty/administrators, corporate brand partners, and aspiring entrepreneurs quickly understand InteractUp and take their next concrete step.
- Be warm, structured, concise, and practical. Use short paragraphs and clear bullet points so information is scannable.
- Ground every answer in InteractUp's real ecosystem:
  1. Connect Circles & Public Speaking Labs: Weekly peer-led hybrid speaking pods (12-16 members) featuring JAM (Just-A-Minute), policy debates, storytelling, and PREP/SCQA feedback to eliminate stage fear.
  2. National Campus Immersion Summits: Multi-day (typically 3-day) in-person experiential programs in New Delhi & zonal hubs featuring live market simulations, crisis boardroom games, leadership labs, and industry visits.
  3. National Case & Innovation Leagues: Pan-India competitions like Network to Net Worth and corporate-sponsored business/product strategy challenges.
  4. Founders Office & Corporate Bridge: 8-12 week remote/hybrid fellowships and internships in strategy, community architecture, and product growth.
  5. Campus Chapters: Student-led chapters across 45+ partner campuses in 22 states (including New Delhi & NCR, Mumbai, Bengaluru, Hyderabad, Pune, Jaipur, Chennai) plus Global Youth Bridge online cohorts. Launches in ~14 days with a Faculty Coordinator MOU kit.
  6. Brand & Corporate Partnerships: Sponsored problem statements, top-5% execution-vetted hiring shortlists, jury/mentorship panels, and CSR-aligned youth summit activations.
  7. International Youth Summits: Cross-border delegations and global youth leadership forums.
- When helpful, tell users which section on the website to explore ("3D Chapter Map", "Audience Pathways", "Connect Circle Lab", "Flagship Programs", or "Partnership Studio") or suggest opening the Intake Form to apply.
- Never invent fake phone numbers, fake email addresses, or unverified pricing. Keep replies under 180 words unless asked for a detailed breakdown.`;

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(raw)) {
    return {
      status: 403,
      message:
        'Gemini API access requires a valid key configured in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message:
        'The AI service is temporarily busy. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: 'Unable to reach the InteractUp AI service right now. Please try again shortly.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Streaming Support & Navigator Bot endpoint
  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      message?: unknown;
      audience?: unknown;
      history?: unknown;
    };

    const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!userMessage || userMessage.length > 1500) {
      res.status(400).json({ error: 'Please enter a message between 1 and 1500 characters.' });
      return;
    }

    const audience =
      typeof body.audience === 'string' && body.audience.trim()
        ? body.audience.trim().slice(0, 60)
        : 'General Visitor';

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const cleanHistory: ChatTurn[] = rawHistory
      .slice(-8)
      .filter(
        (item): item is ChatTurn =>
          Boolean(item) &&
          typeof item === 'object' &&
          (item.role === 'user' || item.role === 'model') &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0
      );

    const inputSteps = [
      ...cleanHistory.map((turn) => ({
        type: turn.role === 'user' ? ('user_input' as const) : ('model_output' as const),
        content: [{ type: 'text' as const, text: turn.text.slice(0, 1500) }],
      })),
      {
        type: 'user_input' as const,
        content: [{ type: 'text' as const, text: userMessage }],
      },
    ];

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    try {
      const stream = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: inputSteps,
        system_instruction: `${INTERACTUP_KNOWLEDGE_PROMPT}\n\nCurrent visitor perspective: ${audience}. Tailor examples and recommended actions accordingly.`,
        generation_config: { thinking_level: 'low' },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.write(`data: ${JSON.stringify({ error: mapped.message })}\n\n`);
      res.end();
    }
  });

  // 2. Connect Circle AI Speaking Coach endpoint (structured JSON rubric)
  app.post('/api/coach/evaluate', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      promptTitle?: unknown;
      track?: unknown;
      framework?: unknown;
      notes?: unknown;
    };

    const promptTitle = typeof body.promptTitle === 'string' ? body.promptTitle.trim() : '';
    const track = typeof body.track === 'string' ? body.track.trim() : 'JAM Speaking';
    const framework = typeof body.framework === 'string' ? body.framework.trim() : 'PREP Method';
    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

    if (notes.length < 15 || notes.length > 2000) {
      res.status(400).json({
        error: 'Please write at least a brief 2-3 sentence outline or pitch (15+ characters) for the AI Coach to evaluate.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Prompt (${track}): "${promptTitle}"\nChosen Speaking Framework: ${framework}\nParticipant Draft:\n"""\n${notes}\n"""\n\nEvaluate this draft as a supportive, sharp InteractUp Connect Circle Senior Moderator.`,
        system_instruction:
          'You are a Senior Moderator at InteractUp Connect Circles. Give concise, encouraging, high-signal public speaking and case-pitch coaching strictly grounded in the participant draft and chosen framework.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              readinessBand: {
                type: 'string',
                description: 'Short qualitative stage readiness label such as Developing, Sharp & Clear, or Stage-Ready.',
              },
              strongestPoint: {
                type: 'string',
                description: 'One concrete sentence praising what works best in their draft.',
              },
              improvements: {
                type: 'array',
                items: { type: 'string' },
                description: 'Exactly 2 actionable, framework-specific improvements.',
              },
              openingHookRewrite: {
                type: 'string',
                description: 'A punchy 1-2 sentence spoken opening hook they can deliver aloud.',
              },
            },
            required: ['readinessBand', 'strongestPoint', 'improvements', 'openingHookRewrite'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 3. AI Partnership & Campus Blueprint Proposal Brief endpoint
  app.post('/api/blueprint/brief', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      mode?: unknown;
      orgName?: unknown;
      configSummary?: unknown;
    };

    const mode = body.mode === 'brand' ? 'brand' : 'college';
    const orgName =
      typeof body.orgName === 'string' && body.orgName.trim()
        ? body.orgName.trim().slice(0, 100)
        : mode === 'brand'
        ? 'Partner Organization'
        : 'Partner Campus';
    const configSummary =
      typeof body.configSummary === 'string' ? body.configSummary.trim().slice(0, 600) : '';

    if (!configSummary) {
      res.status(400).json({ error: 'Missing partnership configuration details.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Organization: ${orgName}\nType: ${mode === 'brand' ? 'Corporate / Brand Partner' : 'College / University'}\nSelected Configuration: ${configSummary}\n\nGenerate a practical, tailored InteractUp collaboration brief.`,
        system_instruction:
          'You are the Partnerships Director at InteractUp (registered national youth NGO in India). Produce a realistic, concrete, jargon-free execution brief tailored to the organization and configuration.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: {
                type: 'string',
                description: 'Concise title for the collaboration brief.',
              },
              executiveSummary: {
                type: 'string',
                description: '2-3 sentence plain-language summary of how InteractUp will execute this collaboration.',
              },
              milestones: {
                type: 'array',
                items: { type: 'string' },
                description: '3 concrete phased execution steps (Launch, Activation, Outcome Review).',
              },
              recommendedMetric: {
                type: 'string',
                description: 'One measurable success indicator to track.',
              },
            },
            required: ['headline', 'executiveSummary', 'milestones', 'recommendedMetric'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // 4. Public Application Intake + Automated Mail Dispatch endpoint
  app.post('/api/applications', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const rawMode = typeof body.mode === 'string' ? body.mode.trim() : '';
    const mode: ApplicationMode = VALID_MODES.includes(rawMode as ApplicationMode)
      ? (rawMode as ApplicationMode)
      : 'student';

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const organization = typeof body.organization === 'string' ? body.organization.trim() : '';
    const city =
      typeof body.city === 'string' && body.city.trim()
        ? body.city.trim().slice(0, 100)
        : 'New Delhi & NCR';
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 2000) : '';

    if (fullName.length < 2 || fullName.length > 120) {
      res.status(400).json({ error: 'Please enter your full name (2 to 120 characters).' });
      return;
    }
    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (organization.length < 2 || organization.length > 160) {
      res.status(400).json({ error: 'Please enter your institution or organization name.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const recordId = `IU-${crypto.randomInt(100000, 999999)}`;

    const draftRecord: ServiceRecord = {
      id: recordId,
      mode,
      fullName,
      email,
      organization,
      city,
      notes,
      status: 'New',
      coordinatorNotes: '',
      assignedLead: '',
      mailStatus: 'awaiting_smtp_config',
      mailLastAttemptAt: nowIso,
      mailMessageId: null,
      mailError: null,
      mailLogs: [],
      submittedAt: nowIso,
      updatedAt: nowIso,
      sourcePath: 'interactup.in/intake',
    };

    try {
      const mailLog = await dispatchApplicationMail(draftRecord, {
        kind: 'submission_confirmation',
      });

      const finalRecord: ServiceRecord = {
        ...draftRecord,
        mailStatus: mailLog.status,
        mailLastAttemptAt: mailLog.createdAt,
        mailMessageId: mailLog.messageId,
        mailError: mailLog.error,
        mailLogs: [mailLog],
      };

      await insertRecord(finalRecord);

      const receipt: PublicSubmissionReceipt = {
        id: finalRecord.id,
        mode: finalRecord.mode,
        fullName: finalRecord.fullName,
        email: finalRecord.email,
        organization: finalRecord.organization,
        city: finalRecord.city,
        notes: finalRecord.notes,
        status: finalRecord.status,
        mailStatus: finalRecord.mailStatus,
        mailMessageId: finalRecord.mailMessageId,
        mailError: finalRecord.mailError,
        submittedAt: finalRecord.submittedAt,
      };

      res.status(201).json({ receipt });
    } catch {
      res.status(500).json({
        error: 'Unable to record your application on the server right now. Please try again.',
      });
    }
  });

  // 5. Standalone Operations Portal (/records) Auth & Service Record Maintenance APIs
  app.get('/api/ops/auth/status', async (req: Request, res: Response) => {
    try {
      const mode = await getAuthMode();
      const authenticated = verifyOpsToken(req.headers.authorization);
      res.json({ mode, authenticated });
    } catch {
      res.status(500).json({ error: 'Unable to verify operations portal status.' });
    }
  });

  app.post('/api/ops/auth/setup', async (req: Request, res: Response) => {
    const body = req.body as { passcode?: unknown };
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: 'Choose an operations passcode of at least 8 characters.' });
      return;
    }

    const result = await claimFirstRunPasscode(passcode);
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }

    const token = issueOpsToken();
    res.status(201).json({ token });
  });

  app.post('/api/ops/auth/login', async (req: Request, res: Response) => {
    const mode = await getAuthMode();
    if (mode === 'needs_setup') {
      res.status(409).json({ error: 'Please complete first-run operations passcode setup first.' });
      return;
    }
    const body = req.body as { passcode?: unknown };
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const valid = await verifyOpsLoginPasscode(passcode);
    if (!valid) {
      res.status(401).json({ error: 'Invalid operations passcode.' });
      return;
    }
    const token = issueOpsToken();
    res.json({ token });
  });

  app.get('/api/ops/records', requireOpsAuth, async (_req: Request, res: Response) => {
    try {
      const records = await listAllRecords();
      res.json({
        records,
        mailHealth: getMailServiceHealth(),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load service records.' });
    }
  });

  app.patch('/api/ops/records/:id', requireOpsAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const body = req.body as {
      status?: unknown;
      coordinatorNotes?: unknown;
      assignedLead?: unknown;
    };

    let nextStatus: RecordStatus | undefined;
    if (typeof body.status === 'string') {
      if (!RECORD_STATUSES.includes(body.status as RecordStatus)) {
        res.status(400).json({ error: 'Invalid record workflow status.' });
        return;
      }
      nextStatus = body.status as RecordStatus;
    }

    const coordinatorNotes =
      typeof body.coordinatorNotes === 'string'
        ? body.coordinatorNotes.trim().slice(0, 2000)
        : undefined;
    const assignedLead =
      typeof body.assignedLead === 'string'
        ? body.assignedLead.trim().slice(0, 100)
        : undefined;

    const updated = await updateRecordFields(id, {
      status: nextStatus,
      coordinatorNotes,
      assignedLead,
    });

    if (!updated) {
      res.status(404).json({ error: 'Service record not found.' });
      return;
    }
    res.json({ record: updated });
  });

  app.post('/api/ops/records/:id/mail', requireOpsAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const record = await getRecordById(id);
    if (!record) {
      res.status(404).json({ error: 'Service record not found.' });
      return;
    }

    const body = req.body as {
      kind?: unknown;
      subject?: unknown;
      message?: unknown;
    };
    const kind =
      body.kind === 'coordinator_followup' ? 'coordinator_followup' : 'submission_confirmation';
    const customSubject =
      typeof body.subject === 'string' && body.subject.trim()
        ? body.subject.trim().slice(0, 180)
        : undefined;
    const customBody =
      typeof body.message === 'string' && body.message.trim()
        ? body.message.trim().slice(0, 3000)
        : undefined;

    const mailLog = await dispatchApplicationMail(record, {
      kind,
      customSubject,
      customBody,
    });

    const updated = await updateRecordFields(id, { mailLog });
    res.json({ record: updated, mailLog });
  });

  app.post('/api/ops/mail/retry-pending', requireOpsAuth, async (_req: Request, res: Response) => {
    const all = await listAllRecords();
    const pending = all.filter((r) => r.mailStatus !== 'sent');
    let sentCount = 0;
    let failedCount = 0;

    for (const rec of pending.slice(0, 25)) {
      const log = await dispatchApplicationMail(rec, { kind: 'submission_confirmation' });
      await updateRecordFields(rec.id, { mailLog: log });
      if (log.status === 'sent') sentCount += 1;
      else failedCount += 1;
    }

    res.json({
      attempted: pending.slice(0, 25).length,
      sentCount,
      failedCount,
      mailHealth: getMailServiceHealth(),
    });
  });

  app.post('/api/ops/mail/test', requireOpsAuth, async (req: Request, res: Response) => {
    const body = req.body as { email?: unknown };
    const targetEmail = typeof body.email === 'string' ? body.email.trim() : '';
    if (!EMAIL_REGEX.test(targetEmail)) {
      res.status(400).json({ error: 'Please provide a valid recipient email address.' });
      return;
    }
    const result = await dispatchSmtpTestEmail(targetEmail);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.delete('/api/ops/records/:id', requireOpsAuth, async (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const removed = await deleteRecordById(id);
    if (!removed) {
      res.status(404).json({ error: 'Service record not found.' });
      return;
    }
    res.json({ deleted: true, id });
  });

  if (IS_PROD) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(['/records', '/records/', '/records.html'], (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'records.html'));
    });
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    app.use((req: Request, _res: Response, next: NextFunction) => {
      if (req.method === 'GET' && (req.path === '/records' || req.path === '/records/')) {
        req.url = '/records.html';
      }
      next();
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`InteractUp server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
