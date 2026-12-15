import {
  buildClearSessionCookieHeader,
  buildSetSessionCookieHeader,
  createSessionToken,
  isRequestAuthenticated,
  isServerAuthConfigured,
  jsonResponse,
  verifyAdminPassword,
} from './_auth.js';

export async function GET(request: Request): Promise<Response> {
  const authenticated = isServerAuthConfigured() && isRequestAuthenticated(request);
  return jsonResponse({
    authenticated,
    configured: isServerAuthConfigured(),
    cloudinary: authenticated
      ? {
          cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
          uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET?.trim() || '',
          folder: process.env.CLOUDINARY_FOLDER?.trim() || 'milrojas-menu',
        }
      : undefined,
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

  let body: { password?: string } | null = null;
  try {
    body = (await request.json()) as { password?: string };
  } catch {
    return jsonResponse({ error: 'Solicitud inválida.' }, 400);
  }

  const password = typeof body?.password === 'string' ? body.password : '';
  if (!verifyAdminPassword(password)) {
    return jsonResponse({ error: 'Contraseña incorrecta.' }, 401);
  }

  const token = createSessionToken();
  return jsonResponse(
    {
      authenticated: true,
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

export async function DELETE(): Promise<Response> {
  return jsonResponse(
    { authenticated: false },
    200,
    { 'Set-Cookie': buildClearSessionCookieHeader() }
  );
}

