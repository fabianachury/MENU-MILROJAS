import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cloud,
  GripVertical,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { MenuCatalog, Product, ProductVariant } from '../../types/menu';
import { isCloudinaryConfigured, uploadImageToCloudinary } from '../../utils/cloudinary';
import {
  ALL_PRODUCT_TAGS,
  formatPrice,
  getProductTagStyle,
  isProductAvailableInBranch,
  sortProductsInLine,
} from '../../utils/menuHelpers';
import { LineIcon } from '../LineIcon';

interface ProductsTabProps {
  catalog: MenuCatalog;
  onUpdateCatalog: (updater: (prev: MenuCatalog) => MenuCatalog) => void;
  onOpenCloudinarySettings: () => void;
}

const IMAGE_PRESETS = [
  { label: 'Milhoja Clásica', url: '/images/milhoja-clasica.jpg' },
  { label: 'Milhoja Frutos Rojos', url: '/images/milhoja-frutos.jpg' },
  { label: 'Café de Origen', url: '/images/cafe-origen.jpg' },
  { label: 'Brunch Colonial', url: '/images/brunch-colonial.jpg' },
  { label: 'Repostería Artesanal', url: '/images/reposteria-artesanal.jpg' },
  { label: 'Plato Fuerte', url: '/images/plato-fuerte.jpg' },
];

