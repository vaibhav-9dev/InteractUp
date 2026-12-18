// @ts-nocheck

// server/createApiApp.ts
import crypto3 from "crypto";
import express from "express";
import { GoogleGenAI } from "@google/genai";

// server/recordsStore.ts
import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
var DATA_DIR = process.env.RECORDS_DATA_DIR?.trim() ? path.resolve(process.env.RECORDS_DATA_DIR.trim()) : process.env.VERCEL ? path.join(os.tmpdir(), "interactup-data") : path.resolve(process.cwd(), "data");
var DB_FILE = path.join(DATA_DIR, "service-records.json");
var SESSION_SECRET = process.env.OPS_SESSION_SECRET && process.env.OPS_SESSION_SECRET.trim().length >= 16 ? process.env.OPS_SESSION_SECRET.trim() : crypto.randomBytes(32).toString("hex");
var TOKEN_TTL_MS = 1e3 * 60 * 60 * 8;
var writeChain = Promise.resolve();
async function readDbUnsafe() {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return {
      adminCredentialHash: typeof parsed.adminCredentialHash === "string" ? parsed.adminCredentialHash : null,
      records: Array.isArray(parsed.records) ? parsed.records : []
    };
  } catch (err) {
    const code = err?.code;
    if (code === "ENOENT") {
      return { adminCredentialHash: null, records: [] };
    }
    throw err;
  }
}
async function writeDbUnsafe(data) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), { encoding: "utf8", mode: 384 });
  await fs.rename(tmpFile, DB_FILE);
}
function enqueueDbMutation(task) {
  const run = writeChain.then(async () => {
    const current = await readDbUnsafe();
    const outcome = await task(current);
    if (outcome.next) {
      await writeDbUnsafe(outcome.next);
    }
    return outcome.result;
  });
  writeChain = run.then(
    () => void 0,
    () => void 0
  );
  return run;
}
function hashPasscode(passcode) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyHashedPasscode(passcode, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
function verifyEnvPasscode(candidate, envPasscode) {
  const a = crypto.createHash("sha256").update(candidate).digest();
  const b = crypto.createHash("sha256").update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}
async function getAuthMode() {
  if (process.env.OPS_ADMIN_PASSCODE && process.env.OPS_ADMIN_PASSCODE.trim().length > 0) {
    return "env_passcode";
  }
  const db = await readDbUnsafe();
  return db.adminCredentialHash ? "claimed_passcode" : "needs_setup";
}
async function claimFirstRunPasscode(passcode) {
  return enqueueDbMutation(async (db) => {
    if (process.env.OPS_ADMIN_PASSCODE && process.env.OPS_ADMIN_PASSCODE.trim().length > 0) {
      return {
        result: {
          ok: false,
          error: "An operations passcode is already configured in environment secrets."
        }
      };
    }
    if (db.adminCredentialHash) {
      return {
        result: {
          ok: false,
          error: "First-run setup is already locked. Please sign in with your operations passcode."
        }
      };
    }
    const nextHash = hashPasscode(passcode);
    return {
      next: { ...db, adminCredentialHash: nextHash },
      result: { ok: true }
    };
  });
}
async function verifyOpsLoginPasscode(passcode) {
  const envCode = process.env.OPS_ADMIN_PASSCODE?.trim();
  if (envCode && envCode.length > 0) {
    return verifyEnvPasscode(passcode, envCode);
  }
  const db = await readDbUnsafe();
  if (!db.adminCredentialHash) return false;
  return verifyHashedPasscode(passcode, db.adminCredentialHash);
}
function issueOpsToken() {
  const payload = JSON.stringify({
    sub: "interactup-ops",
    exp: Date.now() + TOKEN_TTL_MS,
    jti: crypto.randomBytes(12).toString("hex")
  });
  const encodedPayload = Buffer.from(payload, "utf8").toString("base64url");
  const signature = crypto.createHmac("sha256", SESSION_SECRET).update(encodedPayload).digest("base64url");
  return `${encodedPayload}.${signature}`;
}
function verifyOpsToken(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice("Bearer ".length).trim();
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return false;
  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) return false;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(encodedPayload).digest("base64url");
  const bufA = Buffer.from(providedSig, "utf8");
  const bufB = Buffer.from(expectedSig, "utf8");
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    return parsed.sub === "interactup-ops" && typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}
async function listAllRecords() {
  const db = await readDbUnsafe();
  return [...db.records].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
}
async function getRecordById(id) {
  const db = await readDbUnsafe();
  return db.records.find((r) => r.id === id) || null;
}
async function insertRecord(record) {
  return enqueueDbMutation(async (db) => {
    const nextRecords = [record, ...db.records];
    return {
      next: { ...db, records: nextRecords },
      result: record
    };
  });
}
async function updateRecordFields(id, patch) {
  return enqueueDbMutation(async (db) => {
    const idx = db.records.findIndex((r) => r.id === id);
    if (idx === -1) return { result: null };
    const existing = db.records[idx];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const updated = {
      ...existing,
      status: patch.status ?? existing.status,
      coordinatorNotes: patch.coordinatorNotes ?? existing.coordinatorNotes,
      assignedLead: patch.assignedLead ?? existing.assignedLead,
      mailStatus: patch.mailLog ? patch.mailLog.status : existing.mailStatus,
      mailLastAttemptAt: patch.mailLog ? patch.mailLog.createdAt : existing.mailLastAttemptAt,
      mailMessageId: patch.mailLog ? patch.mailLog.messageId : existing.mailMessageId,
      mailError: patch.mailLog ? patch.mailLog.error : existing.mailError,
      mailLogs: patch.mailLog ? [patch.mailLog, ...existing.mailLogs] : existing.mailLogs,
      updatedAt: nowIso
    };
    const nextRecords = [...db.records];
    nextRecords[idx] = updated;
    return {
      next: { ...db, records: nextRecords },
      result: updated
    };
  });
}
async function deleteRecordById(id) {
  return enqueueDbMutation(async (db) => {
    const nextRecords = db.records.filter((r) => r.id !== id);
    if (nextRecords.length === db.records.length) {
      return { result: false };
    }
    return {
      next: { ...db, records: nextRecords },
      result: true
    };
  });
}

