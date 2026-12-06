export const SESSION_COOKIE = "v4000_compendium_session";

function getSecret(): string {
  return process.env.AUTH_SECRET || process.env.APP_PASSWORD || "v4000-compendium-dev-secret";
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function createSessionToken(username: string): Promise<string> {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7;
  const payload = `${username}|${exp}`;
  const key = await importHmacKey(getSecret());
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return `${btoa(payload)}.${toHex(sig)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<{ valid: boolean; username?: string }> {
  if (!token || !token.includes(".")) return { valid: false };
  try {
    const [b64, sigHex] = token.split(".");
    const payload = atob(b64);
    const [username, expStr] = payload.split("|");
    const exp = Number(expStr);
    if (!username || !Number.isFinite(exp) || Date.now() > exp) return { valid: false };
    const key = await importHmacKey(getSecret());
    const expectedSig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
    return timingSafeEqualStr(sigHex, toHex(expectedSig)) ? { valid: true, username } : { valid: false };
  } catch {
    return { valid: false };
  }
}
