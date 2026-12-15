export const EMAIL_SIGN_IN_LIMIT = 7;

const LIMIT_WINDOW_MS = 60 * 60 * 1000;
const STORAGE_PREFIX = "meridian-email-sign-in-limit:";

interface AttemptRecord {
  count: number;
  startedAt: number;
}

export async function reserveEmailSignInAttempt(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(normalizedEmail)
  );
  const emailKey = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
  const storageKey = `${STORAGE_PREFIX}${emailKey}`;
  const now = Date.now();
  const stored = window.localStorage.getItem(storageKey);
  let record: AttemptRecord = { count: 0, startedAt: now };

  if (stored) {
    const parsed = JSON.parse(stored) as AttemptRecord;
    if (now - parsed.startedAt < LIMIT_WINDOW_MS) record = parsed;
  }

  if (record.count >= EMAIL_SIGN_IN_LIMIT) {
    return { allowed: false, count: record.count };
  }

  record.count += 1;
  window.localStorage.setItem(storageKey, JSON.stringify(record));
  return { allowed: true, count: record.count };
}