export function ProductsTab({
  catalog,
  onUpdateCatalog,
  onOpenCloudinarySettings,
}: ProductsTabProps) {
  const [search, setSearch] = useState('');
  const [lineFilter, setLineFilter] = useState<string>('all');
  const [editing, setEditing] = useState<Product | null>(null);
  const [editingPosition, setEditingPosition] = useState<number>(1);
  const [allergensText, setAllergensText] = useState('');
  const [customTagInput, setCustomTagInput] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [dragged, setDragged] = useState<{ productId: string; lineId: string } | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cloudinaryReady = isCloudinaryConfigured(catalog.brand.cloudinary);

  const sortedLines = useMemo(
    () => [...catalog.productLines].sort((a, b) => a.order - b.order),
    [catalog.productLines]
  );

  const getOrderedLineProducts = (lineId: string, sourceProducts = catalog.products): Product[] =>
    sortProductsInLine(sourceProducts.filter((p) => p.lineId === lineId));

  const groupedSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedLines
      .filter((line) => lineFilter === 'all' || line.id === lineFilter)
      .map((line) => {
        const allInLine = sortProductsInLine(
          catalog.products.filter((p) => p.lineId === line.id)
        );
        const visible = q
          ? allInLine.filter(
              (p) =>
                p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
            )
          : allInLine;
        return { line, allInLine, visible };
      })
      .filter((g) => (search.trim() ? g.visible.length > 0 : true));
  }, [sortedLines, catalog.products, lineFilter, search]);

  const applyLineProductOrder = (lineId: string, orderedLineProducts: Product[]) => {
    const orderById = new Map<string, number>();
    orderedLineProducts.forEach((p, idx) => orderById.set(p.id, idx + 1));

    onUpdateCatalog((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.lineId === lineId && orderById.has(p.id) ? { ...p, order: orderById.get(p.id)! } : p
      ),
    }));
  };

  const moveProductInLine = (lineId: string, productId: string, delta: -1 | 1) => {
    const ordered = getOrderedLineProducts(lineId);
    const idx = ordered.findIndex((p) => p.id === productId);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= ordered.length) return;
    const next = [...ordered];
    [next[idx], next[target]] = [next[target], next[idx]];
    applyLineProductOrder(lineId, next);
  };

  const moveProductToPosition = (lineId: string, productId: string, posOneBased: number) => {
    const ordered = getOrderedLineProducts(lineId);
    const currentIdx = ordered.findIndex((p) => p.id === productId);
    if (currentIdx < 0) return;
    const targetIdx = Math.max(0, Math.min(ordered.length - 1, posOneBased - 1));
    if (currentIdx === targetIdx) return;
    const next = [...ordered];
    const [moved] = next.splice(currentIdx, 1);
    next.splice(targetIdx, 0, moved);
    applyLineProductOrder(lineId, next);
  };

  const handleDropOnProduct = (targetProduct: Product) => {
    if (!dragged || dragged.productId === targetProduct.id || dragged.lineId !== targetProduct.lineId) {
      setDragged(null);
      setDragOverId(null);
      return;
    }
    const ordered = getOrderedLineProducts(targetProduct.lineId);
    const fromIdx = ordered.findIndex((p) => p.id === dragged.productId);
    const toIdx = ordered.findIndex((p) => p.id === targetProduct.id);
    if (fromIdx >= 0 && toIdx >= 0) {
      const next = [...ordered];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      applyLineProductOrder(targetProduct.lineId, next);
    }
    setDragged(null);
    setDragOverId(null);
  };

  const openNew = () => {
    const defaultLineId =
      lineFilter !== 'all' ? lineFilter : (sortedLines[0]?.id ?? '');
    const branchOverrides: Product['branchOverrides'] = {};
    catalog.branches.forEach((b) => {
      branchOverrides[b.id] = { available: b.enabledLineIds.includes(defaultLineId) };
    });
    const lineCount = getOrderedLineProducts(defaultLineId).length;

    setIsNew(true);
    setAllergensText('');
    setCustomTagInput('');
    setUploadFeedback(null);
    setEditingPosition(lineCount + 1);
    setEditing({
      id: `prod-${Date.now()}`,
      lineId: defaultLineId,
      order: lineCount + 1,
      name: '',
      description: '',
      basePrice: 16000,
      variants: [],
      image: IMAGE_PRESETS[0].url,
      tags: [],
      allergens: [],
      featured: false,
      active: true,
      branchOverrides,
    });
  };

  const openEdit = (product: Product) => {
    const ordered = getOrderedLineProducts(product.lineId);
    const currentPos = Math.max(1, ordered.findIndex((p) => p.id === product.id) + 1);
    setIsNew(false);
    setAllergensText((product.allergens ?? []).join(', '));
    setCustomTagInput('');
    setUploadFeedback(null);
    setEditingPosition(currentPos);
    setEditing({
      ...product,
      variants: product.variants ? product.variants.map((v) => ({ ...v })) : [],
      tags: [...product.tags],
      branchOverrides: { ...product.branchOverrides },
    });
  };

  const addVariantRow = (label = '', price = 0) => {
    if (!editing) return;
    const next: ProductVariant = {
      id: `var-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      price,
    };
    setEditing({
      ...editing,
      variants: [...(editing.variants ?? []), next],
    });
  };

  const addVariantPreset = (labels: string[]) => {
    if (!editing) return;
    const base = editing.basePrice > 0 ? editing.basePrice : 0;
    const rows: ProductVariant[] = labels.map((label, i) => ({
      id: `var-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      label,
      price: i === 0 ? base : 0,
    }));
    setEditing({
      ...editing,
      variants: [...(editing.variants ?? []), ...rows],
    });
  };

  const updateVariantRow = (variantId: string, patch: Partial<ProductVariant>) => {
    if (!editing) return;
    setEditing({
      ...editing,
      variants: (editing.variants ?? []).map((v) =>
        v.id === variantId ? { ...v, ...patch } : v
      ),
    });
  };

  const removeVariantRow = (variantId: string) => {
    if (!editing) return;
    setEditing({
      ...editing,
      variants: (editing.variants ?? []).filter((v) => v.id !== variantId),
    });
  };

  const handleUploadFromDevice = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;

    setUploadingImage(true);
    setUploadFeedback(null);

    try {
      const optimizedUrl = await uploadImageToCloudinary(file, catalog.brand.cloudinary);
      setEditing((prev) => (prev ? { ...prev, image: optimizedUrl } : prev));
      setUploadFeedback({
        ok: true,
        message: 'Foto subida y optimizada en Cloudinary. Guarda el producto para aplicar.',
      });
    } catch (err) {
      setUploadFeedback({
        ok: false,
        message: err instanceof Error ? err.message : 'No se pudo subir la imagen.',
      });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;

    const allergens = allergensText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const cleanedVariants: ProductVariant[] = (editing.variants ?? [])
      .map((v) => ({
        ...v,
        label: v.label.trim(),
        price: Math.max(0, Number(v.price) || 0),
      }))
      .filter((v) => v.label.length > 0);

    const computedBasePrice =
      cleanedVariants.length > 0
        ? Math.min(...cleanedVariants.map((v) => v.price))
        : Math.max(0, Number(editing.basePrice) || 0);

    const normalized: Product = {
      ...editing,
      name: editing.name.trim(),
      description: editing.description.trim(),
      basePrice: computedBasePrice,
      variants: cleanedVariants.length > 0 ? cleanedVariants : undefined,
      allergens,
    };

    onUpdateCatalog((prev) => {
      const withoutThis = prev.products.filter((p) => p.id !== normalized.id);
      const othersInTargetLine = sortProductsInLine(
        withoutThis.filter((p) => p.lineId === normalized.lineId)
      );
      const targetIdx = Math.max(
        0,
        Math.min(othersInTargetLine.length, (editingPosition || othersInTargetLine.length + 1) - 1)
      );
      const nextTargetLine = [...othersInTargetLine];
      nextTargetLine.splice(targetIdx, 0, normalized);

      const orderMap = new Map<string, number>();
      nextTargetLine.forEach((p, idx) => orderMap.set(p.id, idx + 1));

      const updatedBase = isNew
        ? [...prev.products, normalized]
        : prev.products.map((p) => (p.id === normalized.id ? normalized : p));

      return {
        ...prev,
        products: updatedBase.map((p) =>
          p.lineId === normalized.lineId && orderMap.has(p.id)
            ? { ...p, order: orderMap.get(p.id)! }
            : p
        ),
      };
    });
    setEditing(null);
  };

  const handleDelete = (product: Product) => {
    if (!confirm(`¿Eliminar "${product.name}" permanentemente?`)) return;
    onUpdateCatalog((prev) => {
      const remaining = prev.products.filter((p) => p.id !== product.id);
      const remainingInLine = sortProductsInLine(
        remaining.filter((p) => p.lineId === product.lineId)
      );
      const orderMap = new Map<string, number>();
      remainingInLine.forEach((p, idx) => orderMap.set(p.id, idx + 1));

      return {
        ...prev,
        products: remaining.map((p) =>
          p.lineId === product.lineId && orderMap.has(p.id)
            ? { ...p, order: orderMap.get(p.id)! }
            : p
        ),
      };
    });
  };

  const maxPositionForEditingLine = editing
    ? getOrderedLineProducts(editing.lineId).filter((p) => p.id !== editing.id).length + 1
    : 1;

  const isSearching = search.trim().length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#2F1912]">
            Catálogo y Orden de Productos ({catalog.products.length})
          </h2>
          <p className="text-xs sm:text-sm text-[#59392E]">
            Arrastra los productos, cambia su posición <strong>#1, #2...</strong> o usa las flechas{' '}
            <strong>↑ / ↓</strong> dentro de cada sección para definir su orden en la carta.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2F1912] hover:bg-[#C81E1A] text-white text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nuevo producto
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7E5F53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
          />
        </div>
        <select
          value={lineFilter}
          onChange={(e) => setLineFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm text-[#2F1912]"
        >
          <option value="all">Todas las líneas ({catalog.products.length})</option>
          {sortedLines.map((l) => {
            const count = catalog.products.filter((p) => p.lineId === l.id).length;
            return (
              <option key={l.id} value={l.id}>
                {l.name} ({count})
              </option>
            );
          })}
        </select>
      </div>

      {/* Grouped Products List by Section */}
      <div className="space-y-6">
        {groupedSections.map(({ line, allInLine, visible }) => (
          <div key={line.id} className="space-y-3">
            {/* Section Group Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5D8C8]">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#FCE9E7] text-[#C81E1A] flex items-center justify-center shrink-0">
                  <LineIcon icon={line.icon} className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#2F1912] leading-tight">
                    {line.name}
                  </h3>
                  <p className="text-[11px] text-[#7E5F53]">
                    {allInLine.length} {allInLine.length === 1 ? 'producto' : 'productos'}
                  </p>
                </div>
              </div>
              {!isSearching && allInLine.length > 1 && (
                <span className="text-[11px] text-[#7E5F53] hidden sm:inline">
                  Arrastra o usa # / ↑↓ para ordenar esta sección
                </span>
              )}
            </div>

            {visible.length === 0 ? (
              <p className="text-xs text-[#7E5F53] italic px-2 py-3">
                Sin productos en esta línea todavía.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {visible.map((product) => {
                  const posIndex = allInLine.findIndex((p) => p.id === product.id);
                  const activeBranches = catalog.branches.filter((b) =>
                    isProductAvailableInBranch(product, b)
                  );
                  const isDragging = dragged?.productId === product.id;
                  const isDragOver =
                    dragOverId === product.id &&
                    dragged?.productId !== product.id &&
                    dragged?.lineId === product.lineId;

                  return (
                    <div
                      key={product.id}
                      draggable={!isSearching}
                      onDragStart={() =>
                        setDragged({ productId: product.id, lineId: product.lineId })
                      }
                      onDragOver={(e) => {
                        if (dragged?.lineId !== product.lineId) return;
                        e.preventDefault();
                        if (dragOverId !== product.id) setDragOverId(product.id);
                      }}
                      onDragLeave={() => {
                        if (dragOverId === product.id) setDragOverId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropOnProduct(product);
                      }}
                      onDragEnd={() => {
                        setDragged(null);
                        setDragOverId(null);
                      }}
                      className={`bg-white border rounded-2xl p-4 flex gap-3 transition ${
                        isDragOver
                          ? 'border-[#C81E1A] ring-2 ring-[#C81E1A]/20 bg-[#FFFDF9]'
                          : isDragging
                            ? 'border-[#B85A3A] opacity-55'
                            : product.active
                              ? 'border-[#E5D8C8]'
                              : 'border-dashed border-[#E5D8C8] opacity-65'
                      }`}
                    >
                      {/* Drag handle + order controls column */}
                      {!isSearching && (
                        <div className="flex flex-col items-center justify-between gap-1 shrink-0">
                          <span
                            title="Arrastra para reordenar"
                            className="text-[#9E8477] hover:text-[#2F1912] cursor-grab active:cursor-grabbing"
                          >
                            <GripVertical className="w-4 h-4" />
                          </span>
                          <select
                            aria-label={`Posición de ${product.name}`}
                            title="Elegir posición exacta en esta sección"
                            value={posIndex + 1}
                            onChange={(e) =>
                              moveProductToPosition(
                                product.lineId,
                                product.id,
                                Number(e.target.value)
                              )
                            }
                            className="px-1.5 py-0.5 rounded-md bg-[#FAF6F0] border border-[#E5D8C8] text-[11px] font-bold text-[#2F1912] cursor-pointer"
                          >
                            {allInLine.map((_, i) => (
                              <option key={i + 1} value={i + 1}>
                                #{i + 1}
                              </option>
                            ))}
                          </select>
                          <div className="flex flex-col gap-0.5">
                            <button
                              type="button"
                              disabled={posIndex <= 0}
                              onClick={() => moveProductInLine(product.lineId, product.id, -1)}
                              title="Subir posición"
                              className="p-0.5 rounded border border-[#E5D8C8] text-[#59392E] disabled:opacity-30 hover:bg-[#FAF6F0] cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={posIndex >= allInLine.length - 1}
                              onClick={() => moveProductInLine(product.lineId, product.id, 1)}
                              title="Bajar posición"
                              className="p-0.5 rounded border border-[#E5D8C8] text-[#59392E] disabled:opacity-30 hover:bg-[#FAF6F0] cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )}

                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="w-20 h-20 rounded-xl object-contain bg-[#F6F1EA] shrink-0 border border-[#E5D8C8] self-center"
                      />

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="font-serif text-lg font-semibold text-[#2F1912] leading-snug truncate">
                                {product.name}
                              </h4>
                            </div>
                            <span className="text-sm font-bold text-[#C81E1A] shrink-0 text-right">
                              {product.variants && product.variants.length > 0
                                ? `Desde ${formatPrice(Math.min(...product.variants.map((v) => v.price)))}`
                                : formatPrice(product.basePrice)}
                            </span>
                          </div>
                          {product.variants && product.variants.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              {product.variants.map((v) => (
                                <span
                                  key={v.id}
                                  className="px-2 py-0.5 rounded-md bg-[#FAF6F0] border border-[#E5D8C8] text-[10px] font-semibold text-[#2F1912]"
                                >
                                  {v.label}: <span className="text-[#C81E1A]">{formatPrice(v.price)}</span>
                                </span>
                              ))}
                            </div>
                          )}
                          <p className="text-xs text-[#59392E] line-clamp-2 mt-1">
                            {product.description}
                          </p>
                          {product.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {product.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getProductTagStyle(tag)}`}
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[#F2EAE0] flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#7E5F53] truncate">
                            En {activeBranches.length}/{catalog.branches.length} sedes
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEdit(product)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#2F1912] text-[#2F1912] hover:text-white text-xs font-semibold transition cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(product)}
                              className="p-1.5 rounded-lg border border-[#E5D8C8] text-[#7E5F53] hover:text-red-700 hover:border-red-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Product Form Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#1D100C]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#FDFBF7] border border-[#E5D8C8] rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
          >
            <div className="px-6 py-4 bg-[#2F1912] text-white flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold">
                {isNew ? 'Nuevo producto' : `Editar ${editing.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    Nombre del producto *
                  </label>
                  <input
                    required
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    Línea de producto *
                  </label>
                  <select
                    value={editing.lineId}
                    onChange={(e) => {
                      const nextLineId = e.target.value;
                      const nextCount =
                        getOrderedLineProducts(nextLineId).filter((p) => p.id !== editing.id)
                          .length + 1;
                      setEditing({ ...editing, lineId: nextLineId });
                      setEditingPosition(nextCount);
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                  >
                    {sortedLines.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    Posición
                  </label>
                  <select
                    value={Math.min(editingPosition, maxPositionForEditingLine)}
                    onChange={(e) => setEditingPosition(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm font-semibold text-[#2F1912]"
                  >
                    {Array.from({ length: maxPositionForEditingLine }, (_, i) => i + 1).map(
                      (pos) => (
                        <option key={pos} value={pos}>
                          #{pos}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Descripción
                </label>
                <textarea
                  rows={2}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    {(editing.variants ?? []).length > 0
                      ? 'Precio base (automático del menor tamaño)'
                      : 'Precio base (COP) *'}
                  </label>
                  <input
                    required={(editing.variants ?? []).length === 0}
                    disabled={(editing.variants ?? []).length > 0}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={
                      (editing.variants ?? []).length > 0
                        ? Math.min(...(editing.variants ?? []).map((v) => Number(v.price) || 0))
                        : editing.basePrice
                    }
                    onChange={(e) =>
                      setEditing({ ...editing, basePrice: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-white disabled:bg-[#FAF6F0] disabled:text-[#7E5F53] border border-[#E5D8C8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    Alérgenos (separados por coma)
                  </label>
                  <input
                    type="text"
                    value={allergensText}
                    onChange={(e) => setAllergensText(e.target.value)}
                    placeholder="Gluten, Lácteos, Huevo"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                  />
                </div>
              </div>

              {/* Multiple Sizes / Presentations Pricing */}
              <div className="p-4 rounded-2xl bg-[#FFF6F4] border border-[#C81E1A]/20 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-[#A11612] block">
                      Tamaños / Presentaciones con distinto precio (opcional)
                    </label>
                    <p className="text-[11px] text-[#7E5F53]">
                      Ideal para pizzas (Personal / Grande), bebidas o cajas. Si agregas tamaños, se
                      mostrarán todos sus precios claramente en la carta.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(editing.variants ?? []).length === 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => addVariantPreset(['Personal', 'Grande'])}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#FCE9E7] border border-[#E5D8C8] hover:border-[#C81E1A]/40 text-xs font-semibold text-[#2F1912] cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-[#C81E1A]" />
                        Personal / Grande
                      </button>
                      <button
                        type="button"
                        onClick={() => addVariantPreset(['Pequeña', 'Mediana', 'Grande'])}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#FCE9E7] border border-[#E5D8C8] hover:border-[#C81E1A]/40 text-xs font-semibold text-[#2F1912] cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-[#C81E1A]" />
                        Pequeña / Mediana / Grande
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => addVariantRow('', 0)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2F1912] hover:bg-[#C81E1A] text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar tamaño
                  </button>
                </div>

                {(editing.variants ?? []).length > 0 && (
                  <div className="space-y-2">
                    {(editing.variants ?? []).map((variant, idx) => (
                      <div
                        key={variant.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-white border border-[#E5D8C8]"
                      >
                        <div className="sm:col-span-6">
                          <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-0.5">
                            Tamaño / Presentación #{idx + 1} *
                          </label>
                          <input
                            required
                            type="text"
                            value={variant.label}
                            onChange={(e) =>
                              updateVariantRow(variant.id, { label: e.target.value })
                            }
                            placeholder="Ej. Personal (4 porciones), Grande (8 porciones)..."
                            className="w-full px-3 py-1.5 rounded-lg bg-[#FAF6F0]/60 border border-[#E5D8C8] text-xs font-semibold text-[#2F1912]"
                          />
                        </div>
                        <div className="sm:col-span-5">
                          <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-0.5">
                            Precio (COP) *
                          </label>
                          <input
                            required
                            type="number"
                            inputMode="numeric"
                            min={0}
                            step={1}
                            value={variant.price}
                            onChange={(e) =>
                              updateVariantRow(variant.id, { price: Number(e.target.value) })
                            }
                            placeholder="Ej. 24900"
                            className="w-full px-3 py-1.5 rounded-lg bg-[#FAF6F0]/60 border border-[#E5D8C8] text-xs font-semibold text-[#2F1912]"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end sm:pt-4">
                          <button
                            type="button"
                            onClick={() => removeVariantRow(variant.id)}
                            title="Quitar tamaño"
                            className="p-1.5 rounded-lg border border-[#E5D8C8] text-[#7E5F53] hover:text-red-700 hover:border-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Highlight Tags Selector + Custom Tag Input */}
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D8C8] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#2F1912] inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-[#C81E1A]" />
                    Etiquetas para resaltar este producto (opcional)
                  </label>
                  {editing.tags.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, tags: [] })}
                      className="text-[11px] font-medium text-[#7E5F53] hover:text-[#C81E1A] cursor-pointer"
                    >
                      Limpiar todas
                    </button>
                  )}
                </div>

                {/* Currently selected tags */}
                {editing.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {editing.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${getProductTagStyle(tag)}`}
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              tags: editing.tags.filter((t) => t !== tag),
                            })
                          }
                          aria-label={`Quitar etiqueta ${tag}`}
                          className="hover:opacity-70 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Preset quick-toggle pills */}
                <div className="flex flex-wrap gap-1.5">
                  {ALL_PRODUCT_TAGS.map((preset) => {
                    const selected = editing.tags.some(
                      (t) => t.toLowerCase() === preset.toLowerCase()
                    );
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setEditing({
                            ...editing,
                            tags: selected
                              ? editing.tags.filter(
                                  (t) => t.toLowerCase() !== preset.toLowerCase()
                                )
                              : [...editing.tags, preset],
                          });
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                          selected
                            ? 'bg-[#2F1912] text-white border-[#2F1912]'
                            : 'bg-white text-[#59392E] border-[#E5D8C8] hover:border-[#C81E1A]/60'
                        }`}
                      >
                        {selected ? '✓ ' : '+ '}
                        {preset}
                      </button>
                    );
                  })}
                </div>

                {/* Custom tag input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const cleaned = customTagInput.trim();
                        if (!cleaned) return;
                        if (
                          !editing.tags.some(
                            (t) => t.toLowerCase() === cleaned.toLowerCase()
                          )
                        ) {
                          setEditing({ ...editing, tags: [...editing.tags, cleaned] });
                        }
                        setCustomTagInput('');
                      }
                    }}
                    placeholder="O escribe tu propia etiqueta (ej. Edición limitada, 2x1, Familiar)..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-[#E5D8C8] text-xs text-[#2F1912]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const cleaned = customTagInput.trim();
                      if (!cleaned) return;
                      if (
                        !editing.tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())
                      ) {
                        setEditing({ ...editing, tags: [...editing.tags, cleaned] });
                      }
                      setCustomTagInput('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#2F1912] hover:bg-[#C81E1A] text-white text-xs font-semibold transition cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar
                  </button>
                </div>
              </div>

              {/* Image Upload (Cloudinary) + Preview + URL */}
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D8C8] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#2F1912]">
                    Foto del producto
                  </label>
                  {cloudinaryReady ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#354B31] bg-[#E7EFE4] px-2 py-0.5 rounded-full">
                      <Cloud className="w-3 h-3" />
                      Cloudinary activo
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(null);
                        onOpenCloudinarySettings();
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C81E1A] hover:underline cursor-pointer"
                    >
                      <Cloud className="w-3 h-3" />
                      Configurar Cloudinary (2 min) →
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3.5 items-start sm:items-center">
                  <img
                    src={editing.image || IMAGE_PRESETS[0].url}
                    alt="Vista previa"
                    className="w-28 h-22 rounded-xl object-contain border border-[#E5D8C8] bg-[#F6F1EA] shrink-0"
                  />

                  <div className="flex-1 w-full space-y-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,.heic,.heif,.HEIC,.HEIF,.webp,.avif"
                      onChange={handleUploadFromDevice}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={uploadingImage}
                        onClick={() => {
                          if (!cloudinaryReady) {
                            setUploadFeedback({
                              ok: false,
                              message:
                                'Primero ingresa tu Cloud Name y Upload Preset en la pestaña "Textos y Ajustes".',
                            });
                            return;
                          }
                          fileInputRef.current?.click();
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C81E1A] hover:bg-[#A11612] disabled:opacity-60 text-white text-xs font-semibold transition shadow-xs cursor-pointer"
                      >
                        {uploadingImage ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Subiendo a Cloudinary...
                          </>
                        ) : (
                          <>
                            <ImagePlus className="w-4 h-4" />
                            Subir foto desde mi equipo
                          </>
                        )}
                      </button>

                      {!cloudinaryReady && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(null);
                            onOpenCloudinarySettings();
                          }}
                          className="px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] hover:border-[#C81E1A] text-xs font-semibold text-[#2F1912] transition cursor-pointer"
                        >
                          Conectar Cloudinary
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={editing.image}
                      onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                      placeholder="https://res.cloudinary.com/... o /images/mi-foto.jpg"
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs font-mono text-[#59392E]"
                    />
                  </div>
                </div>

                {uploadFeedback && (
                  <div
                    className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                      uploadFeedback.ok
                        ? 'bg-[#E7EFE4] text-[#354B31]'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {uploadFeedback.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{uploadFeedback.message}</span>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-[11px] text-[#7E5F53] mr-1 self-center">
                    Fotos base:
                  </span>
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setEditing({ ...editing, image: preset.url })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer ${
                        editing.image === preset.url
                          ? 'bg-[#2F1912] text-white border-[#2F1912]'
                          : 'bg-white text-[#59392E] border-[#E5D8C8] hover:border-[#C81E1A]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Per-branch availability & AGOTADO quick toggles */}
              <div className="pt-2 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#2F1912]">
                      Disponibilidad y etiqueta «AGOTADO» por sede
                    </label>
                    <p className="text-[11px] text-[#7E5F53]">
                      Activa «Agotado hoy» en cualquier sede para mostrar la etiqueta grande{' '}
                      <strong className="text-[#C81E1A]">AGOTADO</strong> sobre la foto del producto.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...editing.branchOverrides };
                        catalog.branches.forEach((b) => {
                          if (!b.enabledLineIds.includes(editing.lineId)) return;
                          const cur = next[b.id] ?? { available: true };
                          if (cur.available !== false) {
                            next[b.id] = { ...cur, available: true, soldOut: true };
                          }
                        });
                        setEditing({ ...editing, branchOverrides: next });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#FCE9E7] hover:bg-[#C81E1A] text-[#A11612] hover:text-white border border-[#C81E1A]/30 text-[11px] font-semibold transition cursor-pointer"
                    >
                      Agotado en todas
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...editing.branchOverrides };
                        catalog.branches.forEach((b) => {
                          if (next[b.id]?.soldOut) {
                            next[b.id] = { ...next[b.id], soldOut: undefined };
                          }
                        });
                        setEditing({ ...editing, branchOverrides: next });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#FAF6F0] text-[#59392E] border border-[#E5D8C8] text-[11px] font-semibold transition cursor-pointer"
                    >
                      Quitar agotado
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {catalog.branches.map((branch) => {
                    const lineEnabled = branch.enabledLineIds.includes(editing.lineId);
                    const ov = editing.branchOverrides[branch.id];
                    const available = ov ? ov.available !== false : true;
                    const isSoldOut = Boolean(ov?.soldOut);
                    return (
                      <div
                        key={branch.id}
                        className={`p-2.5 rounded-xl border text-xs space-y-2 ${
                          !lineEnabled
                            ? 'bg-[#FAF6F0] border-dashed border-[#E5D8C8] text-[#7E5F53]/60'
                            : available
                              ? isSoldOut
                                ? 'bg-[#FCE9E7]/55 border-[#C81E1A]/45 text-[#2F1912]'
                                : 'bg-[#E7EFE4]/60 border-[#4C6447]/40 text-[#2F1912]'
                              : 'bg-white border-[#E5D8C8] text-[#7E5F53]'
                        }`}
                      >
                        <label
                          className={`flex items-center gap-2 ${
                            lineEnabled ? 'cursor-pointer' : 'cursor-not-allowed'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!lineEnabled}
                            checked={lineEnabled && available}
                            onChange={() =>
                              setEditing({
                                ...editing,
                                branchOverrides: {
                                  ...editing.branchOverrides,
                                  [branch.id]: {
                                    ...editing.branchOverrides[branch.id],
                                    available: !available,
                                  },
                                },
                              })
                            }
                            className="accent-[#4C6447]"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{branch.shortName}</p>
                            {!lineEnabled && (
                              <p className="text-[10px]">Línea desactivada en sede</p>
                            )}
                          </div>
                        </label>

                        {lineEnabled && available && (
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                branchOverrides: {
                                  ...editing.branchOverrides,
                                  [branch.id]: {
                                    ...editing.branchOverrides[branch.id],
                                    available: true,
                                    soldOut: !isSoldOut || undefined,
                                  },
                                },
                              })
                            }
                            className={`w-full py-1 px-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
                              isSoldOut
                                ? 'bg-[#C81E1A] text-white hover:bg-[#A11612] shadow-2xs'
                                : 'bg-white border border-[#E5D8C8] text-[#7E5F53] hover:border-[#C81E1A] hover:text-[#C81E1A]'
                            }`}
                          >
                            {isSoldOut ? 'AGOTADO hoy' : 'Marcar agotado'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2F1912] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.active}
                    onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                    className="accent-[#4C6447] w-4 h-4"
                  />
                  Producto activo globalmente
                </label>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#FAF6F0] border-t border-[#E5D8C8] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#59392E] hover:bg-[#F2EAE0] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={uploadingImage}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#2F1912] hover:bg-[#C81E1A] disabled:opacity-50 text-white cursor-pointer"
              >
                Guardar producto
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