// server/mailService.ts
import crypto2 from "crypto";
import nodemailer from "nodemailer";

// src/types/records.ts
var APPLICATION_MODE_LABELS = {
  student: "Student / Young Pro",
  college: "College / Institution",
  partner: "Brand / Corporate",
  entrepreneur: "Entrepreneur / Builder"
};
var RECORD_STATUSES = [
  "New",
  "In Review",
  "Approved",
  "Scheduled",
  "Archived"
];

// server/mailService.ts
function escapeHtml(raw) {
  return raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || "";
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS?.trim() || "";
  const fromAddress = process.env.MAIL_FROM?.trim() || user || "";
  const adminNotifyEmail = process.env.ADMIN_NOTIFY_EMAIL?.trim() || user || "";
  return {
    configured: Boolean(host && user && pass),
    host,
    port,
    user,
    pass,
    fromAddress,
    adminNotifyEmail
  };
}
function getMailServiceHealth() {
  const cfg = getSmtpConfig();
  return {
    configured: cfg.configured,
    host: cfg.configured ? cfg.host : null,
    port: cfg.port,
    fromAddress: cfg.configured ? cfg.fromAddress : null,
    adminNotifyEmail: cfg.adminNotifyEmail || null
  };
}
async function dispatchApplicationMail(record, options) {
  const cfg = getSmtpConfig();
  const kind = options?.kind ?? "submission_confirmation";
  const modeLabel = APPLICATION_MODE_LABELS[record.mode];
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  const subject = options?.customSubject?.trim() || `InteractUp Application Received [${record.id}] \u2014 ${modeLabel}`;
  const defaultBodyText = [
    `Hello ${record.fullName},`,
    "",
    `Thank you for connecting with InteractUp (www.interactup.in). Your ${modeLabel} application has been recorded in our central Service Records system.`,
    "",
    `Reference ID: ${record.id}`,
    `Organization / Campus: ${record.organization}`,
    `Preferred Chapter Hub: ${record.city}`,
    `Current Stage: ${record.status}`,
    record.notes ? `Focus Brief: ${record.notes}` : "",
    "",
    "Our chapter and partnerships team reviews incoming applications within 48 hours and will follow up directly on this thread.",
    "",
    "Warm regards,",
    "InteractUp Desk \xB7 www.interactup.in"
  ].filter(Boolean).join("\n");
  const bodyText = options?.customBody?.trim() || defaultBodyText;
  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; color: #0F172A; line-height: 1.6;">
      <div style="background: #0F172A; color: #FFFFFF; padding: 20px 24px; border-radius: 12px 12px 0 0;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #FBBF24;">InteractUp India \xB7 Service Desk</p>
        <h1 style="margin: 6px 0 0; font-size: 20px;">${escapeHtml(subject)}</h1>
      </div>
      <div style="border: 1px solid #E2E8F0; border-top: none; padding: 24px; border-radius: 0 0 12px 12px; background: #FFFFFF;">
        <p style="margin-top: 0;">Hello <strong>${escapeHtml(record.fullName)}</strong>,</p>
        <p style="white-space: pre-line;">${escapeHtml(
    options?.customBody?.trim() || `Your ${modeLabel} application has been recorded in our central Service Records system.`
  )}</p>
        <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 14px 16px; margin: 18px 0;">
          <p style="margin: 0 0 6px; font-size: 13px;"><strong>Reference ID:</strong> ${escapeHtml(record.id)}</p>
          <p style="margin: 0 0 6px; font-size: 13px;"><strong>Pathway:</strong> ${escapeHtml(modeLabel)}</p>
          <p style="margin: 0 0 6px; font-size: 13px;"><strong>Organization:</strong> ${escapeHtml(record.organization)}</p>
          <p style="margin: 0 0 6px; font-size: 13px;"><strong>Chapter Hub:</strong> ${escapeHtml(record.city)}</p>
          <p style="margin: 0; font-size: 13px;"><strong>Status:</strong> ${escapeHtml(record.status)}</p>
          ${record.notes ? `<p style="margin: 8px 0 0; font-size: 13px;"><strong>Submitted Brief:</strong> ${escapeHtml(record.notes)}</p>` : ""}
        </div>
        <p style="margin-bottom: 0; font-size: 13px; color: #475569;">InteractUp \xB7 National Youth Leadership & Innovation Network</p>
      </div>
    </div>
  `;
  if (!cfg.configured) {
    return {
      id: `MAIL-${crypto2.randomBytes(4).toString("hex").toUpperCase()}`,
      kind,
      recipient: record.email,
      adminRecipient: cfg.adminNotifyEmail || null,
      subject,
      previewText: bodyText.slice(0, 260),
      status: "awaiting_smtp_config",
      messageId: null,
      error: "Mail service awaits SMTP_HOST, SMTP_USER, and SMTP_PASS configuration in Settings > Secrets.",
      createdAt: nowIso
    };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: {
        user: cfg.user,
        pass: cfg.pass
      }
    });
    const applicantInfo = await transporter.sendMail({
      from: cfg.fromAddress,
      to: record.email,
      subject,
      text: bodyText,
      html: htmlBody
    });
    if (cfg.adminNotifyEmail && kind === "submission_confirmation") {
      await transporter.sendMail({
        from: cfg.fromAddress,
        to: cfg.adminNotifyEmail,
        replyTo: record.email,
        subject: `[New Intake ${record.id}] ${modeLabel} \u2014 ${record.organization}`,
        text: `New InteractUp application submitted:

ID: ${record.id}
Name: ${record.fullName}
Email: ${record.email}
Pathway: ${modeLabel}
Organization: ${record.organization}
Chapter Hub: ${record.city}
Notes: ${record.notes || "None"}`
      });
    }
    return {
      id: `MAIL-${crypto2.randomBytes(4).toString("hex").toUpperCase()}`,
      kind,
      recipient: record.email,
      adminRecipient: kind === "submission_confirmation" ? cfg.adminNotifyEmail || null : null,
      subject,
      previewText: bodyText.slice(0, 260),
      status: "sent",
      messageId: applicantInfo.messageId || null,
      error: null,
      createdAt: nowIso
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "SMTP delivery error";
    return {
      id: `MAIL-${crypto2.randomBytes(4).toString("hex").toUpperCase()}`,
      kind,
      recipient: record.email,
      adminRecipient: cfg.adminNotifyEmail || null,
      subject,
      previewText: bodyText.slice(0, 260),
      status: "failed",
      messageId: null,
      error: message.slice(0, 240),
      createdAt: nowIso
    };
  }
}
async function dispatchSmtpTestEmail(targetEmail) {
  const cfg = getSmtpConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      error: "Configure SMTP_HOST, SMTP_USER, and SMTP_PASS in Settings > Secrets first."
    };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: {
        user: cfg.user,
        pass: cfg.pass
      }
    });
    const info = await transporter.sendMail({
      from: cfg.fromAddress,
      to: targetEmail,
      subject: "InteractUp Mail Service Verification",
      text: "This is a verification email confirming your InteractUp Operations & Application Mail Service is active."
    });
    return { ok: true, messageId: info.messageId || null };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message.slice(0, 240) : "SMTP test failed."
    };
  }
}

// server/createApiApp.ts
var VALID_MODES = ["student", "college", "partner", "entrepreneur"];
var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var INTERACTUP_KNOWLEDGE_PROMPT = `You are the InteractUp Guide, the official AI support and ecosystem navigator for InteractUp (www.interactup.in), a registered national-level youth NGO in India.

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
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } }
  });
}
function formatGeminiError(err) {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(raw)) {
    return {
      status: 403,
      message: "Gemini API key rejected. Please check GEMINI_API_KEY in your environment secrets."
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(raw)) {
    return {
      status: 429,
      message: "The AI service is temporarily busy. Please wait a moment and try again."
    };
  }
  return {
    status: 500,
    message: "Unable to reach the InteractUp AI service right now. Please try again shortly."
  };
}
function requireOpsAuth(req, res, next) {
  if (!verifyOpsToken(req.headers.authorization)) {
    res.status(401).json({ error: "Operations sign-in required." });
    return;
  }
  next();
}
function createApiApp() {
  const app2 = express();
  const jsonParser = express.json({ limit: "1mb" });
  app2.use((req, res, next) => {
    if (req.body !== void 0 && req.body !== null && typeof req.body === "object") {
      next();
      return;
    }
    jsonParser(req, res, next);
  });
  app2.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      runtime: process.env.VERCEL ? "vercel" : "node",
      geminiConfigured: Boolean(getGeminiClient()),
      mailConfigured: getMailServiceHealth().configured
    });
  });
  app2.post("/api/assistant/chat", async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "AI Guide requires GEMINI_API_KEY in Environment Variables (Vercel Project Settings or Settings > Secrets)."
      });
      return;
    }
    const body = req.body || {};
    const userMessage = typeof body.message === "string" ? body.message.trim() : "";
    if (!userMessage || userMessage.length > 1500) {
      res.status(400).json({ error: "Please enter a message between 1 and 1500 characters." });
      return;
    }
    const audience = typeof body.audience === "string" && body.audience.trim() ? body.audience.trim().slice(0, 60) : "General Visitor";
    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const cleanHistory = rawHistory.slice(-8).filter(
      (item) => Boolean(item) && typeof item === "object" && (item.role === "user" || item.role === "model") && typeof item.text === "string" && item.text.trim().length > 0
    );
    const inputSteps = [
      ...cleanHistory.map((turn) => ({
        type: turn.role === "user" ? "user_input" : "model_output",
        content: [{ type: "text", text: turn.text.slice(0, 1500) }]
      })),
      {
        type: "user_input",
        content: [{ type: "text", text: userMessage }]
      }
    ];
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    try {
      const stream = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        input: inputSteps,
        system_instruction: `${INTERACTUP_KNOWLEDGE_PROMPT}

Current visitor perspective: ${audience}. Tailor examples and recommended actions accordingly.`,
        stream: true,
        store: false
      });
      for await (const event of stream) {
        if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}

