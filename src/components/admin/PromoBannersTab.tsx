import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Cloud,
  Eye,
  ImagePlus,
  Link2,
  Loader2,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { MenuCatalog, PromoBanner, PromoBannerSchedule } from '../../types/menu';
import { isCloudinaryConfigured, uploadImageToCloudinary } from '../../utils/cloudinary';
import {
  formatBannerScheduleSummary,
  isBannerScheduledNow,
  normalizeExternalUrl,
} from '../../utils/menuHelpers';
import { PromoBannerModal } from '../PromoBannerModal';

const WEEKDAY_BUTTONS: { day: number; label: string }[] = [
  { day: 1, label: 'Lun' },
  { day: 2, label: 'Mar' },
  { day: 3, label: 'Mié' },
  { day: 4, label: 'Jue' },
  { day: 5, label: 'Vie' },
  { day: 6, label: 'Sáb' },
  { day: 0, label: 'Dom' },
];

interface PromoBannersTabProps {
  catalog: MenuCatalog;
  onUpdateCatalog: (updater: (prev: MenuCatalog) => MenuCatalog) => void;
  onOpenCloudinarySettings: () => void;
}

export function PromoBannersTab({
  catalog,
  onUpdateCatalog,
  onOpenCloudinarySettings,
}: PromoBannersTabProps) {
  const banners = catalog.brand.promoBanners ?? [];
  const [editing, setEditing] = useState<PromoBanner | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [previewBanner, setPreviewBanner] = useState<PromoBanner | null>(null);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const cloudinaryReady = isCloudinaryConfigured(catalog.brand.cloudinary);

  const saveBannersList = (nextList: PromoBanner[]) => {
    onUpdateCatalog((prev) => ({
      ...prev,
      brand: {
        ...prev.brand,
        promoBanners: nextList,
      },
    }));
  };

  const openNew = () => {
    setIsNew(true);
    setUploadFeedback(null);
    setEditing({
      id: `banner-${Date.now()}`,
      active: true,
      title: '',
      description: '',
      image: '',
      ctaType: 'whatsapp',
      ctaLabel: '',
      ctaUrl: '',
      whatsappNumber: '',
      whatsappMessage: '',
      branchIds: [],
      showOncePerSession: true,
      schedule: {
        daysOfWeek: [],
        startTime: '',
        endTime: '',
        startDate: '',
        endDate: '',
      },
    });
  };

  const openEdit = (banner: PromoBanner) => {
    setIsNew(false);
    setUploadFeedback(null);
    setEditing({
      ...banner,
      ctaType: banner.ctaType ?? (banner.ctaUrl ? 'url' : 'whatsapp'),
      whatsappNumber: banner.whatsappNumber ?? '',
      whatsappMessage: banner.whatsappMessage ?? '',
      branchIds: banner.branchIds ? [...banner.branchIds] : [],
      showOncePerSession: banner.showOncePerSession !== false,
      schedule: {
        daysOfWeek: banner.schedule?.daysOfWeek ? [...banner.schedule.daysOfWeek] : [],
        startTime: banner.schedule?.startTime ?? '',
        endTime: banner.schedule?.endTime ?? '',
        startDate: banner.schedule?.startDate ?? '',
        endDate: banner.schedule?.endDate ?? '',
      },
    });
  };

  const updateSchedule = (patch: Partial<PromoBannerSchedule>) => {
    if (!editing) return;
    setEditing({
      ...editing,
      schedule: {
        ...(editing.schedule ?? {}),
        ...patch,
      },
    });
  };

  const toggleScheduleDay = (day: number) => {
    if (!editing) return;
    const current = editing.schedule?.daysOfWeek ?? [];
    const has = current.includes(day);
    updateSchedule({
      daysOfWeek: has ? current.filter((d) => d !== day) : [...current, day],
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
        message: 'Imagen del banner subida a Cloudinary. Guarda el banner para aplicar.',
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
    if (!editing) return;

    const image = editing.image?.trim() || undefined;
    const title = editing.title?.trim() || undefined;
    const description = editing.description?.trim() || undefined;

    if (!image && !title && !description) {
      alert('Agrega al menos una imagen, un título o una descripción para el banner.');
      return;
    }

    const rawSchedule = editing.schedule;
    const days = rawSchedule?.daysOfWeek ?? [];
    const cleanSchedule: PromoBannerSchedule | undefined =
      days.length > 0 && days.length < 7
        ? {
            daysOfWeek: days,
            startTime: rawSchedule?.startTime?.trim() || undefined,
            endTime: rawSchedule?.endTime?.trim() || undefined,
            startDate: rawSchedule?.startDate?.trim() || undefined,
            endDate: rawSchedule?.endDate?.trim() || undefined,
          }
        : rawSchedule?.startTime?.trim() ||
            rawSchedule?.endTime?.trim() ||
            rawSchedule?.startDate?.trim() ||
            rawSchedule?.endDate?.trim()
          ? {
              daysOfWeek: undefined,
              startTime: rawSchedule?.startTime?.trim() || undefined,
              endTime: rawSchedule?.endTime?.trim() || undefined,
              startDate: rawSchedule?.startDate?.trim() || undefined,
              endDate: rawSchedule?.endDate?.trim() || undefined,
            }
          : undefined;

    const isWhatsappCta = editing.ctaType === 'whatsapp';
    const cleanWhatsappNum = editing.whatsappNumber?.replace(/[^\d]/g, '') || undefined;
    const cleanWhatsappMsg = editing.whatsappMessage?.trim() || undefined;

    const normalized: PromoBanner = {
      ...editing,
      image,
      title,
      description,
      ctaType: isWhatsappCta ? 'whatsapp' : 'url',
      ctaLabel: editing.ctaLabel?.trim() || undefined,
      ctaUrl: isWhatsappCta ? undefined : normalizeExternalUrl(editing.ctaUrl),
      whatsappNumber: isWhatsappCta ? cleanWhatsappNum : undefined,
      whatsappMessage: isWhatsappCta ? cleanWhatsappMsg : undefined,
      branchIds: editing.branchIds && editing.branchIds.length > 0 ? editing.branchIds : [],
      showOncePerSession: editing.showOncePerSession !== false,
      schedule: cleanSchedule,
    };

    const nextList = isNew
      ? [...banners, normalized]
      : banners.map((b) => (b.id === normalized.id ? normalized : b));
    saveBannersList(nextList);
    setEditing(null);
  };

  const toggleActive = (bannerId: string) => {
    saveBannersList(
      banners.map((b) => (b.id === bannerId ? { ...b, active: !b.active } : b))
    );
  };

  const moveBanner = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= banners.length) return;
    const next = [...banners];
    [next[idx], next[target]] = [next[target], next[idx]];
    saveBannersList(next);
  };

  const handleDelete = (banner: PromoBanner) => {
    if (!confirm(`¿Eliminar el banner "${banner.title || 'Sin título'}"?`)) return;
    saveBannersList(banners.filter((b) => b.id !== banner.id));
  };

  const toggleBranchTarget = (branchId: string) => {
    if (!editing) return;
    const current = editing.branchIds ?? [];
    const has = current.includes(branchId);
    setEditing({
      ...editing,
      branchIds: has ? current.filter((id) => id !== branchId) : [...current, branchId],
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#2F1912]">
            Banners Publicitarios de Entrada ({banners.length})
          </h2>
          <p className="text-xs sm:text-sm text-[#59392E]">
            Crea anuncios emergentes (promociones, combos, eventos o novedades) que aparecen al
            abrir la carta. Al cerrarlos, el cliente entra directo al menú normal.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C81E1A] hover:bg-[#A11612] text-white text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nuevo banner
        </button>
      </div>

      {banners.length === 0 ? (
        <div className="bg-white border border-dashed border-[#E5D8C8] rounded-2xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FCE9E7] text-[#C81E1A] flex items-center justify-center mx-auto">
            <Megaphone className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-2xl font-semibold text-[#2F1912]">
            Aún no tienes banners publicitarios
          </h3>
          <p className="text-xs sm:text-sm text-[#59392E] max-w-md mx-auto">
            Puedes subir un flyer diseñado (vertical, cuadrado o horizontal) o escribir un anuncio
            con título y botón. También puedes elegir si sale en todas las sedes o solo en algunas.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2F1912] hover:bg-[#C81E1A] text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Crear mi primer banner
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {banners.map((banner, idx) => {
            const targetBranches =
              banner.branchIds && banner.branchIds.length > 0
                ? catalog.branches.filter((b) => banner.branchIds?.includes(b.id))
                : null;
            const liveNow = banner.active && isBannerScheduledNow(banner);
            const scheduleSummary = formatBannerScheduleSummary(banner.schedule);

            return (
              <div
                key={banner.id}
                className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  banner.active ? 'border-[#E5D8C8]' : 'border-dashed border-[#E5D8C8] opacity-70'
                }`}
              >
                <div className="flex items-start gap-4 min-w-0">
                  {banner.image ? (
                    <img
                      src={banner.image}
                      alt={banner.title || 'Banner'}
                      className="w-20 h-20 rounded-xl object-contain bg-[#F6F1EA] border border-[#E5D8C8] shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-[#FCE9E7] text-[#C81E1A] flex items-center justify-center shrink-0">
                      <Megaphone className="w-7 h-7" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-xl font-semibold text-[#2F1912] truncate">
                        {banner.title || 'Banner de imagen (sin título)'}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          liveNow
                            ? 'bg-[#E7EFE4] text-[#354B31]'
                            : banner.active
                              ? 'bg-[#FEF1E4] text-[#B34E09]'
                              : 'bg-[#F2EAE0] text-[#7E5F53]'
                        }`}
                      >
                        {liveNow
                          ? 'En emisión ahora'
                          : banner.active
                            ? 'Programado (fuera de horario)'
                            : 'Pausado'}
                      </span>
                    </div>

                    {banner.description && (
                      <p className="text-xs text-[#59392E] line-clamp-2">{banner.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#7E5F53] pt-0.5">
                      <span>
                        <strong>Sedes:</strong>{' '}
                        {targetBranches
                          ? targetBranches.map((b) => b.shortName).join(', ')
                          : 'Todas las sedes'}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 text-[#59392E] font-medium">
                        <CalendarClock className="w-3 h-3 text-[#C81E1A]" />
                        {scheduleSummary}
                      </span>
                      <span>•</span>
                      <span>
                        {banner.showOncePerSession !== false
                          ? '1 vez por visita'
                          : 'Cada vez que abre la carta'}
                      </span>
                      {(banner.ctaUrl ||
                        (banner.ctaType === 'whatsapp' &&
                          (banner.whatsappMessage || banner.whatsappNumber || banner.ctaLabel))) && (
                        <>
                          <span>•</span>
                          <span
                            className={`font-medium ${
                              banner.ctaType === 'whatsapp' ? 'text-[#178A44]' : 'text-[#C81E1A]'
                            }`}
                          >
                            {banner.ctaType === 'whatsapp'
                              ? `WhatsApp: ${banner.ctaLabel || 'Escribir por WhatsApp'}`
                              : `Botón: ${banner.ctaLabel || 'Ver más'}`}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleActive(banner.id)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      banner.active
                        ? 'bg-[#E7EFE4] hover:bg-[#D4E4CE] text-[#354B31]'
                        : 'bg-[#F2EAE0] hover:bg-[#E5D8C8] text-[#59392E]'
                    }`}
                  >
                    {banner.active ? 'Pausar' : 'Activar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewBanner(banner)}
                    title="Ver cómo lo verá el cliente"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#FEF1E4] hover:bg-[#FDE2C6] text-[#B34E09] text-xs font-semibold transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Vista previa
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveBanner(idx, -1)}
                    title="Subir orden"
                    className="p-2 rounded-lg border border-[#E5D8C8] text-[#59392E] disabled:opacity-30 hover:bg-[#FAF6F0] cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === banners.length - 1}
                    onClick={() => moveBanner(idx, 1)}
                    title="Bajar orden"
                    className="p-2 rounded-lg border border-[#E5D8C8] text-[#59392E] disabled:opacity-30 hover:bg-[#FAF6F0] cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(banner)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#FAF6F0] hover:bg-[#2F1912] text-[#2F1912] hover:text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(banner)}
                    title="Eliminar banner"
                    className="p-2 rounded-lg border border-[#E5D8C8] text-[#7E5F53] hover:text-red-700 hover:border-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Banner Modal */}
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
            <div className="px-6 py-4 bg-[#2F1912] text-white flex items-center justify-between shrink-0">
              <h3 className="font-serif text-2xl font-semibold">
                {isNew ? 'Nuevo banner publicitario' : 'Editar banner publicitario'}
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
              {/* Image Upload (Cloudinary) + URL */}
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D8C8] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#2F1912]">
                    Imagen / Flyer del banner (opcional)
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
                      Configurar Cloudinary →
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3.5 items-start sm:items-center">
                  {editing.image ? (
                    <img
                      src={editing.image}
                      alt="Vista previa del banner"
                      className="w-28 h-28 rounded-xl object-contain border border-[#E5D8C8] bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-xl border border-dashed border-[#D9C7B5] bg-white flex flex-col items-center justify-center text-[11px] text-[#7E5F53] shrink-0 text-center px-2">
                      <ImagePlus className="w-5 h-5 mb-1 text-[#C81E1A]" />
                      Sin imagen
                    </div>
                  )}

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
                            Subir imagen del banner
                          </>
                        )}
                      </button>

                      {editing.image && (
                        <button
                          type="button"
                          onClick={() => setEditing({ ...editing, image: '' })}
                          className="px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] hover:border-red-300 text-xs font-semibold text-[#7E5F53] hover:text-red-700 cursor-pointer"
                        >
                          Quitar imagen
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={editing.image ?? ''}
                      onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                      placeholder="https://res.cloudinary.com/... (o sube tu diseño arriba)"
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs font-mono text-[#59392E]"
                    />
                    <p className="text-[11px] text-[#7E5F53]">
                      La imagen se muestra completa sin recortes (sirve vertical, cuadrada u
                      horizontal).
                    </p>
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
              </div>

              {/* Optional Text Fields */}
              <div className="space-y-3">
                <p className="text-[11px] text-[#7E5F53]">
                  Si tu imagen ya incluye el texto del anuncio, puedes dejar título y descripción
                  vacíos para que solo se vea el flyer limpio.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    Título del anuncio (opcional)
                  </label>
                  <input
                    type="text"
                    value={editing.title ?? ''}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="Ej. ¡Miércoles de 2x1 en Milhojas Clásicas!"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    Descripción / Detalle (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={editing.description ?? ''}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    placeholder="Ej. Válido de 2:00 p.m. a 6:00 p.m. en mesa o para llevar."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                  />
                </div>
              </div>

              {/* Optional CTA Button: Direct WhatsApp Chat or External URL */}
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D8C8] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#2F1912]">
                    Botón de acción en el banner (opcional)
                  </label>
                  <div className="inline-flex rounded-xl bg-white border border-[#E5D8C8] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, ctaType: 'whatsapp' })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        editing.ctaType === 'whatsapp'
                          ? 'bg-[#1FA855] text-white shadow-2xs'
                          : 'text-[#59392E] hover:text-[#2F1912]'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Chat WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, ctaType: 'url' })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                        editing.ctaType !== 'whatsapp'
                          ? 'bg-[#2F1912] text-white shadow-2xs'
                          : 'text-[#59392E] hover:text-[#2F1912]'
                      }`}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      Enlace web
                    </button>
                  </div>
                </div>

                {editing.ctaType === 'whatsapp' ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                          Texto del botón (opcional)
                        </label>
                        <input
                          type="text"
                          value={editing.ctaLabel ?? ''}
                          onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                          placeholder="Ej. Reservar torta, Pedir por WhatsApp"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                          WhatsApp destino (vacío = usa el de cada sede)
                        </label>
                        <input
                          type="text"
                          value={editing.whatsappNumber ?? ''}
                          onChange={(e) =>
                            setEditing({ ...editing, whatsappNumber: e.target.value })
                          }
                          placeholder="Ej. 573105550142 (o déjalo vacío)"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                        Mensaje personalizado de saludo
                      </label>
                      <textarea
                        rows={2}
                        value={editing.whatsappMessage ?? ''}
                        onChange={(e) =>
                          setEditing({ ...editing, whatsappMessage: e.target.value })
                        }
                        placeholder="Ej. ¡Hola! Vi la Torta de Milhoja con Natilla en el menú digital y quiero reservar una."
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                      />
                      <p className="text-[11px] text-[#7E5F53] mt-1">
                        Cuando el cliente toque el botón (o la imagen del banner), se abrirá
                        WhatsApp directamente con este mensaje listo para enviar.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                        Texto del botón de enlace (opcional)
                      </label>
                      <input
                        type="text"
                        value={editing.ctaLabel ?? ''}
                        onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                        placeholder="Ej. Ver promoción, Reservar ahora"
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                        Enlace de destino (opcional)
                      </label>
                      <input
                        type="text"
                        value={editing.ctaUrl ?? ''}
                        onChange={(e) => setEditing({ ...editing, ctaUrl: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Branch Targeting */}
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D8C8] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#2F1912]">
                    ¿En qué sedes se muestra este banner?
                  </label>
                  {(editing.branchIds ?? []).length > 0 && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, branchIds: [] })}
                      className="text-[11px] font-semibold text-[#C81E1A] hover:underline cursor-pointer"
                    >
                      Mostrar en todas las sedes
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-[#7E5F53]">
                  {(editing.branchIds ?? []).length === 0
                    ? 'Actualmente se mostrará en TODAS las sedes. Marca sedes específicas si solo aplica a algunas:'
                    : 'Solo se mostrará en las sedes marcadas:'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {catalog.branches.map((branch) => {
                    const checked = (editing.branchIds ?? []).includes(branch.id);
                    return (
                      <label
                        key={branch.id}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                          checked
                            ? 'bg-[#FCE9E7]/70 border-[#C81E1A] text-[#2F1912] font-semibold'
                            : 'bg-white border-[#E5D8C8] text-[#59392E]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleBranchTarget(branch.id)}
                          className="accent-[#C81E1A] w-3.5 h-3.5"
                        />
                        <span className="truncate">{branch.shortName}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Schedule by Days, Hours & Dates */}
              <div className="p-4 rounded-2xl bg-[#FFF6F4] border border-[#C81E1A]/20 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#A11612]">
                    <CalendarClock className="w-4 h-4 shrink-0" />
                    <label className="text-xs font-bold uppercase tracking-wider">
                      Programación por días y horas (opcional · hora Colombia)
                    </label>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSchedule({
                        daysOfWeek: [],
                        startTime: '',
                        endTime: '',
                        startDate: '',
                        endDate: '',
                      })
                    }
                    className="text-[11px] font-semibold text-[#7E5F53] hover:text-[#C81E1A] cursor-pointer"
                  >
                    Sin horario (siempre)
                  </button>
                </div>

                {/* Days of week picker */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#2F1912]">
                      Días de la semana (vacío = todos los días)
                    </span>
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => updateSchedule({ daysOfWeek: [] })}
                        className="px-2 py-0.5 rounded-md bg-white border border-[#E5D8C8] hover:border-[#C81E1A] text-[#59392E] cursor-pointer"
                      >
                        Todos
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSchedule({ daysOfWeek: [1, 2, 3, 4, 5] })}
                        className="px-2 py-0.5 rounded-md bg-white border border-[#E5D8C8] hover:border-[#C81E1A] text-[#59392E] cursor-pointer"
                      >
                        Lun–Vie
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSchedule({ daysOfWeek: [6, 0] })}
                        className="px-2 py-0.5 rounded-md bg-white border border-[#E5D8C8] hover:border-[#C81E1A] text-[#59392E] cursor-pointer"
                      >
                        Fines de semana
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {WEEKDAY_BUTTONS.map(({ day, label }) => {
                      const selected = (editing.schedule?.daysOfWeek ?? []).includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleScheduleDay(day)}
                          className={`py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                            selected
                              ? 'bg-[#C81E1A] text-white border-[#C81E1A] shadow-xs'
                              : 'bg-white text-[#59392E] border-[#E5D8C8] hover:border-[#C81E1A]/50'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Time window */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                      Hora inicio (opcional)
                    </label>
                    <input
                      type="time"
                      value={editing.schedule?.startTime ?? ''}
                      onChange={(e) => updateSchedule({ startTime: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                      Hora fin (opcional)
                    </label>
                    <input
                      type="time"
                      value={editing.schedule?.endTime ?? ''}
                      onChange={(e) => updateSchedule({ endTime: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                    />
                  </div>
                </div>

                {/* Optional Date Range */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                      Fecha inicio · campaña (opcional)
                    </label>
                    <input
                      type="date"
                      value={editing.schedule?.startDate ?? ''}
                      onChange={(e) => updateSchedule({ startDate: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                      Fecha fin · campaña (opcional)
                    </label>
                    <input
                      type="date"
                      value={editing.schedule?.endDate ?? ''}
                      onChange={(e) => updateSchedule({ endDate: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-[#59392E] bg-white/80 border border-[#E5D8C8] rounded-xl px-3 py-2">
                  <strong>Resumen:</strong> {formatBannerScheduleSummary(editing.schedule)}
                </p>
              </div>

              {/* Active + Frequency Toggles */}
              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2F1912] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.active}
                    onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                    className="accent-[#4C6447] w-4 h-4"
                  />
                  Banner activo
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2F1912] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.showOncePerSession !== false}
                    onChange={(e) =>
                      setEditing({ ...editing, showOncePerSession: e.target.checked })
                    }
                    className="accent-[#C81E1A] w-4 h-4"
                  />
                  Mostrar una sola vez por visita (recomendado)
                </label>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#FAF6F0] border-t border-[#E5D8C8] flex justify-end gap-2 shrink-0">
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
                Guardar banner
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Live Preview Modal */}
      {previewBanner && (
        <PromoBannerModal
          banners={[previewBanner]}
          brandName={catalog.brand.name}
          branchWhatsapp={catalog.branches.find((b) => b.active)?.whatsapp}
          onClose={() => setPreviewBanner(null)}
        />
      )}
    </div>
  );
}

