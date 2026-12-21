import {
  buildClearSessionCookieHeader,
  buildSetSessionCookieHeader,
  createSessionToken,
  getSessionFromRequest,
  isServerAuthConfigured,
  jsonResponse,
  verifyAdminPassword,
  verifySecretConstantTime,
} from './_auth.js';
import { getDefaultCatalog, readStoredCatalog } from './_catalog.js';

function isAdminUsername(raw?: string): boolean {
  const normalized = raw?.trim().toLowerCase() ?? '';
  return normalized === '' || normalized === 'admin' || normalized === 'administrador';
}

export async function GET(request: Request): Promise<Response> {
  const configured = isServerAuthConfigured();
  const session = configured ? getSessionFromRequest(request) : null;

  if (!session) {
    return jsonResponse({ authenticated: false, configured });
  }

  if (session.role === 'admin') {
    return jsonResponse({
      authenticated: true,
      role: 'admin',
      configured,
      cloudinary: {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
        uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET?.trim() || '',
        folder: process.env.CLOUDINARY_FOLDER?.trim() || 'milrojas-menu',
      },
    });
  }

  // Verify branch staff user is still active in the latest stored catalog
  const catalog = (await readStoredCatalog()) ?? getDefaultCatalog();
  const branch = catalog.branches.find((b) => b.id === session.branchId);
  const stillValid = Boolean(
    branch &&
      branch.active &&
      branch.staffAccess &&
      branch.staffAccess.active !== false &&
      branch.staffAccess.username.trim().toLowerCase() === session.username.trim().toLowerCase()
  );

  if (!stillValid) {
    return jsonResponse(
      { authenticated: false, configured },
      200,
      { 'Set-Cookie': buildClearSessionCookieHeader() }
    );
  }

  return jsonResponse({
    authenticated: true,
    role: 'branch',
    branchId: session.branchId,
    username: session.username,
    configured,
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!isServerAuthConfigured()) {
    return jsonResponse(
      {
        error:
          'Falta configurar la variable ADMIN_PASSWORD (mínimo 6 caracteres) en los ajustes de Vercel.',
      },
      503
    );
  }

  let body: { username?: string; password?: string } | null = null;
  try {
    body = (await request.json()) as { username?: string; password?: string };
  } catch {
    return jsonResponse({ error: 'Solicitud inválida.' }, 400);
  }

  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!password) {
    return jsonResponse({ error: 'Ingresa tu contraseña.' }, 400);
  }

  // 1. Full Administrator Login (username empty, "admin", or "administrador")
  if (isAdminUsername(username) && verifyAdminPassword(password)) {
    const token = createSessionToken({ role: 'admin' });
    return jsonResponse(
      {
        authenticated: true,
        role: 'admin',
        cloudinary: {
          cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
          uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET?.trim() || '',
          folder: process.env.CLOUDINARY_FOLDER?.trim() || 'milrojas-menu',
        },
      },
      200,
      { 'Set-Cookie': buildSetSessionCookieHeader(token) }
    );
  }

  // 2. Per-Branch Restricted Staff Login
  if (username) {
    const catalog = (await readStoredCatalog()) ?? getDefaultCatalog();
    const normalizedUser = username.toLowerCase();
    const matchedBranch = catalog.branches.find((b) => {
      if (!b.active || !b.staffAccess || b.staffAccess.active === false) return false;
      const expectedUser = b.staffAccess.username?.trim().toLowerCase();
      const expectedPass = b.staffAccess.password?.trim();
      if (!expectedUser || !expectedPass) return false;
      return expectedUser === normalizedUser && verifySecretConstantTime(password.trim(), expectedPass);
    });

    if (matchedBranch && matchedBranch.staffAccess) {
      const cleanUsername = matchedBranch.staffAccess.username.trim();
      const token = createSessionToken({
        role: 'branch',
        branchId: matchedBranch.id,
        username: cleanUsername,
      });
      return jsonResponse(
        {
          authenticated: true,
          role: 'branch',
          branchId: matchedBranch.id,
          username: cleanUsername,
        },
        200,
        { 'Set-Cookie': buildSetSessionCookieHeader(token) }
      );
    }
  }

  return jsonResponse({ error: 'Usuario o contraseña incorrectos.' }, 401);
}

export async function DELETE(): Promise<Response> {
  return jsonResponse(
    { authenticated: false },
    200,
    { 'Set-Cookie': buildClearSessionCookieHeader() }
  );
}