`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}

`);
      res.end();
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.write(`data: ${JSON.stringify({ error: mapped.message })}

`);
      res.end();
    }
  });
  app2.post("/api/coach/evaluate", async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "AI Coach requires GEMINI_API_KEY in Environment Variables (Vercel Project Settings or Settings > Secrets)."
      });
      return;
    }
    const body = req.body || {};
    const promptTitle = typeof body.promptTitle === "string" ? body.promptTitle.trim() : "";
    const track = typeof body.track === "string" ? body.track.trim() : "JAM Speaking";
    const framework = typeof body.framework === "string" ? body.framework.trim() : "PREP Method";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    if (notes.length < 15 || notes.length > 2e3) {
      res.status(400).json({
        error: "Please write at least a brief 2-3 sentence outline or pitch (15+ characters) for the AI Coach to evaluate."
      });
      return;
    }
    try {
      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        input: `Prompt (${track}): "${promptTitle}"
Chosen Speaking Framework: ${framework}
Participant Draft:
"""
${notes}
"""

Evaluate this draft as a supportive, sharp InteractUp Connect Circle Senior Moderator.`,
        system_instruction: "You are a Senior Moderator at InteractUp Connect Circles. Give concise, encouraging, high-signal public speaking and case-pitch coaching strictly grounded in the participant draft and chosen framework.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              readinessBand: {
                type: "string",
                description: "Short qualitative stage readiness label such as Developing, Sharp & Clear, or Stage-Ready."
              },
              strongestPoint: {
                type: "string",
                description: "One concrete sentence praising what works best in their draft."
              },
              improvements: {
                type: "array",
                items: { type: "string" },
                description: "Exactly 2 actionable, framework-specific improvements."
              },
              openingHookRewrite: {
                type: "string",
                description: "A punchy 1-2 sentence spoken opening hook they can deliver aloud."
              }
            },
            required: ["readinessBand", "strongestPoint", "improvements", "openingHookRewrite"]
          }
        }
      });
      const rawJson = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });
  app2.post("/api/blueprint/brief", async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "AI Proposal Advisor requires GEMINI_API_KEY in Environment Variables (Vercel Project Settings or Settings > Secrets)."
      });
      return;
    }
    const body = req.body || {};
    const mode = body.mode === "brand" ? "brand" : "college";
    const orgName = typeof body.orgName === "string" && body.orgName.trim() ? body.orgName.trim().slice(0, 100) : mode === "brand" ? "Partner Organization" : "Partner Campus";
    const configSummary = typeof body.configSummary === "string" ? body.configSummary.trim().slice(0, 600) : "";
    if (!configSummary) {
      res.status(400).json({ error: "Missing partnership configuration details." });
      return;
    }
    try {
      const interaction = await ai.interactions.create({
        model: "gemini-3.5-flash-lite",
        input: `Organization: ${orgName}
Type: ${mode === "brand" ? "Corporate / Brand Partner" : "College / University"}
Selected Configuration: ${configSummary}

Generate a practical, tailored InteractUp collaboration brief.`,
        system_instruction: "You are the Partnerships Director at InteractUp (registered national youth NGO in India). Produce a realistic, concrete, jargon-free execution brief tailored to the organization and configuration.",
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              headline: {
                type: "string",
                description: "Concise title for the collaboration brief."
              },
              executiveSummary: {
                type: "string",
                description: "2-3 sentence plain-language summary of how InteractUp will execute this collaboration."
              },
              milestones: {
                type: "array",
                items: { type: "string" },
                description: "3 concrete phased execution steps (Launch, Activation, Outcome Review)."
              },
              recommendedMetric: {
                type: "string",
                description: "One measurable success indicator to track."
              }
            },
            required: ["headline", "executiveSummary", "milestones", "recommendedMetric"]
          }
        }
      });
      const rawJson = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(rawJson);
      res.json(parsed);
    } catch (err) {
      const mapped = formatGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });
  app2.post("/api/applications", async (req, res) => {
    const body = req.body || {};
    const rawMode = typeof body.mode === "string" ? body.mode.trim() : "";
    const mode = VALID_MODES.includes(rawMode) ? rawMode : "student";
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const organization = typeof body.organization === "string" ? body.organization.trim() : "";
    const city = typeof body.city === "string" && body.city.trim() ? body.city.trim().slice(0, 100) : "New Delhi & NCR";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 2e3) : "";
    if (fullName.length < 2 || fullName.length > 120) {
      res.status(400).json({ error: "Please enter your full name (2 to 120 characters)." });
      return;
    }
    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    if (organization.length < 2 || organization.length > 160) {
      res.status(400).json({ error: "Please enter your institution or organization name." });
      return;
    }
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const recordId = `IU-${crypto3.randomInt(1e5, 999999)}`;
    const draftRecord = {
      id: recordId,
      mode,
      fullName,
      email,
      organization,
      city,
      notes,
      status: "New",
      coordinatorNotes: "",
      assignedLead: "",
      mailStatus: "awaiting_smtp_config",
      mailLastAttemptAt: nowIso,
      mailMessageId: null,
      mailError: null,
      mailLogs: [],
      submittedAt: nowIso,
      updatedAt: nowIso,
      sourcePath: "interactup.in/intake"
    };
    try {
      const mailLog = await dispatchApplicationMail(draftRecord, {
        kind: "submission_confirmation"
      });
      const finalRecord = {
        ...draftRecord,
        mailStatus: mailLog.status,
        mailLastAttemptAt: mailLog.createdAt,
        mailMessageId: mailLog.messageId,
        mailError: mailLog.error,
        mailLogs: [mailLog]
      };
      await insertRecord(finalRecord);
      const receipt = {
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
        submittedAt: finalRecord.submittedAt
      };
      res.status(201).json({ receipt });
    } catch {
      res.status(500).json({
        error: "Unable to record your application on the server right now. Please try again."
      });
    }
  });
  app2.get("/api/ops/auth/status", async (req, res) => {
    try {
      const mode = await getAuthMode();
      const authenticated = verifyOpsToken(req.headers.authorization);
      res.json({ mode, authenticated });
    } catch {
      res.status(500).json({ error: "Unable to verify operations portal status." });
    }
  });
  app2.post("/api/ops/auth/setup", async (req, res) => {
    const body = req.body || {};
    const passcode = typeof body.passcode === "string" ? body.passcode.trim() : "";
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({ error: "Choose an operations passcode of at least 8 characters." });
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
  app2.post("/api/ops/auth/login", async (req, res) => {
    const mode = await getAuthMode();
    if (mode === "needs_setup") {
      res.status(409).json({ error: "Please complete first-run operations passcode setup first." });
      return;
    }
    const body = req.body || {};
    const passcode = typeof body.passcode === "string" ? body.passcode.trim() : "";
    if (!passcode) {
      res.status(400).json({ error: "Passcode is required." });
      return;
    }
    const valid = await verifyOpsLoginPasscode(passcode);
    if (!valid) {
      res.status(401).json({ error: "Invalid operations passcode." });
      return;
    }
    const token = issueOpsToken();
    res.json({ token });
  });
  app2.get("/api/ops/records", requireOpsAuth, async (_req, res) => {
    try {
      const records = await listAllRecords();
      res.json({
        records,
        mailHealth: getMailServiceHealth()
      });
    } catch {
      res.status(500).json({ error: "Failed to load service records." });
    }
  });
  app2.patch("/api/ops/records/:id", requireOpsAuth, async (req, res) => {
    const id = String(req.params.id || "").trim();
    const body = req.body || {};
    let nextStatus;
    if (typeof body.status === "string") {
      if (!RECORD_STATUSES.includes(body.status)) {
        res.status(400).json({ error: "Invalid record workflow status." });
        return;
      }
      nextStatus = body.status;
    }
    const coordinatorNotes = typeof body.coordinatorNotes === "string" ? body.coordinatorNotes.trim().slice(0, 2e3) : void 0;
    const assignedLead = typeof body.assignedLead === "string" ? body.assignedLead.trim().slice(0, 100) : void 0;
    const updated = await updateRecordFields(id, {
      status: nextStatus,
      coordinatorNotes,
      assignedLead
    });
    if (!updated) {
      res.status(404).json({ error: "Service record not found." });
      return;
    }
    res.json({ record: updated });
  });
  app2.post("/api/ops/records/:id/mail", requireOpsAuth, async (req, res) => {
    const id = String(req.params.id || "").trim();
    const record = await getRecordById(id);
    if (!record) {
      res.status(404).json({ error: "Service record not found." });
      return;
    }
    const body = req.body || {};
    const kind = body.kind === "coordinator_followup" ? "coordinator_followup" : "submission_confirmation";
    const customSubject = typeof body.subject === "string" && body.subject.trim() ? body.subject.trim().slice(0, 180) : void 0;
    const customBody = typeof body.message === "string" && body.message.trim() ? body.message.trim().slice(0, 3e3) : void 0;
    const mailLog = await dispatchApplicationMail(record, {
      kind,
      customSubject,
      customBody
    });
    const updated = await updateRecordFields(id, { mailLog });
    res.json({ record: updated, mailLog });
  });
  app2.post("/api/ops/mail/retry-pending", requireOpsAuth, async (_req, res) => {
    const all = await listAllRecords();
    const pending = all.filter((r) => r.mailStatus !== "sent");
    let sentCount = 0;
    let failedCount = 0;
    for (const rec of pending.slice(0, 25)) {
      const log = await dispatchApplicationMail(rec, { kind: "submission_confirmation" });
      await updateRecordFields(rec.id, { mailLog: log });
      if (log.status === "sent") sentCount += 1;
      else failedCount += 1;
    }
    res.json({
      attempted: pending.slice(0, 25).length,
      sentCount,
      failedCount,
      mailHealth: getMailServiceHealth()
    });
  });
  app2.post("/api/ops/mail/test", requireOpsAuth, async (req, res) => {
    const body = req.body || {};
    const targetEmail = typeof body.email === "string" ? body.email.trim() : "";
    if (!EMAIL_REGEX.test(targetEmail)) {
      res.status(400).json({ error: "Please provide a valid recipient email address." });
      return;
    }
    const result = await dispatchSmtpTestEmail(targetEmail);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result);
  });
  app2.delete("/api/ops/records/:id", requireOpsAuth, async (req, res) => {
    const id = String(req.params.id || "").trim();
    const removed = await deleteRecordById(id);
    if (!removed) {
      res.status(404).json({ error: "Service record not found." });
      return;
    }
    res.json({ deleted: true, id });
  });
  return app2;
}

// server/vercelEntry.ts
var app = createApiApp();
function handler(req, res) {
  const rawUrl = req.url || "/";
  const parsed = new URL(rawUrl, "http://localhost");
  if (parsed.searchParams.has("__vpath")) {
    const vpath = parsed.searchParams.get("__vpath") || "";
    parsed.searchParams.delete("__vpath");
    const cleanPath = vpath.replace(/^\/+/, "");
    const remainingQuery = parsed.searchParams.toString();
    req.url = `/api/${cleanPath}${remainingQuery ? `?${remainingQuery}` : ""}`;
  } else if (parsed.pathname === "/api/index" || parsed.pathname === "/api/index.mjs") {
    const matched = req.headers["x-matched-path"];
    const origPath = Array.isArray(matched) ? matched[0] : matched;
    if (typeof origPath === "string" && origPath.startsWith("/api/") && !origPath.startsWith("/api/index")) {
      const remainingQuery = parsed.searchParams.toString();
      req.url = `${origPath}${remainingQuery ? `?${remainingQuery}` : ""}`;
    }
  }
  return app(req, res);
}
export {
  handler as default
};
