import { useEffect, useMemo, useState } from 'react';
import { AdminPanel } from './components/admin/AdminPanel';
import { BranchSelectorModal } from './components/BranchSelectorModal';
import { PublicMenu } from './components/PublicMenu';
import { useMenuCatalog } from './hooks/useMenuCatalog';
import type { Branch } from './types/menu';

const LAST_BRANCH_KEY = 'milrojas_selected_branch_slug';

// Private admin path — configurable via VITE_ADMIN_PATH in Vercel environment variables
const ADMIN_PATH =
  ((import.meta.env.VITE_ADMIN_PATH as string | undefined) || '/gestion-milrojas')
    .trim()
    .replace(/\/+$/, '') || '/gestion-milrojas';

function isCurrentPathAdmin(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  return pathname.toLowerCase() === ADMIN_PATH.toLowerCase();
}

function readInitialSedeSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  return params.get('sede');
}

export function App() {
  const {
    catalog,
    storageMode,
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
  } = useMenuCatalog();

  const [isAdminView, setIsAdminView] = useState<boolean>(isCurrentPathAdmin);
  const initialSedeSlug = useMemo(readInitialSedeSlug, []);

  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(() => {
    const activeBranches = catalog.branches.filter((b) => b.active);
    if (initialSedeSlug) {
      const fromUrl = activeBranches.find((b) => b.slug === initialSedeSlug);
      if (fromUrl) return fromUrl.id;
    }
    try {
      const savedSlug = localStorage.getItem(LAST_BRANCH_KEY);
      if (savedSlug) {
        const fromStorage = activeBranches.find((b) => b.slug === savedSlug);
        if (fromStorage) return fromStorage.id;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);

  // Keep browser tab title & favicon synced with brand identity
  useEffect(() => {
    if (catalog.brand.name) {
      document.title = `${catalog.brand.name} — Menú Digital`;
    }
    if (catalog.brand.logoImage) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = catalog.brand.logoImage;
    }
  }, [catalog.brand.name, catalog.brand.logoImage]);

  const activeBranches = useMemo(
    () => catalog.branches.filter((b) => b.active),
    [catalog.branches]
  );

  // Sync browser back/forward navigation across branches and admin view
  useEffect(() => {
    const handlePopState = () => {
      const adminNow = isCurrentPathAdmin();
      setIsAdminView(adminNow);
      if (adminNow) return;

      const params = new URLSearchParams(window.location.search);
      const slug = params.get('sede');
      if (!slug) {
        setSelectedBranchId(null);
        setIsBranchModalOpen(false);
        return;
      }
      const matched = activeBranches.find((b) => b.slug === slug);
      if (matched) {
        setSelectedBranchId(matched.id);
        setIsBranchModalOpen(false);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeBranches]);

  // If cloud catalog loads a branch matching ?sede=slug that wasn't in initial default, resolve it
  useEffect(() => {
    if (!selectedBranchId && initialSedeSlug) {
      const match = activeBranches.find((b) => b.slug === initialSedeSlug);
      if (match) setSelectedBranchId(match.id);
    }
  }, [activeBranches, initialSedeSlug, selectedBranchId]);

  const selectedBranch = useMemo(
    () => activeBranches.find((b) => b.id === selectedBranchId) ?? null,
    [activeBranches, selectedBranchId]
  );

  // Ensure initial URL reflects auto-selected branch from localStorage without adding a history step
  useEffect(() => {
    if (isAdminView || !selectedBranch) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.get('sede')) {
      url.pathname = '/';
      url.searchParams.set('sede', selectedBranch.slug);
      window.history.replaceState(window.history.state, '', url.toString());
    }
  }, [isAdminView, selectedBranch]);

  const handleSelectBranch = (branch: Branch) => {
    setSelectedBranchId(branch.id);
    setIsBranchModalOpen(false);
    try {
      localStorage.setItem(LAST_BRANCH_KEY, branch.slug);
    } catch {
      // ignore
    }
    const url = new URL(window.location.href);
    url.pathname = '/';
    url.hash = '';
    url.searchParams.set('sede', branch.slug);
    url.searchParams.delete('seccion');
    url.searchParams.delete('vista');
    url.searchParams.delete('btn');
    url.searchParams.delete('producto');
    if (url.toString() !== window.location.href) {
      window.history.pushState({ fromApp: true }, '', url.toString());
    }
  };

  const exitAdmin = () => {
    setIsAdminView(false);
    const url = new URL(window.location.href);
    url.pathname = '/';
    url.hash = '';
    window.history.pushState({}, '', url.toString());
  };

  if (isAdminView) {
    return (
      <AdminPanel
        catalog={catalog}
        storageMode={storageMode}
        isSavingCloud={isSavingCloud}
        hasUnsavedChanges={hasUnsavedChanges}
        hasLocalChanges={hasLocalChanges}
        onUpdateCatalog={updateCatalog}
        onSaveToCloud={saveToCloud}
        onReloadFromCloud={reloadFromCloud}
        onApplyServerCloudinary={applyServerCloudinaryConfig}
        onResetCatalog={resetCatalog}
        onExportJson={exportCatalogJson}
        onImportJson={importCatalogJson}
        onExitAdmin={exitAdmin}
        onPreviewBranch={(branch) => {
          handleSelectBranch(branch);
          setIsAdminView(false);
        }}
      />
    );
  }

  if (!selectedBranch) {
    return (
      <BranchSelectorModal
        catalog={catalog}
        selectedBranchId={null}
        isFullScreenWelcome
        onSelectBranch={handleSelectBranch}
      />
    );
  }

  return (
    <>
      <PublicMenu
        catalog={catalog}
        branch={selectedBranch}
        onOpenBranchSelector={() => setIsBranchModalOpen(true)}
        onSelectBranch={handleSelectBranch}
      />

      {isBranchModalOpen && (
        <BranchSelectorModal
          catalog={catalog}
          selectedBranchId={selectedBranch.id}
          onSelectBranch={handleSelectBranch}
          onClose={() => setIsBranchModalOpen(false)}
        />
      )}
    </>
  );
}

export default App;
