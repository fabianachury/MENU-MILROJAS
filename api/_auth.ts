import crypto from 'node:crypto';

const COOKIE_NAME = 'milrojas_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export type SessionInfo =
  | { role: 'admin'; exp: number }
  | { role: 'branch'; branchId: string; username: string; exp: number };

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (!secret) {
    throw new Error('ADMIN_PASSWORD o ADMIN_SESSION_SECRET no configurado en Vercel.');
  }
  return secret;
}

export function isServerAuthConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length >= 6);
}

export function verifySecretConstantTime(candidate: string, expected: string): boolean {
  if (!expected || !candidate) return false;
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim();
  if (!expected) return false;
  return verifySecretConstantTime(candidate, expected);
}

export function createSessionToken(
  identity: { role: 'admin' } | { role: 'branch'; branchId: string; username: string } = {
    role: 'admin',
  }
): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const session: SessionInfo =
    identity.role === 'admin'
      ? { role: 'admin', exp }
      : { role: 'branch', branchId: identity.branchId, username: identity.username, exp };

  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function parseSessionToken(token: string | undefined): SessionInfo | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSecret())
      .update(payload)
      .digest('base64url');

    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<
      SessionInfo
    >;
    if (typeof decoded.exp !== 'number' || decoded.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }

    if (decoded.role === 'admin') {
      return { role: 'admin', exp: decoded.exp };
    }

    if (
      decoded.role === 'branch' &&
      typeof decoded.branchId === 'string' &&
      decoded.branchId.trim().length > 0 &&
      typeof decoded.username === 'string'
    ) {
      return {
        role: 'branch',
        branchId: decoded.branchId,
        username: decoded.username,
        exp: decoded.exp,
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function verifySessionToken(token: string | undefined): boolean {
  const session = parseSessionToken(token);
  return session?.role === 'admin';
}

export function getSessionCookieFromRequest(req: Request): string | undefined {
  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return undefined;
  const cookies = cookieHeader.split(';');
  for (const part of cookies) {
    const [rawName, ...rest] = part.trim().split('=');
    if (rawName === COOKIE_NAME) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return undefined;
}

export function getSessionFromRequest(req: Request): SessionInfo | null {
  const token = getSessionCookieFromRequest(req);
  return parseSessionToken(token);
}

/** True ONLY for full Administrator sessions */
export function isRequestAuthenticated(req: Request): boolean {
  const session = getSessionFromRequest(req);
  return session?.role === 'admin';
}

export function buildSetSessionCookieHeader(token: string): string {
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  const secureFlag = isProd ? '; Secure' : '';
  return `${COOKIE_NAME}=${encodeURIComponent(
    token
  )}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_TTL_SECONDS}${secureFlag}`;
}

export function buildClearSessionCookieHeader(): string {
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  const secureFlag = isProd ? '; Secure' : '';
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureFlag}`;
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}
