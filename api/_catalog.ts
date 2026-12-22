import { get, put } from '@vercel/blob';
import defaultCatalog from '../src/data/menuData.json' with { type: 'json' };
import type { MenuCatalog } from '../src/types/menu.js';

export const BLOB_PATH = 'milrojas-menu/catalog-v1.json';

export function hasBlobStorageConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function getDefaultCatalog(): MenuCatalog {
  return defaultCatalog as MenuCatalog;
}

export function isValidCatalog(data: unknown): data is MenuCatalog {
  if (!data || typeof data !== 'object') return false;
  const c = data as MenuCatalog;
  return Boolean(
    c.brand &&
      Array.isArray(c.branches) &&
      Array.isArray(c.productLines) &&
      Array.isArray(c.products)
  );
}

/**
 * Strips all sensitive admin/staff credentials before returning catalog to
 * public visitors OR branch staff users.
 */
export function sanitizeForPublic(catalog: MenuCatalog): MenuCatalog {
  return {
    ...catalog,
    brand: {
      ...catalog.brand,
      adminPin: '',
      cloudinary: undefined,
    },
    branches: catalog.branches.map((branch) => {
      const { staffAccess: _omitted, ...safeBranch } = branch;
      return safeBranch;
    }),
  };
}

export async function readStoredCatalog(): Promise<MenuCatalog | null> {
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

export async function writeStoredCatalog(catalog: MenuCatalog): Promise<void> {
  const serialized = JSON.stringify(catalog);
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
      return;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Error al escribir en Vercel Blob.');
}

