import { list, put } from '@vercel/blob';
import defaultCatalog from '../src/data/menuData.json' with { type: 'json' };
import type { MenuCatalog } from '../src/types/menu.js';
import { isRequestAuthenticated, jsonResponse } from './_auth.js';

const BLOB_PATH = 'milrojas-menu/catalog-v1.json';

function sanitizeForPublic(catalog: MenuCatalog): MenuCatalog {
  return {
    ...catalog,
    brand: {
      ...catalog.brand,
      adminPin: '',
      cloudinary: undefined,
    },
  };
}

function isValidCatalog(data: unknown): data is MenuCatalog {
  if (!data || typeof data !== 'object') return false;
  const c = data as MenuCatalog;
  return Boolean(
    c.brand &&
      Array.isArray(c.branches) &&
      Array.isArray(c.productLines) &&
      Array.isArray(c.products)
  );
}

async function readStoredCatalog(): Promise<MenuCatalog | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  const { blobs } = await list({ prefix: BLOB_PATH, limit: 1 });
  const target = blobs.find((b) => b.pathname === BLOB_PATH) ?? blobs[0];
  if (!target) return null;

  const res = await fetch(`${target.url}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) return null;
  const parsed = (await res.json()) as unknown;
  return isValidCatalog(parsed) ? parsed : null;
}

export async function GET(request: Request): Promise<Response> {
  const isAdmin = isRequestAuthenticated(request);
  try {
    const stored = await readStoredCatalog();
    const catalog: MenuCatalog = stored ?? (defaultCatalog as MenuCatalog);
    return jsonResponse({
      catalog: isAdmin ? catalog : sanitizeForPublic(catalog),
      source: stored ? 'cloud' : 'default',
    });
  } catch {
    return jsonResponse({
      catalog: isAdmin
        ? (defaultCatalog as MenuCatalog)
        : sanitizeForPublic(defaultCatalog as MenuCatalog),
      source: 'default',
    });
  }
}

export async function PUT(request: Request): Promise<Response> {
  if (!isRequestAuthenticated(request)) {
    return jsonResponse({ error: 'No autorizado. Inicia sesión como administrador.' }, 401);
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return jsonResponse(
      {
        error:
          'Falta conectar Vercel Blob en tu proyecto (Vercel → Storage → Create Blob Store → Connect to Project).',
      },
      503
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'El cuerpo de la solicitud no es un JSON válido.' }, 400);
  }

  const candidate =
    payload && typeof payload === 'object' && 'catalog' in payload
      ? (payload as { catalog: unknown }).catalog
      : payload;

  if (!isValidCatalog(candidate)) {
    return jsonResponse(
      { error: 'Estructura del catálogo inválida (brand, branches, productLines, products).' },
      400
    );
  }

  const updated: MenuCatalog = {
    ...candidate,
    brand: {
      ...candidate.brand,
      adminPin: '',
    },
    updatedAt: new Date().toISOString(),
  };

  await put(BLOB_PATH, JSON.stringify(updated), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json; charset=utf-8',
    cacheControlMaxAge: 0,
  });

  return jsonResponse({ ok: true, updatedAt: updated.updatedAt });
}
