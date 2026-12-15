import { useRef, useState } from 'react';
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
  Trash2,
  X,
} from 'lucide-react';
import type { LineIconKey, MenuCatalog, ProductLine } from '../../types/menu';
import { isCloudinaryConfigured, uploadImageToCloudinary } from '../../utils/cloudinary';
import { sortProductsInLine } from '../../utils/menuHelpers';
import { LineIcon } from '../LineIcon';

interface LinesTabProps {
  catalog: MenuCatalog;
  onUpdateCatalog: (updater: (prev: MenuCatalog) => MenuCatalog) => void;
  onOpenCloudinarySettings?: () => void;
}

const ICON_OPTIONS: { key: LineIconKey; label: string }[] = [
  { key: 'layers', label: 'Milhojas / Capas' },
  { key: 'croissant', label: 'Repostería / Horno' },
  { key: 'cake-slice', label: 'Tortas / Postres' },
  { key: 'cake', label: 'Pasteles / Celebración' },
  { key: 'cookie', label: 'Galletas / Snacks' },
  { key: 'donut', label: 'Donas / Dulces' },
  { key: 'ice-cream', label: 'Helados / Postres fríos' },
  { key: 'popsicle', label: 'Paletas / Granizados' },
  { key: 'candy', label: 'Confitería / Dulces' },
  { key: 'cherry', label: 'Frutos rojos' },
  { key: 'pizza', label: 'Pizzas' },
  { key: 'sandwich', label: 'Sándwiches / Paninis' },
  { key: 'beef', label: 'Carnes / Parrilla' },
  { key: 'drumstick', label: 'Pollo / Aves' },
  { key: 'fish', label: 'Pescados / Trucha' },
  { key: 'soup', label: 'Sopas / Caldos' },
  { key: 'salad', label: 'Ensaladas / Frescos' },
  { key: 'egg-fried', label: 'Huevos / Desayunos' },
  { key: 'wheat', label: 'Panadería / Masa madre' },
  { key: 'utensils', label: 'Cocina / Platos' },
  { key: 'chef-hat', label: 'Especial del Chef' },
  { key: 'flame', label: 'Horno de leña' },
  { key: 'coffee', label: 'Cafetería / Calientes' },
  { key: 'glass', label: 'Bebidas frías' },
  { key: 'citrus', label: 'Limonadas / Jugos' },
  { key: 'milk', label: 'Malteadas / Lácteos' },
  { key: 'wine', label: 'Vinos' },
  { key: 'martini', label: 'Cócteles' },
  { key: 'beer', label: 'Cervezas' },
  { key: 'sun', label: 'Brunch / Mañanas' },
  { key: 'leaf', label: 'Vegetariano / Natural' },
  { key: 'gift', label: 'Cajas / Para regalar' },
  { key: 'sparkles', label: 'Especiales' },
];

