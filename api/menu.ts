import type { MenuCatalog } from '../src/types/menu.js';
import { getSessionFromRequest, isRequestAuthenticated, jsonResponse } from './_auth.js';
import {
  getDefaultCatalog,
  hasBlobStorageConfigured,
  isValidCatalog,
  readStoredCatalog,
  sanitizeForPublic,
  writeStoredCatalog,
} from './_catalog.js';

export async function GET(request: Request): Promise<Response> {
  const isAdmin = isRequestAuthenticated(request);
  try {
    const stored = await readStoredCatalog();
    const catalog: MenuCatalog = stored ?? getDefaultCatalog();
    return jsonResponse({
      catalog: isAdmin ? catalog : sanitizeForPublic(catalog),
      source: stored ? 'cloud' : 'default',
    });
  } catch {
    const fallback = getDefaultCatalog();
    return jsonResponse({
      catalog: isAdmin ? fallback : sanitizeForPublic(fallback),
      source: 'default',
    });
  }
}

export async function PUT(request: Request): Promise<Response> {
  // ONLY full ADMINISTRADOR can overwrite the full catalog
  if (!isRequestAuthenticated(request)) {
    return jsonResponse(
      { error: 'No autorizado. Solo el administrador principal puede guardar cambios generales.' },
      403
    );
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

  try {
    await writeStoredCatalog(updated);
    return jsonResponse({ ok: true, updatedAt: updated.updatedAt });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al escribir en Vercel Blob.';
    return jsonResponse({ error: `No se pudo guardar en la nube: ${message}` }, 500);
  }
}

/**
 * Restricted PATCH endpoint: allows a logged-in branch staff user (or admin)
 * to ONLY toggle `soldOut` ("AGOTADO POR HOY") on products belonging to their OWN branch.
 * Branch ID is taken strictly from the signed HttpOnly session cookie for branch users.
 */
export async function PATCH(request: Request): Promise<Response> {
  const session = getSessionFromRequest(request);
  if (!session) {
    return jsonResponse({ error: 'No autorizado. Inicia sesión nuevamente.' }, 401);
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

  let body: {
    branchId?: string;
    updates?: Array<{ productId?: unknown; soldOut?: unknown }>;
    productId?: unknown;
    soldOut?: unknown;
  } | null = null;

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: 'Solicitud inválida.' }, 400);
  }

  const targetBranchId =
    session.role === 'branch'
      ? session.branchId
      : typeof body?.branchId === 'string'
        ? body.branchId.trim()
        : '';

  if (!targetBranchId) {
    return jsonResponse({ error: 'Sede no especificada.' }, 400);
  }

  const rawUpdates = Array.isArray(body?.updates)
    ? body.updates
    : body && typeof body.productId === 'string'
      ? [{ productId: body.productId, soldOut: body.soldOut }]
      : [];

  const cleanUpdates = new Map<string, boolean>();
  for (const item of rawUpdates) {
    if (typeof item?.productId === 'string' && typeof item?.soldOut === 'boolean') {
      cleanUpdates.set(item.productId, item.soldOut);
    }
  }

  if (cleanUpdates.size === 0) {
    return jsonResponse({ error: 'No se recibieron cambios válidos de disponibilidad.' }, 400);
  }

  const currentCatalog = (await readStoredCatalog()) ?? getDefaultCatalog();
  const branch = currentCatalog.branches.find((b) => b.id === targetBranchId && b.active);
  if (!branch) {
    return jsonResponse({ error: 'La sede asignada no existe o se encuentra inactiva.' }, 404);
  }

  // Re-verify branch staff credentials are still active if role === 'branch'
  if (session.role === 'branch') {
    const staffValid = Boolean(
      branch.staffAccess &&
        branch.staffAccess.active !== false &&
        branch.staffAccess.username.trim().toLowerCase() === session.username.trim().toLowerCase()
    );
    if (!staffValid) {
      return jsonResponse({ error: 'El acceso de esta sede fue desactivado.' }, 403);
    }
  }

  const enabledLines = new Set(branch.enabledLineIds);
  const updatedCatalog: MenuCatalog = {
    ...currentCatalog,
    updatedAt: new Date().toISOString(),
    products: currentCatalog.products.map((product) => {
      if (!cleanUpdates.has(product.id)) return product;
      // Branch staff can ONLY update active products belonging to enabled lines of their branch
      if (!product.active || !enabledLines.has(product.lineId)) return product;
      const existingOv = product.branchOverrides[targetBranchId];
      if (existingOv && existingOv.available === false) return product;

      const nextSoldOut = cleanUpdates.get(product.id)!;
      return {
        ...product,
        branchOverrides: {
          ...product.branchOverrides,
          [targetBranchId]: {
            ...existingOv,
            available: true,
            soldOut: nextSoldOut ? true : undefined,
          },
        },
      };
    }),
  };

  try {
    await writeStoredCatalog(updatedCatalog);
    return jsonResponse({
      ok: true,
      updatedAt: updatedCatalog.updatedAt,
      branchId: targetBranchId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error al escribir en Vercel Blob.';
    return jsonResponse({ error: `No se pudo guardar en la nube: ${message}` }, 500);
  }
}
