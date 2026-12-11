const encoder = new TextEncoder();

export const SESSION_COOKIE = "nextchat_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const SESSION_PAYLOAD_VERSION = 1;

function getConfiguredPasswords(): string[] {
  const raw = process.env.CODE || process.env.PAGE_PASSWORD || "";
  return raw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

export function getAccessPasswords(): string[] {
  return getConfiguredPasswords();
}

export function isAccessPasswordConfigured(): boolean {
  return getConfiguredPasswords().length > 0;
}

function getSessionSecret(): string {
  const explicit = process.env.SESSION_SECRET;
  if (explicit && explicit.length > 0) {
    return explicit;
  }

  // Keep sessions tied to the configured password when no dedicated secret is
  // supplied. Changing CODE invalidates existing sessions, which is desirable.
  const password = getConfiguredPasswords()[0] || "";
  return `nextchat-session:${password}`;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function getHmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function signPayload(payload: string): Promise<string> {
  const key = await getHmacKey();
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload),
  );
  return bytesToBase64Url(new Uint8Array(signature));
}

export async function createSessionToken(): Promise<string> {
  const payload = bytesToBase64Url(
    encoder.encode(
      JSON.stringify({
        v: SESSION_PAYLOAD_VERSION,
        exp: Date.now() + SESSION_MAX_AGE * 1000,
      }),
    ),
  );
  const signature = await signPayload(payload);
  return `${payload}.${signature}`;
}

export async function verifySessionToken(
  token: string | undefined | null,
): Promise<boolean> {
  // Fail closed when no access password is configured. Without this guard a
  // predictable fallback secret could be used to forge a session cookie.
  if (!isAccessPasswordConfigured()) return false;
  if (!token) return false;

  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;

  const expected = await signPayload(payload);
  if (
    !timingSafeEqual(
      encoder.encode(signature),
      encoder.encode(expected),
    )
  ) {
    return false;
  }

  try {
    const data = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(payload)),
    ) as { v?: number; exp?: number };
    if (data.v !== SESSION_PAYLOAD_VERSION) return false;
    if (typeof data.exp !== "number" || data.exp <= Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

export async function verifyAccessPassword(input: string): Promise<boolean> {
  const passwords = getConfiguredPasswords();
  if (passwords.length === 0) return false;

  const inputHash = new Uint8Array(
    await crypto.subtle.digest("SHA-256", encoder.encode(input)),
  );

  let matched = false;
  for (const password of passwords) {
    const passwordHash = new Uint8Array(
      await crypto.subtle.digest("SHA-256", encoder.encode(password)),
    );
    matched = timingSafeEqual(inputHash, passwordHash) || matched;
  }
  return matched;
}

export function shouldUseSecureCookie(requestUrl: string, forwardedProto?: string | null): boolean {
  try {
    if (new URL(requestUrl).protocol === "https:") return true;
  } catch {
    // ignore malformed URL
  }
  return forwardedProto === "https";
}
