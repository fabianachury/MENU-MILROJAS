import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  CloudUpload,
  Download,
  Grid2X2,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Megaphone,
  Package,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Store,
  Upload,
  User,
} from 'lucide-react';
import type { StorageMode } from '../../hooks/useMenuCatalog';
import type { Branch, CloudinaryConfig, MenuCatalog } from '../../types/menu';
import { BranchesTab } from './BranchesTab';
import { BranchSoldOutPanel } from './BranchSoldOutPanel';
import { LinesTab } from './LinesTab';
import { MatrixTab } from './MatrixTab';
import { ProductsTab } from './ProductsTab';
import { PromoBannersTab } from './PromoBannersTab';
import { QrCodesTab } from './QrCodesTab';
import { SettingsTab } from './SettingsTab';

type AdminTab = 'matrix' | 'branches' | 'lines' | 'products' | 'banners' | 'qr' | 'settings';
type AuthMode = 'checking' | 'cloud' | 'local-dev' | 'unavailable';
type ActiveSession =
  | { role: 'admin' }
  | { role: 'branch'; branchId: string; username: string };

interface AdminPanelProps {
  catalog: MenuCatalog;
  storageMode: StorageMode;
  isSavingCloud: boolean;
  hasUnsavedChanges: boolean;
  hasLocalChanges: boolean;
  onUpdateCatalog: (updater: (prev: MenuCatalog) => MenuCatalog) => void;
  onSaveToCloud: () => Promise<{ ok: boolean; error?: string }>;
  onReloadFromCloud: () => Promise<boolean>;
  onApplyServerCloudinary: (cfg?: CloudinaryConfig) => void;
  onResetCatalog: () => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => { ok: boolean; error?: string };
  onExitAdmin: () => void;
  onPreviewBranch: (branch: Branch) => void;
}