export function LinesTab({
  catalog,
  onUpdateCatalog,
  onOpenCloudinarySettings,
}: LinesTabProps) {
  const [editing, setEditing] = useState<ProductLine | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const coverInputRef = useRef<HTMLInputElement>(null);

  const cloudinaryReady = isCloudinaryConfigured(catalog.brand.cloudinary);
  const sortedLines = [...catalog.productLines].sort((a, b) => a.order - b.order);

  const getFirstProductImageForLine = (lineId: string): string | undefined => {
    const ordered = sortProductsInLine(
      catalog.products.filter((p) => p.lineId === lineId && p.active)
    );
    return ordered[0]?.image;
  };

  const reorderLines = (ordered: ProductLine[]) => {
    const reindexed = ordered.map((l, i) => ({ ...l, order: i + 1 }));
    onUpdateCatalog((prev) => ({ ...prev, productLines: reindexed }));
  };

  const openNew = () => {
    setIsNew(true);
    setUploadFeedback(null);
    setEditing({
      id: `line-${Date.now()}`,
      name: '',
      description: '',
      icon: 'sparkles',
      order: sortedLines.length + 1,
      accentNote: '',
      coverImage: '',
    });
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploadingCover(true);
    setUploadFeedback(null);
    try {
      const optimizedUrl = await uploadImageToCloudinary(file, catalog.brand.cloudinary);
      setEditing((prev) => (prev ? { ...prev, coverImage: optimizedUrl } : prev));
      setUploadFeedback({
        ok: true,
        message: 'Portada subida a Cloudinary. Guarda la línea para aplicar.',
      });
    } catch (err) {
      setUploadFeedback({
        ok: false,
        message: err instanceof Error ? err.message : 'No se pudo subir la imagen.',
      });
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    const normalized: ProductLine = {
      ...editing,
      name: editing.name.trim(),
      description: editing.description.trim(),
      accentNote: editing.accentNote?.trim() || undefined,
      coverImage: editing.coverImage?.trim() || undefined,
    };

    const others = sortedLines.filter((l) => l.id !== normalized.id);
    const targetIdx = Math.max(0, Math.min(others.length, (normalized.order || others.length + 1) - 1));
    const nextOrdered = [...others];
    nextOrdered.splice(targetIdx, 0, normalized);

    reorderLines(nextOrdered);
    setEditing(null);
  };

  const moveOrder = (lineId: string, direction: -1 | 1) => {
    const idx = sortedLines.findIndex((l) => l.id === lineId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= sortedLines.length) return;

    const swapped = [...sortedLines];
    [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
    reorderLines(swapped);
  };

  const moveToPosition = (lineId: string, newPositionOneBased: number) => {
    const currentIdx = sortedLines.findIndex((l) => l.id === lineId);
    if (currentIdx < 0) return;
    const targetIdx = Math.max(0, Math.min(sortedLines.length - 1, newPositionOneBased - 1));
    if (currentIdx === targetIdx) return;

    const next = [...sortedLines];
    const [moved] = next.splice(currentIdx, 1);
    next.splice(targetIdx, 0, moved);
    reorderLines(next);
  };

  const handleDropOnLine = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const fromIdx = sortedLines.findIndex((l) => l.id === draggedId);
    const toIdx = sortedLines.findIndex((l) => l.id === targetId);
    if (fromIdx >= 0 && toIdx >= 0) {
      const next = [...sortedLines];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      reorderLines(next);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDelete = (line: ProductLine) => {
    const attachedProducts = catalog.products.filter((p) => p.lineId === line.id).length;
    if (attachedProducts > 0) {
      alert(
        `No puedes eliminar "${line.name}" porque tiene ${attachedProducts} producto(s) asociado(s). Reasígnalos o elimínalos primero.`
      );
      return;
    }
    if (!confirm(`¿Eliminar la línea "${line.name}"?`)) return;
    const remaining = sortedLines
      .filter((l) => l.id !== line.id)
      .map((l, i) => ({ ...l, order: i + 1 }));

    onUpdateCatalog((prev) => ({
      ...prev,
      productLines: remaining,
      branches: prev.branches.map((b) => ({
        ...b,
        enabledLineIds: b.enabledLineIds.filter((id) => id !== line.id),
      })),
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
            Líneas y Orden de Secciones
          </h2>
          <p className="text-xs sm:text-sm text-[#553E34]">
            Arrastra las tarjetas, cambia su número de posición o usa las flechas{' '}
            <strong>↑ / ↓</strong> para elegir el orden exacto en que aparecen en la carta.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2C1E18] hover:bg-[#9E472A] text-white text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nueva línea
        </button>
      </div>

      <div className="space-y-3">
        {sortedLines.map((line, idx) => {
          const prodCount = catalog.products.filter((p) => p.lineId === line.id).length;
          const activeBranches = catalog.branches.filter((b) =>
            b.enabledLineIds.includes(line.id)
          );
          const isDragging = draggedId === line.id;
          const isDragOver = dragOverId === line.id && draggedId !== line.id;

          return (
            <div
              key={line.id}
              draggable
              onDragStart={() => setDraggedId(line.id)}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverId !== line.id) setDragOverId(line.id);
              }}
              onDragLeave={() => {
                if (dragOverId === line.id) setDragOverId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDropOnLine(line.id);
              }}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${isDragOver
                  ? 'border-[#C81E1A] ring-2 ring-[#C81E1A]/20 bg-[#FFFDF9]'
                  : isDragging
                    ? 'border-[#B85A3A] opacity-55'
                    : 'border-[#E6D8C8]'
                }`}
            >
              <div className="flex items-start gap-3">
                {/* Drag handle + Position selector */}
                <div className="flex items-center gap-1.5 shrink-0 pt-1">
                  <span
                    title="Arrastra para reordenar"
                    className="text-[#9E8477] hover:text-[#2C1E18] cursor-grab active:cursor-grabbing p-0.5"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                  <select
                    aria-label={`Posición de ${line.name}`}
                    title="Elegir posición exacta"
                    value={idx + 1}
                    onChange={(e) => moveToPosition(line.id, Number(e.target.value))}
                    className="px-2 py-1 rounded-lg bg-[#FAF6F0] border border-[#E6D8C8] text-xs font-bold text-[#2C1E18] cursor-pointer"
                  >
                    {sortedLines.map((_, posIdx) => (
                      <option key={posIdx + 1} value={posIdx + 1}>
                        #{posIdx + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-11 h-11 rounded-xl bg-[#F6E6DF] text-[#9E472A] flex items-center justify-center shrink-0">
                  <LineIcon icon={line.icon} className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-xl font-semibold text-[#2C1E18]">
                      {line.name}
                    </h3>
                    {line.accentNote && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F7F0DF] text-[#9C7836] font-medium">
                        {line.accentNote}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#553E34] mt-0.5">{line.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#7E6559]">
                    <span className="font-semibold text-[#2C1E18]">{prodCount} productos</span>
                    <span>•</span>
                    <span>
                      Activa en:{' '}
                      {activeBranches.length > 0
                        ? activeBranches.map((b) => b.shortName).join(', ')
                        : 'Ninguna sede'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveOrder(line.id, -1)}
                  title="Subir orden"
                  className="p-2 rounded-lg border border-[#E6D8C8] text-[#553E34] disabled:opacity-30 hover:bg-[#FAF6F0] cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === sortedLines.length - 1}
                  onClick={() => moveOrder(line.id, 1)}
                  title="Bajar orden"
                  className="p-2 rounded-lg border border-[#E6D8C8] text-[#553E34] disabled:opacity-30 hover:bg-[#FAF6F0] cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false);
                    setUploadFeedback(null);
                    setEditing({ ...line, order: idx + 1, coverImage: line.coverImage ?? '' });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FAF6F0] hover:bg-[#2C1E18] text-[#2C1E18] hover:text-white text-xs font-semibold transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(line)}
                  className="p-2 rounded-lg border border-[#E6D8C8] text-[#7E6559] hover:text-red-700 hover:border-red-300 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#1E130E]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#FDFBF7] border border-[#E6D8C8] rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
          >
            <div className="px-6 py-4 bg-[#2C1E18] text-white flex items-center justify-between shrink-0">
              <h3 className="font-serif text-2xl font-semibold">
                {isNew ? 'Nueva línea de producto' : 'Editar línea de producto'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Nombre de la línea *
                  </label>
                  <input
                    required
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="Ej. Milhojas Artesanales"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Posición
                  </label>
                  <select
                    value={editing.order}
                    onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm font-semibold text-[#2C1E18]"
                  >
                    {Array.from(
                      { length: isNew ? sortedLines.length + 1 : sortedLines.length },
                      (_, i) => i + 1
                    ).map((pos) => (
                      <option key={pos} value={pos}>
                        #{pos}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                  Descripción corta
                </label>
                <textarea
                  rows={2}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                  Nota destacada (opcional)
                </label>
                <input
                  type="text"
                  value={editing.accentNote ?? ''}
                  onChange={(e) => setEditing({ ...editing, accentNote: e.target.value })}
                  placeholder="Ej. Armadas al instante, Solo fines de semana"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                />
              </div>

              {/* Optional Cover Image for the Section Card */}
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E6D8C8] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#2C1E18]">
                    Foto de portada de la sección (opcional)
                  </label>
                  {cloudinaryReady ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#354B31] bg-[#E7EFE4] px-2 py-0.5 rounded-full">
                      <Cloud className="w-3 h-3" />
                      Cloudinary activo
                    </span>
                  ) : (
                    onOpenCloudinarySettings && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(null);
                          onOpenCloudinarySettings();
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C81E1A] hover:underline cursor-pointer"
                      >
                        <Cloud className="w-3 h-3" />
                        Configurar Cloudinary →
                      </button>
                    )
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  {(() => {
                    const previewSrc =
                      editing.coverImage?.trim() || getFirstProductImageForLine(editing.id);
                    return previewSrc ? (
                      <img
                        src={previewSrc}
                        alt="Portada sección"
                        className="w-20 h-24 rounded-xl object-cover border border-[#E6D8C8] bg-white shrink-0"
                      />
                    ) : (
                      <div className="w-20 h-24 rounded-xl border border-dashed border-[#D9C7B5] bg-white flex items-center justify-center text-[10px] text-[#7E6559] text-center px-1 shrink-0">
                        Auto (1er producto)
                      </div>
                    );
                  })()}

                  <div className="flex-1 w-full space-y-2">
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*,.heic,.heif,.HEIC,.HEIF,.webp,.avif"
                      onChange={handleUploadCover}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={uploadingCover}
                        onClick={() => {
                          if (!cloudinaryReady) {
                            setUploadFeedback({
                              ok: false,
                              message:
                                'Configura Cloudinary en "Textos y Ajustes" o deja este campo vacío para usar la foto del primer producto.',
                            });
                            return;
                          }
                          coverInputRef.current?.click();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C81E1A] hover:bg-[#A11612] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                      >
                        {uploadingCover ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Subiendo...
                          </>
                        ) : (
                          <>
                            <ImagePlus className="w-3.5 h-3.5" />
                            Subir portada personalizada
                          </>
                        )}
                      </button>
                      {editing.coverImage?.trim() && (
                        <button
                          type="button"
                          onClick={() => setEditing({ ...editing, coverImage: '' })}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-[#E6D8C8] text-xs font-semibold text-[#553E34] hover:border-[#C81E1A] cursor-pointer"
                        >
                          Usar foto del 1er producto
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={editing.coverImage ?? ''}
                      onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                      placeholder="Vacío = usa automáticamente la foto del 1er producto de esta sección"
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E6D8C8] text-xs font-mono text-[#553E34]"
                    />
                  </div>
                </div>

                {uploadFeedback && (
                  <div
                    className={`p-2 rounded-xl text-xs flex items-center gap-2 ${
                      uploadFeedback.ok
                        ? 'bg-[#E7EFE4] text-[#354B31]'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {uploadFeedback.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{uploadFeedback.message}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C1E18] mb-2">
                  Ícono ({ICON_OPTIONS.length} opciones)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
                  {ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setEditing({ ...editing, icon: opt.key })}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-medium text-left cursor-pointer transition ${editing.icon === opt.key
                          ? 'bg-[#F6E6DF] border-[#B85A3A] text-[#2C1E18] shadow-xs'
                          : 'bg-white border-[#E6D8C8] text-[#553E34] hover:border-[#B85A3A]/50'
                        }`}
                    >
                      <LineIcon icon={opt.key} className="w-4 h-4 text-[#B85A3A] shrink-0" />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#FAF6F0] border-t border-[#E6D8C8] flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#553E34] hover:bg-[#F2EAE0] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-[#2C1E18] hover:bg-[#9E472A] text-white cursor-pointer"
              >
                Guardar línea
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
