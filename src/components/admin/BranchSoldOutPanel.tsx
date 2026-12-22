import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Loader2,
  LogOut,
  RotateCcw,
  Search,
  Store,
  X,
} from 'lucide-react';
import type { StorageMode } from '../../hooks/useMenuCatalog';
import type { Branch, MenuCatalog } from '../../types/menu';
import {
  formatPrice,
  getEnabledLinesForBranch,
  getProductsForBranchAndLine,
} from '../../utils/menuHelpers';
import { LineIcon } from '../LineIcon';

interface BranchSoldOutPanelProps {
  catalog: MenuCatalog;
  branch: Branch;
  username: string;
  storageMode: StorageMode;
  onUpdateCatalog: (updater: (prev: MenuCatalog) => MenuCatalog) => void;
  onReloadFromCloud: () => Promise<boolean>;
  onPreviewBranch: (branch: Branch) => void;
  onLogout: () => void;
}

export function BranchSoldOutPanel({
  catalog,
  branch,
  username,
  storageMode,
  onUpdateCatalog,
  onReloadFromCloud,
  onPreviewBranch,
  onLogout,
}: BranchSoldOutPanelProps) {
  const [search, setSearch] = useState('');
  const [onlySoldOut, setOnlySoldOut] = useState(false);
  const [savingProductIds, setSavingProductIds] = useState<Record<string, boolean>>({});
  const [savingLineIds, setSavingLineIds] = useState<Record<string, boolean>>({});
  const [clearingAll, setClearingAll] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const showFeedback = (ok: boolean, message: string) => {
    setFeedback({ ok, message });
    setTimeout(() => {
      setFeedback((cur) => (cur?.message === message ? null : cur));
    }, 3500);
  };

  const enabledLines = useMemo(
    () => getEnabledLinesForBranch(catalog, branch),
    [catalog, branch]
  );

  const sections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enabledLines
      .map((line) => {
        const allProducts = getProductsForBranchAndLine(catalog, branch, line.id);
        const soldOutCount = allProducts.filter((rp) => rp.soldOut).length;
        const allSoldOut = allProducts.length > 0 && soldOutCount === allProducts.length;
        const lineMatchesSearch = !q || line.name.toLowerCase().includes(q);
        const filtered = allProducts.filter((rp) => {
          if (onlySoldOut && !rp.soldOut) return false;
          if (!q || lineMatchesSearch) return true;
          return (
            rp.product.name.toLowerCase().includes(q) ||
            rp.product.description.toLowerCase().includes(q)
          );
        });
        return {
          line,
          allProducts,
          products: filtered,
          totalInLine: allProducts.length,
          soldOutCount,
          allSoldOut,
        };
      })
      .filter((s) => s.products.length > 0);
  }, [catalog, branch, enabledLines, search, onlySoldOut]);

  const soldOutProductIds = useMemo(() => {
    const ids: string[] = [];
    for (const line of enabledLines) {
      const prods = getProductsForBranchAndLine(catalog, branch, line.id);
      for (const rp of prods) {
        if (rp.soldOut) ids.push(rp.product.id);
      }
    }
    return ids;
  }, [catalog, branch, enabledLines]);

  const applyLocalSoldOutUpdates = (updates: Array<{ productId: string; soldOut: boolean }>) => {
    const map = new Map(updates.map((u) => [u.productId, u.soldOut]));
    onUpdateCatalog((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (!map.has(p.id)) return p;
        const nextSoldOut = map.get(p.id)!;
        const existing = p.branchOverrides[branch.id] ?? { available: true };
        return {
          ...p,
          branchOverrides: {
            ...p.branchOverrides,
            [branch.id]: {
              ...existing,
              available: existing.available !== false,
              soldOut: nextSoldOut ? true : undefined,
            },
          },
        };
      }),
    }));
  };

  const persistSoldOutUpdates = async (
    updates: Array<{ productId: string; soldOut: boolean }>,
    successMsg: string
  ) => {
    applyLocalSoldOutUpdates(updates);

    if (storageMode !== 'cloud') {
      showFeedback(true, `${successMsg} (modo local)`);
      return true;
    }

    try {
      const res = await fetch('/api/menu', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        await onReloadFromCloud();
        showFeedback(
          false,
          data?.error || 'No se pudo guardar el cambio en la nube. Intenta nuevamente.'
        );
        return false;
      }
      showFeedback(true, successMsg);
      return true;
    } catch {
      await onReloadFromCloud();
      showFeedback(false, 'Error de conexión. Verifica tu internet e intenta nuevamente.');
      return false;
    }
  };

  const handleToggleProduct = async (
    productId: string,
    productName: string,
    currentlySoldOut: boolean,
    lineId: string
  ) => {
    if (savingProductIds[productId] || savingLineIds[lineId] || clearingAll) return;
    setSavingProductIds((prev) => ({ ...prev, [productId]: true }));
    const nextSoldOut = !currentlySoldOut;
    try {
      await persistSoldOutUpdates(
        [{ productId, soldOut: nextSoldOut }],
        nextSoldOut
          ? `"${productName}" marcado como AGOTADO POR HOY en vivo.`
          : `"${productName}" habilitado nuevamente como disponible en vivo.`
      );
    } finally {
      setSavingProductIds((prev) => {
        const next = { ...prev };
        delete next[productId];
        return next;
      });
    }
  };

  const handleToggleEntireLine = async (
    lineId: string,
    lineName: string,
    productIdsInLine: string[],
    currentlyAllSoldOut: boolean
  ) => {
    if (productIdsInLine.length === 0 || savingLineIds[lineId] || clearingAll) return;
    const nextSoldOut = !currentlyAllSoldOut;
    setSavingLineIds((prev) => ({ ...prev, [lineId]: true }));
    try {
      const updates = productIdsInLine.map((productId) => ({
        productId,
        soldOut: nextSoldOut,
      }));
      await persistSoldOutUpdates(
        updates,
        nextSoldOut
          ? `Toda la línea "${lineName}" (${productIdsInLine.length} productos) marcada como AGOTADO POR HOY en vivo.`
          : `Toda la línea "${lineName}" quedó disponible nuevamente en vivo.`
      );
    } finally {
      setSavingLineIds((prev) => {
        const next = { ...prev };
        delete next[lineId];
        return next;
      });
    }
  };

  const handleClearAllSoldOut = async () => {
    if (soldOutProductIds.length === 0 || clearingAll) return;
    if (
      !confirm(
        `¿Quitar la etiqueta "AGOTADO POR HOY" de los ${soldOutProductIds.length} productos en ${branch.shortName}?`
      )
    ) {
      return;
    }
    setClearingAll(true);
    try {
      const updates = soldOutProductIds.map((productId) => ({ productId, soldOut: false }));
      const ok = await persistSoldOutUpdates(
        updates,
        `Todos los productos de ${branch.shortName} quedaron disponibles en vivo.`
      );
      if (ok) setOnlySoldOut(false);
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col">
      {/* Restricted Branch Staff Top Header */}
      <header className="sticky top-0 z-30 bg-[#2F1912] text-[#FDFBF7] border-b-2 border-[#C81E1A] shadow-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {catalog.brand.logoImage && (
              <img
                src={catalog.brand.logoImage}
                alt={catalog.brand.name}
                className="w-10 h-10 object-contain shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] font-bold text-[#F59A4E]">
                <Store className="w-3 h-3 shrink-0" />
                <span className="truncate">Control de Agotados · @{username}</span>
              </div>
              <h1 className="font-serif text-xl sm:text-2xl font-bold leading-tight truncate">
                {branch.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onPreviewBranch(branch)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ver carta</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C81E1A] hover:bg-[#A11612] text-white text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Live feedback toast */}
        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-medium flex items-center gap-2.5 shadow-xs ${
              feedback.ok
                ? 'bg-[#E7EFE4] border-[#4C6447]/35 text-[#2E442A]'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#354B31]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Guidance + Search & Quick Filters */}
        <div className="bg-white border border-[#E5D8C8] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#2F1912]">
              Productos y líneas de {branch.shortName}
            </h2>
            <p className="text-xs sm:text-sm text-[#59392E] mt-1">
              Puedes marcar como <strong>AGOTADO POR HOY</strong> un{' '}
              <strong>producto individual</strong> o una{' '}
              <strong>línea completa en un solo toque</strong>. Cada cambio se refleja en vivo al
              instante solo para tu sede.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7E5F53] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar producto o línea de tu sede..."
                className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-[#FAF6F0] border border-[#E5D8C8] text-sm focus:outline-none focus:border-[#2F1912]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7E5F53] hover:text-[#2F1912] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlySoldOut((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  onlySoldOut
                    ? 'bg-neutral-900 border-neutral-900 text-white'
                    : soldOutProductIds.length > 0
                      ? 'bg-neutral-100 border-neutral-300 text-neutral-800'
                      : 'bg-white border-[#E5D8C8] text-[#59392E]'
                }`}
              >
                <Ban className="w-3.5 h-3.5" />
                Agotados ({soldOutProductIds.length})
              </button>

              {soldOutProductIds.length > 0 && (
                <button
                  type="button"
                  disabled={clearingAll}
                  onClick={handleClearAllSoldOut}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#E5D8C8] hover:border-neutral-800 hover:text-neutral-900 disabled:opacity-50 text-xs font-semibold text-[#2F1912] transition cursor-pointer"
                >
                  {clearingAll ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" />
                  )}
                  Habilitar todos
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Product List grouped by enabled branch lines */}
        {sections.length === 0 ? (
          <div className="bg-white border border-[#E5D8C8] rounded-2xl p-10 text-center space-y-2">
            <p className="font-serif text-2xl font-semibold text-[#2F1912]">
              {onlySoldOut
                ? 'No hay productos agotados en tu sede'
                : 'No se encontraron productos con esa búsqueda'}
            </p>
            {(onlySoldOut || search) && (
              <button
                type="button"
                onClick={() => {
                  setOnlySoldOut(false);
                  setSearch('');
                }}
                className="mt-2 px-4 py-2 rounded-xl bg-[#2F1912] text-white text-xs font-semibold cursor-pointer"
              >
                Ver todos los productos
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {sections.map(({ line, allProducts, products, totalInLine, soldOutCount, allSoldOut }) => {
              const lineBusy = Boolean(savingLineIds[line.id]) || clearingAll;
              const allIdsInLine = allProducts.map((rp) => rp.product.id);

              return (
                <section key={line.id} className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          allSoldOut
                            ? 'bg-neutral-200 text-neutral-600'
                            : 'bg-[#FCE9E7] text-[#C81E1A]'
                        }`}
                      >
                        <LineIcon icon={line.icon} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif text-2xl font-bold text-[#2F1912] leading-tight">
                            {line.name}
                          </h3>
                          {soldOutCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-neutral-200 text-neutral-700">
                              {allSoldOut
                                ? 'Línea agotada'
                                : `${soldOutCount}/${totalInLine} agotados`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={lineBusy}
                      onClick={() =>
                        handleToggleEntireLine(line.id, line.name, allIdsInLine, allSoldOut)
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition cursor-pointer shrink-0 disabled:opacity-60 ${
                        allSoldOut
                          ? 'bg-[#E7EFE4] hover:bg-[#D4E4CE] text-[#2E442A] border border-[#4C6447]/35'
                          : 'bg-neutral-900 hover:bg-neutral-800 text-white shadow-xs'
                      }`}
                    >
                      {lineBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : allSoldOut ? (
                        <RotateCcw className="w-3.5 h-3.5" />
                      ) : (
                        <Ban className="w-3.5 h-3.5" />
                      )}
                      <span>{allSoldOut ? 'Habilitar toda la línea' : 'Agotar toda la línea'}</span>
                    </button>
                  </div>

                  <div className="bg-white border border-[#E5D8C8] rounded-2xl divide-y divide-[#F2EAE0] overflow-hidden shadow-xs">
                    {products.map(({ product, price, variants, soldOut }) => {
                      const isBusy =
                        Boolean(savingProductIds[product.id]) || lineBusy;
                      const hasVariants = Boolean(variants && variants.length > 0);
                      return (
                        <div
                          key={product.id}
                          className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-colors ${
                            soldOut ? 'bg-neutral-100/75' : 'hover:bg-[#FDFBF7]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-[#F6F1EA] border border-[#E5D8C8] shrink-0">
                              <img
                                src={product.image}
                                alt={product.name}
                                loading="lazy"
                                className={`w-full h-full object-cover transition ${
                                  soldOut ? 'grayscale contrast-95 opacity-60' : ''
                                }`}
                              />
                              {soldOut && (
                                <span className="absolute inset-0 bg-black/25 flex items-center justify-center text-[8px] font-bold text-white tracking-wider uppercase text-center px-0.5 leading-tight">
                                  AGOTADO
                                </span>
                              )}
                            </div>

                            <div className="min-w-0">
                              <p
                                className={`font-semibold text-sm sm:text-base leading-snug truncate ${
                                  soldOut ? 'text-neutral-500' : 'text-[#2F1912]'
                                }`}
                              >
                                {product.name}
                              </p>
                              <p className="text-xs text-[#7E5F53] mt-0.5">
                                {hasVariants
                                  ? `Desde ${formatPrice(price)}`
                                  : formatPrice(price)}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleToggleProduct(product.id, product.name, soldOut, line.id)
                            }
                            className={`inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shrink-0 transition cursor-pointer disabled:opacity-60 ${
                              soldOut
                                ? 'bg-neutral-900 hover:bg-neutral-800 text-white shadow-sm'
                                : 'bg-[#E7EFE4] hover:bg-[#D4E4CE] text-[#2E442A] border border-[#4C6447]/30'
                            }`}
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : soldOut ? (
                              <Ban className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>{soldOut ? 'AGOTADO POR HOY' : 'Disponible'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
