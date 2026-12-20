import { useMemo, useState } from 'react';
import {
  Ban,
  Check,
  ChevronDown,
  ChevronRight,
  DollarSign,
  Minus,
  RotateCcw,
  Search,
  Slash,
  X,
} from 'lucide-react';
import type { Branch, MenuCatalog, Product } from '../../types/menu';
import { formatPrice, sortProductsInLine } from '../../utils/menuHelpers';
import { LineIcon } from '../LineIcon';

interface MatrixTabProps {
  catalog: MenuCatalog;
  onUpdateCatalog: (updater: (prev: MenuCatalog) => MenuCatalog) => void;
}

export function MatrixTab({ catalog, onUpdateCatalog }: MatrixTabProps) {
  const [search, setSearch] = useState('');
  const [lineFilter, setLineFilter] = useState<string>('all');
  const [onlySoldOut, setOnlySoldOut] = useState(false);
  const [collapsedLines, setCollapsedLines] = useState<Record<string, boolean>>({});
  const [editingCell, setEditingCell] = useState<{
    productId: string;
    branchId: string;
    priceInput: string;
    variantPriceInputs: Record<string, string>;
    labelInput: string;
  } | null>(null);

  const sortedLines = useMemo(
    () => [...catalog.productLines].sort((a, b) => a.order - b.order),
    [catalog.productLines]
  );

  const soldOutCount = useMemo(() => {
    let total = 0;
    for (const p of catalog.products) {
      for (const b of catalog.branches) {
        const ov = p.branchOverrides[b.id];
        if (b.enabledLineIds.includes(p.lineId) && ov?.available !== false && ov?.soldOut) {
          total += 1;
        }
      }
    }
    return total;
  }, [catalog.products, catalog.branches]);

  const visibleGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedLines
      .filter((line) => lineFilter === 'all' || line.id === lineFilter)
      .map((line) => {
        const lineProducts = sortProductsInLine(
          catalog.products.filter((p) => {
            if (p.lineId !== line.id) return false;
            if (onlySoldOut) {
              const hasAnySoldOut = catalog.branches.some((b) => {
                const ov = p.branchOverrides[b.id];
                return b.enabledLineIds.includes(p.lineId) && ov?.available !== false && ov?.soldOut;
              });
              if (!hasAnySoldOut) return false;
            }
            if (!q) return true;
            return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
          })
        );
        return { line, lineProducts };
      })
      .filter(({ lineProducts }) => (!search.trim() && !onlySoldOut) || lineProducts.length > 0);
  }, [sortedLines, catalog.products, catalog.branches, lineFilter, search, onlySoldOut]);

  const toggleCollapse = (lineId: string) => {
    setCollapsedLines((prev) => ({ ...prev, [lineId]: !prev[lineId] }));
  };

  const setAllCollapsed = (collapsed: boolean) => {
    const next: Record<string, boolean> = {};
    sortedLines.forEach((l) => {
      next[l.id] = collapsed;
    });
    setCollapsedLines(next);
  };

  const toggleLineInBranch = (branchId: string, lineId: string) => {
    onUpdateCatalog((prev) => ({
      ...prev,
      branches: prev.branches.map((b) => {
        if (b.id !== branchId) return b;
        const exists = b.enabledLineIds.includes(lineId);
        return {
          ...b,
          enabledLineIds: exists
            ? b.enabledLineIds.filter((id) => id !== lineId)
            : [...b.enabledLineIds, lineId],
        };
      }),
    }));
  };

  const toggleProductInBranch = (product: Product, branch: Branch) => {
    const current = product.branchOverrides[branch.id];
    const currentlyAvailable = current ? current.available !== false : true;
    const nextAvailable = !currentlyAvailable;

    onUpdateCatalog((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== product.id) return p;
        return {
          ...p,
          branchOverrides: {
            ...p.branchOverrides,
            [branch.id]: {
              ...p.branchOverrides[branch.id],
              available: nextAvailable,
            },
          },
        };
      }),
    }));
  };

  const toggleSoldOutInBranch = (product: Product, branch: Branch) => {
    const current = product.branchOverrides[branch.id];
    const nextSoldOut = !Boolean(current?.soldOut);

    onUpdateCatalog((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== product.id) return p;
        const existing = p.branchOverrides[branch.id] ?? { available: true };
        return {
          ...p,
          branchOverrides: {
            ...p.branchOverrides,
            [branch.id]: {
              ...existing,
              available: existing.available !== false,
              soldOut: nextSoldOut || undefined,
            },
          },
        };
      }),
    }));
  };

  const clearAllSoldOut = () => {
    if (soldOutCount === 0) return;
    if (!confirm('¿Quitar la etiqueta "AGOTADO" de todos los productos en todas las sedes?')) {
      return;
    }
    onUpdateCatalog((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        const nextOverrides: Product['branchOverrides'] = {};
        let changed = false;
        Object.entries(p.branchOverrides).forEach(([branchId, ov]) => {
          if (ov.soldOut) {
            changed = true;
            nextOverrides[branchId] = { ...ov, soldOut: undefined };
          } else {
            nextOverrides[branchId] = ov;
          }
        });
        return changed ? { ...p, branchOverrides: nextOverrides } : p;
      }),
    }));
    setOnlySoldOut(false);
  };

  const saveCellOverride = () => {
    if (!editingCell) return;
    const parsedPrice = Number(editingCell.priceInput.replace(/[^\d]/g, ''));
    const variantOverrides: Record<string, number> = {};
    Object.entries(editingCell.variantPriceInputs).forEach(([varId, raw]) => {
      const val = Number(raw.replace(/[^\d]/g, ''));
      if (val > 0) variantOverrides[varId] = val;
    });
    const hasVariantOverrides = Object.keys(variantOverrides).length > 0;

    onUpdateCatalog((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== editingCell.productId) return p;
        const existing = p.branchOverrides[editingCell.branchId] ?? { available: true };
        return {
          ...p,
          branchOverrides: {
            ...p.branchOverrides,
            [editingCell.branchId]: {
              ...existing,
              available: existing.available !== false,
              priceOverride: parsedPrice > 0 ? parsedPrice : undefined,
              variantPriceOverrides: hasVariantOverrides ? variantOverrides : undefined,
              statusLabel: editingCell.labelInput.trim() || undefined,
            },
          },
        };
      }),
    }));
    setEditingCell(null);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#FDFBF7] border border-[#E5D8C8] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#2F1912]">
              Matriz de Disponibilidad y Precios por Sede
            </h2>
            <p className="text-xs sm:text-sm text-[#59392E] mt-1">
              Controla qué <strong>líneas completas</strong> y qué{' '}
              <strong>productos individuales</strong> maneja cada sede. Usa el buscador o colapsa
              líneas para navegar rápido entre tus productos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#59392E] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-md bg-[#E7EFE4] text-[#354B31] flex items-center justify-center">
                <Check className="w-3.5 h-3.5" />
              </span>
              Disponible
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-md bg-[#C81E1A] text-white flex items-center justify-center">
                <Ban className="w-3.5 h-3.5" />
              </span>
              Agotado hoy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-md bg-[#F2EAE0] text-[#7E5F53] flex items-center justify-center">
                <Minus className="w-3.5 h-3.5" />
              </span>
              Oculto
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-md bg-[#FAF6F0] text-[#7E5F53]/60 border border-dashed border-[#E5D8C8] flex items-center justify-center">
                <Slash className="w-3 h-3" />
              </span>
              Sin línea
            </span>
          </div>
        </div>

        {/* Filter bar optimized for 8 lines / 150 products */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-2 border-t border-[#F2EAE0]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#7E5F53] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto en la matriz..."
              className="w-full pl-10 pr-8 py-2 rounded-xl bg-white border border-[#E5D8C8] text-xs sm:text-sm"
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

          <select
            value={lineFilter}
            onChange={(e) => setLineFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-xs sm:text-sm text-[#2F1912]"
          >
            <option value="all">Todas las líneas ({sortedLines.length})</option>
            {sortedLines.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOnlySoldOut((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                onlySoldOut
                  ? 'bg-[#C81E1A] border-[#C81E1A] text-white'
                  : soldOutCount > 0
                    ? 'bg-[#FCE9E7] border-[#C81E1A]/35 text-[#A11612] hover:bg-[#FAD6D2]'
                    : 'bg-white border-[#E5D8C8] text-[#59392E] hover:bg-[#FAF6F0]'
              }`}
            >
              <Ban className="w-3.5 h-3.5" />
              Agotados ({soldOutCount})
            </button>
            {soldOutCount > 0 && (
              <button
                type="button"
                onClick={clearAllSoldOut}
                title="Quitar etiqueta AGOTADO de todos los productos"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] hover:border-[#C81E1A] hover:text-[#C81E1A] text-xs font-medium text-[#59392E] transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Limpiar agotados
              </button>
            )}
            <button
              type="button"
              onClick={() => setAllCollapsed(false)}
              className="px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] hover:bg-[#FAF6F0] text-xs font-medium text-[#59392E] cursor-pointer"
            >
              Expandir todo
            </button>
            <button
              type="button"
              onClick={() => setAllCollapsed(true)}
              className="px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] hover:bg-[#FAF6F0] text-xs font-medium text-[#59392E] cursor-pointer"
            >
              Solo líneas
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5D8C8] rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-[#2F1912] text-[#FDFBF7]">
                <th className="py-4 px-5 text-xs uppercase tracking-wider font-semibold w-[36%]">
                  Línea / Producto (Precio base)
                </th>
                {catalog.branches.map((branch) => (
                  <th key={branch.id} className="py-4 px-4 text-center">
                    <p className="font-serif text-lg font-semibold leading-tight">
                      {branch.shortName}
                    </p>
                    <p className="text-[11px] font-normal text-[#F59A4E] mt-0.5">
                      {branch.active ? `${branch.enabledLineIds.length} líneas` : 'Sede inactiva'}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EAE0]">
              {visibleGroups.map(({ line, lineProducts }) => (
                <FragmentGroup
                  key={line.id}
                  line={line}
                  lineProducts={lineProducts}
                  branches={catalog.branches}
                  collapsed={Boolean(collapsedLines[line.id]) && !search.trim() && !onlySoldOut}
                  onToggleCollapse={() => toggleCollapse(line.id)}
                  onToggleLine={toggleLineInBranch}
                  onToggleProduct={toggleProductInBranch}
                  onToggleSoldOut={toggleSoldOutInBranch}
                  onEditOverride={(product, branch) => {
                    const ov = product.branchOverrides[branch.id];
                    const variantPriceInputs: Record<string, string> = {};
                    (product.variants ?? []).forEach((v) => {
                      const vOv = ov?.variantPriceOverrides?.[v.id];
                      variantPriceInputs[v.id] = vOv ? String(vOv) : '';
                    });
                    setEditingCell({
                      productId: product.id,
                      branchId: branch.id,
                      priceInput: ov?.priceOverride ? String(ov.priceOverride) : '',
                      variantPriceInputs,
                      labelInput: ov?.statusLabel ?? '',
                    });
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cell Price/Label Override Modal */}
      {editingCell && (() => {
        const editingProduct = catalog.products.find((p) => p.id === editingCell.productId);
        const editingVariants = editingProduct?.variants ?? [];
        return (
        <div
          className="fixed inset-0 z-50 bg-[#1D100C]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingCell(null)}
        >
          <div
            className="w-full max-w-md bg-[#FDFBF7] border border-[#E5D8C8] rounded-2xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-2xl font-semibold text-[#2F1912]">
              Ajuste específico por sede
            </h3>
            <p className="text-xs text-[#59392E]">
              Deja el precio vacío para usar el precio base del producto.
            </p>
            <div className="space-y-3">
              {editingVariants.length > 0 ? (
                editingVariants.map((variant) => (
                  <div key={variant.id}>
                    <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                      Precio especial · {variant.label} (Base: {formatPrice(variant.price)})
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1}
                      value={editingCell.variantPriceInputs[variant.id] ?? ''}
                      onChange={(e) =>
                        setEditingCell({
                          ...editingCell,
                          variantPriceInputs: {
                            ...editingCell.variantPriceInputs,
                            [variant.id]: e.target.value,
                          },
                        })
                      }
                      placeholder={`Vacío = ${variant.price}`}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm focus:outline-none focus:border-[#C81E1A]"
                    />
                  </div>
                ))
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    Precio especial en esta sede (COP)
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={editingCell.priceInput}
                    onChange={(e) =>
                      setEditingCell({ ...editingCell, priceInput: e.target.value })
                    }
                    placeholder="Ej. 18000 (vacío = precio base)"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm focus:outline-none focus:border-[#C81E1A]"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Etiqueta especial en esta sede (opcional)
                </label>
                <input
                  type="text"
                  value={editingCell.labelInput}
                  onChange={(e) =>
                    setEditingCell({ ...editingCell, labelInput: e.target.value })
                  }
                  placeholder="Ej. Exclusivo sede, Solo fines de semana"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm focus:outline-none focus:border-[#C81E1A]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#59392E] hover:bg-[#F2EAE0] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={saveCellOverride}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#C81E1A] hover:bg-[#A11612] text-white cursor-pointer"
              >
                Guardar ajuste
              </button>
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
}

interface FragmentGroupProps {
  line: MenuCatalog['productLines'][number];
  lineProducts: Product[];
  branches: Branch[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onToggleLine: (branchId: string, lineId: string) => void;
  onToggleProduct: (product: Product, branch: Branch) => void;
  onToggleSoldOut: (product: Product, branch: Branch) => void;
  onEditOverride: (product: Product, branch: Branch) => void;
}

function FragmentGroup({
  line,
  lineProducts,
  branches,
  collapsed,
  onToggleCollapse,
  onToggleLine,
  onToggleProduct,
  onToggleSoldOut,
  onEditOverride,
}: FragmentGroupProps) {
  return (
    <>
      {/* Line Row */}
      <tr className="bg-[#FAF6F0]">
        <td className="py-3 px-5">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex items-center gap-2 text-left cursor-pointer group"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4 text-[#7E5F53] group-hover:text-[#C81E1A]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#7E5F53] group-hover:text-[#C81E1A]" />
            )}
            <span className="w-7 h-7 rounded-lg bg-[#FCE9E7] text-[#C81E1A] flex items-center justify-center shrink-0">
              <LineIcon icon={line.icon} className="w-4 h-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#2F1912] group-hover:text-[#C81E1A]">
                {line.name}
              </p>
              <p className="text-[11px] text-[#7E5F53]">{lineProducts.length} productos</p>
            </div>
          </button>
        </td>
        {branches.map((branch) => {
          const lineEnabled = branch.enabledLineIds.includes(line.id);
          return (
            <td key={branch.id} className="py-3 px-4 text-center">
              <button
                type="button"
                onClick={() => onToggleLine(branch.id, line.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  lineEnabled
                    ? 'bg-[#2F1912] text-[#FEF1E4] hover:bg-[#C81E1A]'
                    : 'bg-white border border-[#E5D8C8] text-[#7E5F53] hover:border-[#C81E1A]'
                }`}
              >
                {lineEnabled ? 'Línea activa' : 'Línea inactiva'}
              </button>
            </td>
          );
        })}
      </tr>

      {/* Product Rows */}
      {!collapsed &&
        lineProducts.map((product) => (
          <tr key={product.id} className="hover:bg-[#FDFBF7] transition-colors">
            <td className="py-3 px-5 pl-11">
              <div className="flex items-center gap-3">
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                  className="w-9 h-9 rounded-lg object-cover shrink-0 border border-[#E5D8C8]"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#2F1912] truncate">
                    {product.name}
                    {!product.active && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                        Global inactivo
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[#7E5F53]">
                    {product.variants && product.variants.length > 0
                      ? `${product.variants.length} tamaños · Desde ${formatPrice(Math.min(...product.variants.map((v) => v.price)))}`
                      : `Base: ${formatPrice(product.basePrice)}`}
                  </p>
                </div>
              </div>
            </td>

            {branches.map((branch) => {
              const lineEnabled = branch.enabledLineIds.includes(line.id);
              const ov = product.branchOverrides[branch.id];
              const available = ov ? ov.available !== false : true;
              const isSoldOut = Boolean(ov?.soldOut);
              const hasVariants = Boolean(product.variants && product.variants.length > 0);
              const effectivePrice = hasVariants
                ? Math.min(
                    ...(product.variants ?? []).map(
                      (v) => ov?.variantPriceOverrides?.[v.id] ?? v.price
                    )
                  )
                : (ov?.priceOverride ?? product.basePrice);
              const hasAnyOverride = Boolean(
                ov?.priceOverride ||
                  ov?.statusLabel ||
                  (ov?.variantPriceOverrides && Object.keys(ov.variantPriceOverrides).length > 0)
              );

              if (!lineEnabled) {
                return (
                  <td key={branch.id} className="py-3 px-4 text-center">
                    <span
                      title="Activa la línea primero en esta sede"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF6F0] border border-dashed border-[#E5D8C8] text-[11px] text-[#7E5F53]/60"
                    >
                      <Slash className="w-3 h-3" />
                      Sin línea
                    </span>
                  </td>
                );
              }

              return (
                <td key={branch.id} className="py-3 px-4 text-center">
                  <div className="inline-flex flex-col items-center gap-1.5">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleProduct(product, branch)}
                        title={available ? 'Ocultar en esta sede' : 'Habilitar en esta sede'}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          available
                            ? isSoldOut
                              ? 'bg-[#FCE9E7] text-[#A11612] border border-[#C81E1A]/30 hover:bg-[#FAD6D2]'
                              : 'bg-[#E7EFE4] text-[#354B31] hover:bg-[#D4E4CE]'
                            : 'bg-[#F2EAE0] text-[#7E5F53] hover:bg-[#E5D8C8]'
                        }`}
                      >
                        {available ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            {hasVariants
                              ? `Desde ${formatPrice(effectivePrice)}`
                              : formatPrice(effectivePrice)}
                          </>
                        ) : (
                          <>
                            <Minus className="w-3.5 h-3.5" />
                            Oculto
                          </>
                        )}
                      </button>

                      {available && (
                        <button
                          type="button"
                          onClick={() => onEditOverride(product, branch)}
                          title="Ajustar precio o etiqueta especial en esta sede"
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                            hasAnyOverride
                              ? 'bg-[#FEF1E4] border-[#E46F18] text-[#C95B10]'
                              : 'bg-white border-[#E5D8C8] text-[#7E5F53] hover:border-[#C81E1A] hover:text-[#C81E1A]'
                          }`}
                        >
                          <DollarSign className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {available && (
                      <button
                        type="button"
                        onClick={() => onToggleSoldOut(product, branch)}
                        title={
                          isSoldOut
                            ? 'Quitar etiqueta AGOTADO en esta sede'
                            : 'Marcar como AGOTADO hoy en esta sede'
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                          isSoldOut
                            ? 'bg-[#C81E1A] text-white shadow-xs hover:bg-[#A11612]'
                            : 'bg-white border border-[#E5D8C8] text-[#7E5F53] hover:border-[#C81E1A] hover:text-[#C81E1A]'
                        }`}
                      >
                        <Ban className="w-3 h-3" />
                        {isSoldOut ? 'AGOTADO' : 'Marcar agotado'}
                      </button>
                    )}
                  </div>
                  {available && ov?.statusLabel && (
                    <p className="text-[10px] text-[#C81E1A] font-medium mt-1">{ov.statusLabel}</p>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
    </>
  );
}