export function AdminPanel({
  catalog,
  storageMode,
  isSavingCloud,
  hasUnsavedChanges,
  hasLocalChanges,
  onUpdateCatalog,
  onSaveToCloud,
  onReloadFromCloud,
  onApplyServerCloudinary,
  onResetCatalog,
  onExportJson,
  onImportJson,
  onExitAdmin,
  onPreviewBranch,
}: AdminPanelProps) {
  const [authMode, setAuthMode] = useState<AuthMode>('checking');
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('matrix');
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3500);
  };

  // Check real server session on mount
  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      try {
        const res = await fetch('/api/admin-auth', {
          method: 'GET',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = (await res.json()) as {
            authenticated?: boolean;
            role?: 'admin' | 'branch';
            branchId?: string;
            username?: string;
            configured?: boolean;
            cloudinary?: CloudinaryConfig;
          };
          if (cancelled) return;
          setAuthMode('cloud');
          if (data.authenticated) {
            if (data.role === 'branch' && data.branchId) {
              setSession({
                role: 'branch',
                branchId: data.branchId,
                username: data.username || 'sede',
              });
            } else {
              setSession({ role: 'admin' });
              onApplyServerCloudinary(data.cloudinary);
            }
          } else if (data.configured === false) {
            setAuthError(
              'Falta configurar la variable ADMIN_PASSWORD en el panel de Vercel (Settings → Environment Variables).'
            );
          }
          return;
        }
      } catch {
        // Server API not reachable
      }

      if (cancelled) return;
      if (import.meta.env.DEV) {
        setAuthMode('local-dev');
      } else {
        setAuthMode('unavailable');
        setAuthError(
          'El servicio de autenticación en servidor no está disponible. Verifica el despliegue en Vercel.'
        );
      }
    }
    void checkAuth();
    return () => {
      cancelled = true;
    };
  }, [onApplyServerCloudinary]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (authMode === 'unavailable') {
      setAuthError('Servicio de autenticación no disponible en servidor.');
      return;
    }

    const cleanUser = usernameInput.trim();
    const cleanPass = passwordInput;

    // Local development fallback (ONLY active during local `npm run dev`, never in production)
    if (authMode === 'local-dev' && import.meta.env.DEV) {
      const lowerUser = cleanUser.toLowerCase();
      const isAdminUser = !lowerUser || lowerUser === 'admin' || lowerUser === 'administrador';
      const localExpected =
        ((import.meta.env.VITE_LOCAL_ADMIN_PASSWORD as string | undefined) || 'milrojas2026').trim();

      if (isAdminUser && cleanPass.trim() === localExpected) {
        setSession({ role: 'admin' });
        setPasswordInput('');
        return;
      }

      if (cleanUser) {
        const matchedBranch = catalog.branches.find(
          (b) =>
            b.active &&
            b.staffAccess &&
            b.staffAccess.active !== false &&
            b.staffAccess.username.trim().toLowerCase() === lowerUser &&
            b.staffAccess.password.trim() === cleanPass.trim()
        );
        if (matchedBranch && matchedBranch.staffAccess) {
          setSession({
            role: 'branch',
            branchId: matchedBranch.id,
            username: matchedBranch.staffAccess.username.trim(),
          });
          setPasswordInput('');
          return;
        }
      }

      setAuthError('Usuario o contraseña incorrectos.');
      return;
    }

    // Production real server-side authentication (Admin or Branch Staff)
    setSubmittingAuth(true);
    try {
      const res = await fetch('/api/admin-auth', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, password: cleanPass }),
      });
      const data = (await res.json().catch(() => null)) as {
        authenticated?: boolean;
        role?: 'admin' | 'branch';
        branchId?: string;
        username?: string;
        error?: string;
        cloudinary?: CloudinaryConfig;
      } | null;

      if (!res.ok || !data?.authenticated) {
        setAuthError(data?.error || 'Usuario o contraseña incorrectos.');
        return;
      }

      setPasswordInput('');
      if (data.role === 'branch' && data.branchId) {
        setSession({
          role: 'branch',
          branchId: data.branchId,
          username: data.username || cleanUser,
        });
      } else {
        setSession({ role: 'admin' });
        onApplyServerCloudinary(data.cloudinary);
      }
      await onReloadFromCloud();
    } catch {
      setAuthError('No se pudo conectar con el servidor de autenticación.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogout = async () => {
    if (authMode === 'cloud') {
      try {
        await fetch('/api/admin-auth', {
          method: 'DELETE',
          credentials: 'include',
        });
      } catch {
        // ignore
      }
    }
    setSession(null);
    setPasswordInput('');
    setUsernameInput('');
  };

  const handlePublishCloud = async () => {
    const res = await onSaveToCloud();
    if (res.ok) {
      showToast('¡Cambios publicados en vivo! Todos los clientes ya ven el menú actualizado.');
    } else {
      alert(res.error || 'No se pudieron publicar los cambios.');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onImportJson(text);
    if (res.ok) {
      showToast(
        storageMode === 'cloud'
          ? 'Respaldo JSON importado. Haz clic en "Publicar en vivo" para aplicarlo.'
          : 'Catálogo JSON importado correctamente.'
      );
    } else {
      alert(res.error);
    }
    e.target.value = '';
  };

  if (authMode === 'checking') {
    return (
      <div className="min-h-screen bg-[#FAF6F0] colonial-pattern flex items-center justify-center p-4">
        <div className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-white border border-[#E5D8C8] text-sm text-[#59392E] shadow-sm">
          <Loader2 className="w-4 h-4 animate-spin text-[#C81E1A]" />
          Verificando acceso seguro...
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] colonial-pattern flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#FDFBF7] border border-[#E5D8C8] rounded-3xl shadow-2xl p-8 space-y-6">
          <div className="text-center space-y-2">
            {catalog.brand.logoImage ? (
              <img
                src={catalog.brand.logoImage}
                alt={catalog.brand.name}
                className="w-24 h-24 object-contain mx-auto drop-shadow-md"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#2F1912] text-[#E46F18] flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6" />
              </div>
            )}
            <h1 className="font-serif text-3xl font-semibold text-[#2F1912]">Acceso Privado</h1>
            <p className="text-xs text-[#59392E]">
              {catalog.brand.name} · Administrador o encargado de sede
            </p>
          </div>

          {authMode === 'local-dev' && (
            <div className="p-3 rounded-xl bg-[#FEF1E4] border border-[#E46F18]/30 text-[11px] text-[#9A4309] text-center">
              <strong>Modo local de pruebas (localhost)</strong>. Al publicar en Vercel, las
              credenciales se validan directamente en servidor.
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1.5">
                Usuario
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#7E5F53] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoComplete="username"
                  value={usernameInput}
                  onChange={(e) => {
                    setUsernameInput(e.target.value);
                    setAuthError(null);
                  }}
                  placeholder="admin o usuario de tu sede"
                  autoFocus
                  disabled={authMode === 'unavailable' || submittingAuth}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-[#E5D8C8] text-sm text-[#2F1912] focus:outline-none focus:border-[#C81E1A]"
                />
              </div>
              <p className="text-[11px] text-[#7E5F53] mt-1">
                Para Administrador escribe <code className="font-mono">admin</code> (o déjalo vacío).
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setAuthError(null);
                }}
                placeholder="••••••••••••"
                disabled={authMode === 'unavailable' || submittingAuth}
                className="w-full px-4 py-3 rounded-xl bg-white border border-[#E5D8C8] text-center text-base tracking-widest focus:outline-none focus:border-[#C81E1A]"
              />
              {authError && (
                <p className="text-xs text-red-700 mt-2 text-center font-medium">{authError}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={authMode === 'unavailable' || submittingAuth || !passwordInput}
              className="w-full py-3 rounded-xl bg-[#2F1912] hover:bg-[#C81E1A] disabled:opacity-50 text-white text-sm font-semibold transition cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {submittingAuth ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Validando...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Ingresar
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#7E5F53] hover:text-[#2F1912] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al menú público
          </button>
        </div>
      </div>
    );
  }

  // Restricted view for per-branch staff accounts (ONLY toggle AGOTADO POR HOY on their branch)
  if (session.role === 'branch') {
    const assignedBranch = catalog.branches.find((b) => b.id === session.branchId);
    if (!assignedBranch) {
      return (
        <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-[#E5D8C8] rounded-2xl p-6 text-center space-y-4">
            <p className="font-serif text-2xl font-bold text-[#2F1912]">Sede no disponible</p>
            <p className="text-sm text-[#59392E]">
              La sede asignada a tu usuario ya no se encuentra activa. Comunícate con el
              administrador.
            </p>
            <button
              type="button"
              onClick={handleLogout}
              className="px-5 py-2.5 rounded-xl bg-[#2F1912] text-white text-xs font-semibold cursor-pointer"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      );
    }

    return (
      <BranchSoldOutPanel
        catalog={catalog}
        branch={assignedBranch}
        username={session.username}
        storageMode={storageMode}
        onUpdateCatalog={onUpdateCatalog}
        onReloadFromCloud={onReloadFromCloud}
        onPreviewBranch={onPreviewBranch}
        onLogout={handleLogout}
      />
    );
  }

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'matrix', label: 'Matriz Sedes × Productos', icon: <Grid2X2 className="w-4 h-4" /> },
    { id: 'branches', label: `Sedes (${catalog.branches.length})`, icon: <Store className="w-4 h-4" /> },
    {
      id: 'lines',
      label: `Líneas (${catalog.productLines.length})`,
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: 'products',
      label: `Productos (${catalog.products.length})`,
      icon: <Package className="w-4 h-4" />,
    },
    {
      id: 'banners',
      label: `Banners (${(catalog.brand.promoBanners ?? []).filter((b) => b.active).length})`,
      icon: <Megaphone className="w-4 h-4" />,
    },
    { id: 'qr', label: 'Códigos QR', icon: <QrCode className="w-4 h-4" /> },
    { id: 'settings', label: 'Textos y Ajustes', icon: <Cloud className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 bg-[#2F1912] text-[#FDFBF7] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Ver menú
            </button>
            {catalog.brand.logoImage && (
              <img
                src={catalog.brand.logoImage}
                alt={catalog.brand.name}
                className="w-10 h-10 object-contain shrink-0 hidden sm:block"
              />
            )}
            <div>
              <h1 className="font-serif text-xl font-semibold leading-none">
                Gestión · {catalog.brand.name}
              </h1>
              <p className="text-[11px] text-[#F59A4E] mt-0.5">
                {storageMode === 'cloud'
                  ? hasUnsavedChanges
                    ? 'Tienes cambios pendientes por publicar en vivo'
                    : 'Sincronizado en vivo con Vercel Blob'
                  : hasLocalChanges
                    ? 'Modo local (localhost) · Cambios guardados en navegador'
                    : 'Modo local (localhost) · Al publicar en Vercel se guarda en la nube'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            {storageMode === 'cloud' && (
              <button
                type="button"
                disabled={isSavingCloud}
                onClick={handlePublishCloud}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-white text-xs font-semibold transition cursor-pointer ${
                  hasUnsavedChanges
                    ? 'bg-[#C81E1A] hover:bg-[#A11612] ring-2 ring-[#F59A4E]/50'
                    : 'bg-[#4C6447] hover:bg-[#3B5037]'
                }`}
              >
                {isSavingCloud ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Publicando...
                  </>
                ) : (
                  <>
                    <CloudUpload className="w-3.5 h-3.5" />
                    {hasUnsavedChanges ? 'Guardar y publicar en vivo' : 'Publicado en vivo'}
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Importar respaldo
            </button>

            <button
              type="button"
              onClick={() => {
                onExportJson();
                showToast('Copia de respaldo menuData.json descargada.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Respaldo JSON
            </button>

            {storageMode === 'local' && hasLocalChanges && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('¿Descartar los cambios locales y restaurar el catálogo original?')) {
                    onResetCatalog();
                    showToast('Catálogo restaurado al archivo original.');
                  }
                }}
                title="Restaurar original"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-red-900/50 text-[#E5D8C8] text-xs transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-red-900/60 text-[#E5D8C8] text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition cursor-pointer ${
                  active
                    ? 'border-[#F59A4E] text-[#FDFBF7]'
                    : 'border-transparent text-[#E5D8C8]/70 hover:text-[#FDFBF7]'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Mode Banner */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5">
        {storageMode === 'cloud' ? (
          <div className="bg-[#E7EFE4]/75 border border-[#4C6447]/30 rounded-xl px-4 py-2.5 text-xs text-[#2F1912] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Modo Nube Activo (Vercel Blob):</strong> cuando termines de editar, haz clic
              en <strong>Guardar y publicar en vivo</strong> y todos los clientes verán los cambios
              al instante.
            </span>
          </div>
        ) : (
          <div className="bg-[#FEF1E4]/80 border border-[#E46F18]/35 rounded-xl px-4 py-2.5 text-xs text-[#59392E] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Entorno local (localhost):</strong> los cambios se prueban aquí en tu
              navegador. Cuando despliegues en <strong>Vercel</strong>, este panel se conectará
              automáticamente a <strong>Vercel Blob</strong> para publicar en vivo desde cualquier
              celular.
            </span>
          </div>
        )}
      </div>

      {/* Active Tab Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'matrix' && (
          <MatrixTab catalog={catalog} onUpdateCatalog={onUpdateCatalog} />
        )}
        {activeTab === 'branches' && (
          <BranchesTab catalog={catalog} onUpdateCatalog={onUpdateCatalog} />
        )}
        {activeTab === 'lines' && (
          <LinesTab
            catalog={catalog}
            onUpdateCatalog={onUpdateCatalog}
            onOpenCloudinarySettings={() => setActiveTab('settings')}
          />
        )}
        {activeTab === 'products' && (
          <ProductsTab
            catalog={catalog}
            onUpdateCatalog={onUpdateCatalog}
            onOpenCloudinarySettings={() => setActiveTab('settings')}
          />
        )}
        {activeTab === 'banners' && (
          <PromoBannersTab
            catalog={catalog}
            onUpdateCatalog={onUpdateCatalog}
            onOpenCloudinarySettings={() => setActiveTab('settings')}
          />
        )}
        {activeTab === 'qr' && (
          <QrCodesTab
            catalog={catalog}
            onPreviewBranch={(branch) => {
              onPreviewBranch(branch);
            }}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsTab
            catalog={catalog}
            onUpdateCatalog={onUpdateCatalog}
            onNotify={showToast}
          />
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#2F1912] text-[#FDFBF7] px-4 py-3 rounded-xl shadow-xl border border-[#F59A4E]/40 text-xs sm:text-sm font-medium max-w-md">
          {toast}
        </div>
      )}
    </div>
  );
}
