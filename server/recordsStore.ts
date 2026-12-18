import crypto from 'crypto';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import type { MailLogEntry, RecordStatus, ServiceRecord } from '../src/types/records.ts';

interface PersistedDatabase {
  adminCredentialHash: string | null;
  records: ServiceRecord[];
}

const DATA_DIR = process.env.RECORDS_DATA_DIR?.trim()
  ? path.resolve(process.env.RECORDS_DATA_DIR.trim())
  : process.env.VERCEL
  ? path.join(os.tmpdir(), 'interactup-data')
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'service-records.json');

// Session signing key uses env override or an ephemeral 32-byte key per process
const SESSION_SECRET =
  process.env.OPS_SESSION_SECRET && process.env.OPS_SESSION_SECRET.trim().length >= 16
    ? process.env.OPS_SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 8;

let writeChain: Promise<void> = Promise.resolve();

async function readDbUnsafe(): Promise<PersistedDatabase> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
    return {
      adminCredentialHash:
        typeof parsed.adminCredentialHash === 'string' ? parsed.adminCredentialHash : null,
      records: Array.isArray(parsed.records) ? parsed.records : [],
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      return { adminCredentialHash: null, records: [] };
    }
    throw err;
  }
}

async function writeDbUnsafe(data: PersistedDatabase): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  await fs.rename(tmpFile, DB_FILE);
}

function enqueueDbMutation<T>(task: (db: PersistedDatabase) => Promise<{ next?: PersistedDatabase; result: T }>): Promise<T> {
  const run = writeChain.then(async () => {
    const current = await readDbUnsafe();
    const outcome = await task(current);
    if (outcome.next) {
      await writeDbUnsafe(outcome.next);
    }
    return outcome.result;
  });
  writeChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyHashedPasscode(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPasscode(candidate: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

export async function getAuthMode(): Promise<'env_passcode' | 'claimed_passcode' | 'needs_setup'> {
  if (process.env.OPS_ADMIN_PASSCODE && process.env.OPS_ADMIN_PASSCODE.trim().length > 0) {
    return 'env_passcode';
  }
  const db = await readDbUnsafe();
  return db.adminCredentialHash ? 'claimed_passcode' : 'needs_setup';
}

export async function claimFirstRunPasscode(passcode: string): Promise<{ ok: boolean; error?: string }> {
  return enqueueDbMutation<{ ok: boolean; error?: string }>(async (db) => {
    if (process.env.OPS_ADMIN_PASSCODE && process.env.OPS_ADMIN_PASSCODE.trim().length > 0) {
      return {
        result: {
          ok: false,
          error: 'An operations passcode is already configured in environment secrets.',
        },
      };
    }
    if (db.adminCredentialHash) {
      return {
        result: {
          ok: false,
          error: 'First-run setup is already locked. Please sign in with your operations passcode.',
        },
      };
    }
    const nextHash = hashPasscode(passcode);
    return {
      next: { ...db, adminCredentialHash: nextHash },
      result: { ok: true },
    };
  });
}

export async function verifyOpsLoginPasscode(passcode: string): Promise<boolean> {
  const envCode = process.env.OPS_ADMIN_PASSCODE?.trim();
  if (envCode && envCode.length > 0) {
    return verifyEnvPasscode(passcode, envCode);
  }
  const db = await readDbUnsafe();
  if (!db.adminCredentialHash) return false;
  return verifyHashedPasscode(passcode, db.adminCredentialHash);
}

export function issueOpsToken(): string {
  const payload = JSON.stringify({
    sub: 'interactup-ops',
    exp: Date.now() + TOKEN_TTL_MS,
    jti: crypto.randomBytes(12).toString('hex'),
  });
  const encodedPayload = Buffer.from(payload, 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyOpsToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const bufA = Buffer.from(providedSig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    return parsed.sub === 'interactup-ops' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export async function listAllRecords(): Promise<ServiceRecord[]> {
  const db = await readDbUnsafe();
  return [...db.records].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
}

export async function getRecordById(id: string): Promise<ServiceRecord | null> {
  const db = await readDbUnsafe();
  return db.records.find((r) => r.id === id) || null;
}

export async function insertRecord(record: ServiceRecord): Promise<ServiceRecord> {
  return enqueueDbMutation(async (db) => {
    const nextRecords = [record, ...db.records];
    return {
      next: { ...db, records: nextRecords },
      result: record,
    };
  });
}

export async function updateRecordFields(
  id: string,
  patch: {
    status?: RecordStatus;
    coordinatorNotes?: string;
    assignedLead?: string;
    mailLog?: MailLogEntry;
  }
): Promise<ServiceRecord | null> {
  return enqueueDbMutation(async (db) => {
    const idx = db.records.findIndex((r) => r.id === id);
    if (idx === -1) return { result: null };

    const existing = db.records[idx];
    const nowIso = new Date().toISOString();
    const updated: ServiceRecord = {
      ...existing,
      status: patch.status ?? existing.status,
      coordinatorNotes: patch.coordinatorNotes ?? existing.coordinatorNotes,
      assignedLead: patch.assignedLead ?? existing.assignedLead,
      mailStatus: patch.mailLog ? patch.mailLog.status : existing.mailStatus,
      mailLastAttemptAt: patch.mailLog ? patch.mailLog.createdAt : existing.mailLastAttemptAt,
      mailMessageId: patch.mailLog ? patch.mailLog.messageId : existing.mailMessageId,
      mailError: patch.mailLog ? patch.mailLog.error : existing.mailError,
      mailLogs: patch.mailLog ? [patch.mailLog, ...existing.mailLogs] : existing.mailLogs,
      updatedAt: nowIso,
    };

    const nextRecords = [...db.records];
    nextRecords[idx] = updated;
    return {
      next: { ...db, records: nextRecords },
      result: updated,
    };
  });
}

export async function deleteRecordById(id: string): Promise<boolean> {
  return enqueueDbMutation(async (db) => {
    const nextRecords = db.records.filter((r) => r.id !== id);
    if (nextRecords.length === db.records.length) {
      return { result: false };
    }
    return {
      next: { ...db, records: nextRecords },
      result: true,
    };
  });
}
