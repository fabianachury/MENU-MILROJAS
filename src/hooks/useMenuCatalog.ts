import { useCallback, useEffect, useState } from 'react';
import defaultCatalogJson from '../data/menuData.json';
import type { CloudinaryConfig, MenuCatalog } from '../types/menu';

const STORAGE_KEY = 'milrojas_menu_catalog_v1';
const DEFAULT_CATALOG = defaultCatalogJson as MenuCatalog;

export type StorageMode = 'cloud' | 'local';

function normalizeCatalog(parsed: MenuCatalog): MenuCatalog {
  const otherBranchesEyebrow =
    parsed.brand.otherBranchesEyebrow === 'Nuestras otras sedes en Villa de Leyva'
      ? ''
      : parsed.brand.otherBranchesEyebrow;
  const otherBranchesTitle =
    parsed.brand.otherBranchesTitle === '¿Buscas una línea diferente?'
      ? '¿Buscas una sede diferente?'
      : parsed.brand.otherBranchesTitle;

  return {
    ...parsed,
    brand: {
      ...DEFAULT_CATALOG.brand,
      ...parsed.brand,
      otherBranchesEyebrow,
      otherBranchesTitle,
      logoImage: parsed.brand.logoImage || DEFAULT_CATALOG.brand.logoImage,
      cloudinary: parsed.brand.cloudinary ?? DEFAULT_CATALOG.brand.cloudinary,
    },
  };
}

function loadLocalFallback(): { catalog: MenuCatalog; hasLocalChanges: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { catalog: DEFAULT_CATALOG, hasLocalChanges: false };
    const parsed = JSON.parse(raw) as MenuCatalog;
    if (
      parsed &&
      parsed.brand &&
      Array.isArray(parsed.branches) &&
      Array.isArray(parsed.productLines) &&
      Array.isArray(parsed.products)
    ) {
      return { catalog: normalizeCatalog(parsed), hasLocalChanges: true };
    }
  } catch {
    // Ignore corrupted localStorage
  }
  return { catalog: DEFAULT_CATALOG, hasLocalChanges: false };
}

export function useMenuCatalog() {
  const initialLocal = loadLocalFallback();
  const [catalog, setCatalog] = useState<MenuCatalog>(initialLocal.catalog);
  const [storageMode, setStorageMode] = useState<StorageMode>('local');
  const [isLoadingCloud, setIsLoadingCloud] = useState(true);
  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [hasLocalChanges, setHasLocalChanges] = useState(initialLocal.hasLocalChanges);

  const reloadFromCloud = useCallback(async () => {
    setIsLoadingCloud(true);
    try {
      const res = await fetch('/api/menu', {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = (await res.json()) as { catalog?: MenuCatalog };
        if (data?.catalog && Array.isArray(data.catalog.branches)) {
          setCatalog(normalizeCatalog(data.catalog));
          setStorageMode('cloud');
          setHasUnsavedChanges(false);
          setHasLocalChanges(false);
          setIsLoadingCloud(false);
          return true;
        }
      }
    } catch {
      // Running locally without Netlify Functions
    }
    setStorageMode('local');
    setIsLoadingCloud(false);
    return false;
  }, []);

  useEffect(() => {
    void reloadFromCloud();
  }, [reloadFromCloud]);

  // Persist to localStorage only in local mode
  useEffect(() => {
    if (storageMode === 'local' && hasLocalChanges) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
      } catch {
        // Ignore quota errors
      }
    }
  }, [catalog, storageMode, hasLocalChanges]);

  const updateCatalog = useCallback(
    (updater: (prev: MenuCatalog) => MenuCatalog) => {
      setCatalog((prev) => ({
        ...updater(prev),
        updatedAt: new Date().toISOString(),
      }));
      if (storageMode === 'cloud') {
        setHasUnsavedChanges(true);
      } else {
        setHasLocalChanges(true);
      }
    },
    [storageMode]
  );

  const applyServerCloudinaryConfig = useCallback((serverCfg?: CloudinaryConfig) => {
    if (!serverCfg || (!serverCfg.cloudName && !serverCfg.uploadPreset)) return;
    setCatalog((prev) => ({
      ...prev,
      brand: {
        ...prev.brand,
        cloudinary: {
          cloudName: prev.brand.cloudinary?.cloudName || serverCfg.cloudName,
          uploadPreset: prev.brand.cloudinary?.uploadPreset || serverCfg.uploadPreset,
          folder: prev.brand.cloudinary?.folder || serverCfg.folder || 'milrojas-menu',
        },
      },
    }));
  }, []);

  const saveToCloud = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    setIsSavingCloud(true);
    try {
      const res = await fetch('/api/menu', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catalog }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        updatedAt?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        return {
          ok: false,
          error: data?.error || 'No se pudieron guardar los cambios en la nube.',
        };
      }

      setHasUnsavedChanges(false);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de conexión al guardar en el servidor.' };
    } finally {
      setIsSavingCloud(false);
    }
  }, [catalog]);

  const resetCatalog = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setCatalog(DEFAULT_CATALOG);
    setHasLocalChanges(false);
    if (storageMode === 'cloud') {
      setHasUnsavedChanges(true);
    }
  }, [storageMode]);

  const exportCatalogJson = useCallback(() => {
    const json = JSON.stringify(catalog, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'menuData.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [catalog]);

  const importCatalogJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson) as MenuCatalog;
        if (
          !parsed ||
          !parsed.brand ||
          !Array.isArray(parsed.branches) ||
          !Array.isArray(parsed.productLines) ||
          !Array.isArray(parsed.products)
        ) {
          return {
            ok: false,
            error:
              'El archivo no tiene la estructura esperada (brand, branches, productLines, products).',
          };
        }
        setCatalog({ ...normalizeCatalog(parsed), updatedAt: new Date().toISOString() });
        if (storageMode === 'cloud') {
          setHasUnsavedChanges(true);
        } else {
          setHasLocalChanges(true);
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'El archivo JSON no es válido. Verifica su formato.' };
      }
    },
    [storageMode]
  );

  return {
    catalog,
    storageMode,
    isLoadingCloud,
    isSavingCloud,
    hasUnsavedChanges,
    hasLocalChanges,
    updateCatalog,
    saveToCloud,
    reloadFromCloud,
    applyServerCloudinaryConfig,
    resetCatalog,
    exportCatalogJson,
    importCatalogJson,
  };
}
