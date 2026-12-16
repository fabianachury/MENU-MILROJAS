import { get, put } from '@vercel/blob';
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

function hasBlobStorageConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

async function readStoredCatalog(): Promise<MenuCatalog | null> {
  if (!hasBlobStorageConfigured()) return null;

  for (const access of ['private', 'public'] as const) {
    try {
      const result = await get(BLOB_PATH, { access, useCache: false });
      if (!result || result.statusCode !== 200 || !result.stream) continue;
      const parsed = (await new Response(result.stream).json()) as unknown;
      if (isValidCatalog(parsed)) return parsed;
    } catch {
      // Try next access mode (supports both Private and Public Vercel Blob stores)
    }
  }
  return null;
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

  if (!hasBlobStorageConfigured()) {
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

  const serialized = JSON.stringify(updated);
  let lastError: unknown = null;

  for (const access of ['private', 'public'] as const) {
    try {
      await put(BLOB_PATH, serialized, {
        access,
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json; charset=utf-8',
        cacheControlMaxAge: 0,
      });
      return jsonResponse({ ok: true, updatedAt: updated.updatedAt });
    } catch (err) {
      lastError = err;
    }
  }

  const message =
    lastError instanceof Error ? lastError.message : 'Error al escribir en Vercel Blob.';
  return jsonResponse({ error: `No se pudo guardar en la nube: ${message}` }, 500);
}
