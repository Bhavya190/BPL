import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

const SESSION_COOKIE_NAME = "labcrm_session";
const SESSION_SECRET = process.env.REPORT_SHARE_TOKEN_SECRET || "default_fallback_session_secret_at_least_32_chars";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  expiresAt: string;
}

export function encryptSession(payload: Omit<SessionPayload, "expiresAt">): string {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours
  const fullPayload: SessionPayload = { ...payload, expiresAt };
  const serialized = JSON.stringify(fullPayload);
  const base64 = Buffer.from(serialized).toString("base64");
  
  const hmac = createHmac("sha256", SESSION_SECRET);
  hmac.update(base64);
  const signature = hmac.digest("hex");
  
  return `${base64}.${signature}`;
}

export function decryptSession(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [base64, signature] = parts;
  
  const hmac = createHmac("sha256", SESSION_SECRET);
  hmac.update(base64);
  const computedSignature = hmac.digest("hex");
  
  try {
    const signatureBuffer = Buffer.from(signature, "hex");
    const computedSignatureBuffer = Buffer.from(computedSignature, "hex");
    
    if (signatureBuffer.length !== computedSignatureBuffer.length || !timingSafeEqual(signatureBuffer, computedSignatureBuffer)) {
      return null;
    }

    const serialized = Buffer.from(base64, "base64").toString("utf8");
    const payload: SessionPayload = JSON.parse(serialized);
    if (new Date(payload.expiresAt) < new Date()) {
      return null; // Expired
    }
    return payload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(SESSION_COOKIE_NAME);
  if (!cookie) return null;
  return decryptSession(cookie.value);
}

export async function setSessionCookie(payload: Omit<SessionPayload, "expiresAt">) {
  const token = encryptSession(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60, // 1 day
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
