import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bike,
  CheckCircle2,
  Clock,
  Cloud,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { Branch, DeliveryPlatform, MenuCatalog } from '../../types/menu';
import { isCloudinaryConfigured, uploadImageToCloudinary } from '../../utils/cloudinary';
import {
  GENERIC_BRANCH_COVERS,
  getBranchCoverImage,
  getBranchDeliveryPlatforms,
  getBranchProductCount,
  getEnabledLinesForBranch,
  normalizeExternalUrl,
  normalizeWhatsappNumber,
  slugify,
} from '../../utils/menuHelpers';
import { LineIcon } from '../LineIcon';

interface BranchesTabProps {
  catalog: MenuCatalog;
  onUpdateCatalog: (updater: (prev: MenuCatalog) => MenuCatalog) => void;
}

const EMPTY_BRANCH: Branch = {
  id: '',
  slug: '',
  name: '',
  shortName: '',
  concept: '',
  description: '',
  address: '',
  neighborhood: '',
  hours: '',
  phone: '',
  whatsapp: '',
  email: '',
  mapsUrl: '',
  instagram: '',
  contactNotes: '',
  deliveryPlatforms: [],
  badge: '',
  coverImage: '',
  active: true,
  enabledLineIds: [],
};

const QUICK_PLATFORM_PRESETS = [
  { name: 'Rappi', placeholder: 'https://www.rappi.com.co/restaurantes/...' },
  { name: 'DiDi Food', placeholder: 'https://www.didi-food.com/...' },
  { name: 'WhatsApp', placeholder: 'https://wa.me/57...' },
  { name: 'Tienda Online', placeholder: 'https://tu-tienda.com/...' },
];

export function BranchesTab({ catalog, onUpdateCatalog }: BranchesTabProps) {
  const [editing, setEditing] = useState<Branch | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const cloudinaryReady = isCloudinaryConfigured(catalog.brand.cloudinary);

  const sortedLines = [...catalog.productLines].sort((a, b) => a.order - b.order);

  const openNew = () => {
    setIsNew(true);
    setUploadFeedback(null);
    setShowStaffPassword(false);
    setStaffError(null);
    setEditing({
      ...EMPTY_BRANCH,
      id: `sede-${Date.now()}`,
      enabledLineIds: sortedLines.slice(0, 2).map((l) => l.id),
      deliveryPlatforms: [],
    });
  };

  const openEdit = (branch: Branch) => {
    setIsNew(false);
    setUploadFeedback(null);
    setShowStaffPassword(false);
    setStaffError(null);
    const existingPlatforms: DeliveryPlatform[] = Array.isArray(branch.deliveryPlatforms)
      ? branch.deliveryPlatforms.map((p) => ({ ...p, active: p.active !== false }))
      : getBranchDeliveryPlatforms(branch);
    setEditing({
      ...branch,
      coverImage: branch.coverImage ?? '',
      staffAccess: branch.staffAccess
        ? {
            username: branch.staffAccess.username ?? '',
            password: branch.staffAccess.password ?? '',
            active: branch.staffAccess.active !== false,
          }
        : undefined,
      deliveryPlatforms: existingPlatforms,
    });
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    if (!cloudinaryReady || !catalog.brand.cloudinary) {
      setUploadFeedback({
        ok: false,
        message: 'Configura Cloudinary en "Textos y Ajustes" o pega un enlace directo de imagen.',
      });
      return;
    }
    setUploadingCover(true);
    setUploadFeedback(null);
    try {
      const uploadedUrl = await uploadImageToCloudinary(file, catalog.brand.cloudinary);
      setEditing((prev) => (prev ? { ...prev, coverImage: uploadedUrl } : prev));
      setUploadFeedback({
        ok: true,
        message: 'Portada de la sede subida a Cloudinary. Guarda para aplicar.',
      });
    } catch (err) {
      setUploadFeedback({
        ok: false,
        message: err instanceof Error ? err.message : 'No fue posible subir la imagen.',
      });
    } finally {
      setUploadingCover(false);
    }
  };

  const addDeliveryPlatform = (presetName = '') => {
    if (!editing) return;
    let defaultUrl = '';
    if (presetName.toLowerCase() === 'whatsapp') {
      const cleanWa = normalizeWhatsappNumber(editing.whatsapp);
      if (cleanWa) defaultUrl = `https://wa.me/${cleanWa}`;
    }
    const nextPlatform: DeliveryPlatform = {
      id: `plat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: presetName,
      url: defaultUrl,
      active: true,
    };
    setEditing({
      ...editing,
      deliveryPlatforms: [...(editing.deliveryPlatforms ?? []), nextPlatform],
    });
  };

  const updateDeliveryPlatform = (
    platformId: string,
    patch: Partial<DeliveryPlatform>
  ) => {
    if (!editing) return;
    setEditing({
      ...editing,
      deliveryPlatforms: (editing.deliveryPlatforms ?? []).map((p) =>
        p.id === platformId ? { ...p, ...patch } : p
      ),
    });
  };

  const removeDeliveryPlatform = (platformId: string) => {
    if (!editing) return;
    setEditing({
      ...editing,
      deliveryPlatforms: (editing.deliveryPlatforms ?? []).filter((p) => p.id !== platformId),
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    setStaffError(null);

    // Validate optional branch staff access credentials
    const rawStaffUser = editing.staffAccess?.username?.trim() ?? '';
    const rawStaffPass = editing.staffAccess?.password?.trim() ?? '';
    const staffEnabled = editing.staffAccess?.active !== false;

    let normalizedStaffAccess: Branch['staffAccess'] = undefined;
    if (rawStaffUser || rawStaffPass) {
      if (!rawStaffUser || !rawStaffPass) {
        setStaffError(
          'Para activar el usuario de esta sede debes ingresar tanto el usuario como la contraseña (o dejar ambos vacíos).'
        );
        return;
      }
      const lowerUser = rawStaffUser.toLowerCase();
      if (lowerUser === 'admin' || lowerUser === 'administrador') {
        setStaffError(
          'No puedes usar "admin" ni "administrador" como usuario de sede; están reservados para el administrador principal.'
        );
        return;
      }
      if (rawStaffPass.length < 4) {
        setStaffError('La contraseña del usuario de sede debe tener al menos 4 caracteres.');
        return;
      }
      const duplicate = catalog.branches.find(
        (b) =>
          b.id !== editing.id &&
          b.staffAccess?.username?.trim().toLowerCase() === lowerUser
      );
      if (duplicate) {
        setStaffError(
          `El usuario "${rawStaffUser}" ya está asignado a "${duplicate.shortName}". Elige un nombre único.`
        );
        return;
      }
      normalizedStaffAccess = {
        username: rawStaffUser,
        password: rawStaffPass,
        active: staffEnabled,
      };
    }

    const cleanedPlatforms: DeliveryPlatform[] = (editing.deliveryPlatforms ?? [])
      .map((p) => ({
        ...p,
        name: p.name.trim(),
        url: normalizeExternalUrl(p.url) ?? p.url.trim(),
        active: p.active !== false,
      }))
      .filter((p) => p.name.length > 0 && p.url.length > 0);

    const normalized: Branch = {
      ...editing,
      name: editing.name.trim(),
      shortName: editing.shortName.trim() || editing.name.trim(),
      slug: slugify(editing.slug.trim() || editing.shortName.trim() || editing.name.trim()),
      whatsapp: normalizeWhatsappNumber(editing.whatsapp),
      email: editing.email?.trim() || undefined,
      mapsUrl: normalizeExternalUrl(editing.mapsUrl),
      instagram: editing.instagram?.trim() || undefined,
      contactNotes: editing.contactNotes?.trim() || undefined,
      deliveryPlatforms: cleanedPlatforms,
      rappiUrl: undefined,
      rappiButtonText: undefined,
      badge: editing.badge?.trim() || undefined,
      coverImage: editing.coverImage?.trim() || undefined,
      staffAccess: normalizedStaffAccess,
    };

    onUpdateCatalog((prev) => ({
      ...prev,
      branches: isNew
        ? [...prev.branches, normalized]
        : prev.branches.map((b) => (b.id === normalized.id ? normalized : b)),
    }));
    setEditing(null);
  };

  const handleDelete = (branch: Branch) => {
    if (catalog.branches.length <= 1) {
      alert('Debe existir al menos una sede activa en el menú.');
      return;
    }
    if (!confirm(`¿Eliminar "${branch.name}" del catálogo?`)) return;
    onUpdateCatalog((prev) => ({
      ...prev,
      branches: prev.branches.filter((b) => b.id !== branch.id),
    }));
  };

  const toggleLineSelection = (lineId: string) => {
    if (!editing) return;
    const has = editing.enabledLineIds.includes(lineId);
    setEditing({
      ...editing,
      enabledLineIds: has
        ? editing.enabledLineIds.filter((id) => id !== lineId)
        : [...editing.enabledLineIds, lineId],
    });
  };

  const moveBranchLine = (lineId: string, delta: -1 | 1) => {
    if (!editing) return;
    const idx = editing.enabledLineIds.indexOf(lineId);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= editing.enabledLineIds.length) return;
    const next = [...editing.enabledLineIds];
    [next[idx], next[target]] = [next[target], next[idx]];
    setEditing({ ...editing, enabledLineIds: next });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
            Sedes de {catalog.brand.name}
          </h2>
          <p className="text-xs sm:text-sm text-[#553E34]">
            Configura las ubicaciones, horarios, plataformas de domicilios y qué líneas de productos
            ofrece cada sede.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2C1E18] hover:bg-[#9E472A] text-white text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nueva sede
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {catalog.branches.map((branch) => {
          const count = getBranchProductCount(catalog, branch);
          const platforms = getBranchDeliveryPlatforms(branch);
          return (
            <div
              key={branch.id}
              className={`bg-white rounded-2xl border p-5 flex flex-col justify-between ${
                branch.active ? 'border-[#E6D8C8]' : 'border-dashed border-[#E6D8C8] opacity-70'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#FAF6F0] text-[#7E6559] border border-[#E6D8C8]">
                      ?sede={branch.slug}
                    </span>
                    <h3 className="font-serif text-2xl font-semibold text-[#2C1E18] mt-2">
                      {branch.name}
                    </h3>
                    <p className="text-xs font-medium text-[#B85A3A]">{branch.concept}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      branch.active
                        ? 'bg-[#E7EFE4] text-[#354B31]'
                        : 'bg-[#F2EAE0] text-[#7E6559]'
                    }`}
                  >
                    {branch.active ? 'Activa' : 'Inactiva'}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[#553E34]">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#B85A3A] shrink-0 mt-0.5" />
                    {branch.address}
                  </p>
                  <p className="flex items-start gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#9C7836] shrink-0 mt-0.5" />
                    {branch.hours}
                  </p>
                  <p className="flex items-start gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#4C6447] shrink-0 mt-0.5" />
                    {branch.phone}
                  </p>
                  {branch.staffAccess?.username && (
                    <p className="flex items-center gap-1.5 pt-1">
                      <UserCheck className="w-3.5 h-3.5 text-[#C81E1A] shrink-0" />
                      <span>
                        Usuario sede:{' '}
                        <strong className="font-mono text-[#2C1E18]">
                          {branch.staffAccess.username}
                        </strong>
                        {branch.staffAccess.active === false && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-[#F2EAE0] text-[#7E6559]">
                            Pausado
                          </span>
                        )}
                      </span>
                    </p>
                  )}
                </div>

                {/* Delivery Platforms Summary */}
                <div className="mt-4 pt-3 border-t border-[#F2EAE0]">
                  <p className="text-[11px] font-semibold text-[#7E6559] mb-2 flex items-center gap-1.5">
                    <Bike className="w-3.5 h-3.5 text-[#C81E1A]" />
                    Domicilios ({platforms.length})
                  </p>
                  {platforms.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {platforms.map((plat) => {
                        const lower = plat.name.toLowerCase();
                        const isRappi = lower.includes('rappi');
                        const isWa = lower.includes('whatsapp') || lower.includes('wa');
                        const isWeb =
                          lower.includes('tienda') ||
                          lower.includes('online') ||
                          lower.includes('web') ||
                          lower.includes('propio');
                        return (
                          <a
                            key={plat.id}
                            href={plat.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                              isRappi
                                ? 'bg-[#FF441F] text-white hover:bg-[#E03816] shadow-xs'
                                : isWa
                                  ? 'bg-[#25D366] text-white hover:bg-[#1EB958] shadow-xs'
                                  : isWeb
                                    ? 'bg-gradient-to-r from-[#C81E1A] to-[#8F1411] text-white hover:opacity-95 shadow-xs'
                                    : 'bg-[#FCE9E7]/75 border border-[#C81E1A]/20 text-[#A11612] hover:bg-[#FCE9E7]'
                            }`}
                          >
                            {isRappi ? (
                              <img
                                src="/images/rappi-logo-white.svg"
                                alt={plat.name}
                                className="h-3.5 w-auto object-contain select-none"
                              />
                            ) : isWa ? (
                              <>
                                <img
                                  src="/images/whatsapp-logo-white.svg"
                                  alt=""
                                  className="w-3.5 h-3.5 object-contain select-none"
                                />
                                <span>{plat.name}</span>
                              </>
                            ) : isWeb ? (
                              <>
                                <img
                                  src="/images/tienda-online-logo.svg"
                                  alt=""
                                  className="w-4 h-4 object-contain select-none"
                                />
                                <span>{plat.name}</span>
                              </>
                            ) : (
                              <span>{plat.name}</span>
                            )}
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#7E6559] italic">
                      Sin plataformas configuradas (botón oculto)
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#F2EAE0]">
                  <p className="text-[11px] font-semibold text-[#7E6559] mb-2">
                    Líneas habilitadas ({branch.enabledLineIds.length}) · {count} productos
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {getEnabledLinesForBranch(catalog, branch).map((line) => (
                      <span
                        key={line.id}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF6F0] border border-[#E6D8C8] text-[11px] text-[#2C1E18]"
                      >
                        <LineIcon icon={line.icon} className="w-3 h-3 text-[#B85A3A]" />
                        {line.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-[#F2EAE0] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(branch)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF6F0] hover:bg-[#2C1E18] text-[#2C1E18] hover:text-white text-xs font-semibold transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar sede
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(branch)}
                  title="Eliminar sede"
                  className="p-2 rounded-xl border border-[#E6D8C8] text-[#7E6559] hover:text-red-700 hover:border-red-300 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit/Create Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#1E130E]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#FDFBF7] border border-[#E6D8C8] rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
          >
            <div className="px-6 py-4 bg-[#2C1E18] text-white flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold">
                {isNew ? 'Crear nueva sede' : `Editar ${editing.name}`}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Nombre completo *
                  </label>
                  <input
                    required
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="Ej. Sede Plaza Mayor"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Nombre corto (para botones)
                  </label>
                  <input
                    type="text"
                    value={editing.shortName}
                    onChange={(e) => setEditing({ ...editing, shortName: e.target.value })}
                    placeholder="Ej. Plaza Mayor"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Slug URL / QR (sin espacios)
                  </label>
                  <input
                    type="text"
                    value={editing.slug}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="ej. plaza-mayor"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Distintivo / Badge (opcional)
                  </label>
                  <input
                    type="text"
                    value={editing.badge ?? ''}
                    onChange={(e) => setEditing({ ...editing, badge: e.target.value })}
                    placeholder="Ej. Sede Principal, Punto Express"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                  Concepto de la sede
                </label>
                <input
                  type="text"
                  value={editing.concept}
                  onChange={(e) => setEditing({ ...editing, concept: e.target.value })}
                  placeholder="Ej. Boutique de Milhojas & Café"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                  Descripción
                </label>
                <textarea
                  rows={2}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                />
              </div>

              {/* Cover photo for the branch card */}
              <div className="p-3.5 rounded-2xl bg-[#FAF6F0] border border-[#E6D8C8] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#2C1E18]">
                      Foto de portada de la sede (opcional)
                    </p>
                    <p className="text-[11px] text-[#7E6559]">
                      Se muestra en las tarjetas visuales de «Nuestras Sedes». Si lo dejas vacío,
                      se asigna automáticamente una foto genérica de ambiente de restaurante.
                    </p>
                  </div>
                  {cloudinaryReady && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E7EFE4] text-[#354B31] text-[10px] font-semibold shrink-0">
                      <Cloud className="w-3 h-3" />
                      Cloudinary
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <img
                    src={editing.coverImage?.trim() || getBranchCoverImage(catalog, editing)}
                    alt="Vista previa portada de sede"
                    className="w-20 h-20 rounded-xl object-cover border border-[#E6D8C8] bg-white shrink-0"
                  />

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
                                'Configura Cloudinary en "Textos y Ajustes" o deja este campo vacío para usar la foto automática.',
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
                            Subir foto de la sede
                          </>
                        )}
                      </button>
                      {editing.coverImage?.trim() && (
                        <button
                          type="button"
                          onClick={() => setEditing({ ...editing, coverImage: '' })}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-[#E6D8C8] text-xs font-semibold text-[#553E34] hover:border-[#C81E1A] cursor-pointer"
                        >
                          Usar foto automática
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={editing.coverImage ?? ''}
                      onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })}
                      placeholder="Vacío = asigna automáticamente una foto genérica de restaurante"
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E6D8C8] text-xs font-mono text-[#553E34]"
                    />
                  </div>
                </div>

                <div className="pt-1 space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#553E34]">
                    O elige una foto genérica de ambiente ({GENERIC_BRANCH_COVERS.length} disponibles
                    · se muestran en blanco y negro desenfocado; si subes una foto real se verá a
                    color):
                  </p>
                  <div className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto pr-1">
                    {GENERIC_BRANCH_COVERS.map((preset) => {
                      const activeUrl =
                        editing.coverImage?.trim() || getBranchCoverImage(catalog, editing);
                      const isSelectedPreset = activeUrl === preset.url;
                      return (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() => setEditing({ ...editing, coverImage: preset.url })}
                          title={preset.label}
                          className={`group relative aspect-[3/4] rounded-lg overflow-hidden border-2 bg-[#24130D] transition cursor-pointer ${
                            isSelectedPreset
                              ? 'border-[#C81E1A] ring-2 ring-[#C81E1A]/25'
                              : 'border-[#E6D8C8] hover:border-[#C81E1A]/60'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-full object-cover grayscale blur-[1px] opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
                          />
                        </button>
                      );
                    })}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Dirección
                  </label>
                  <input
                    type="text"
                    value={editing.address}
                    onChange={(e) => setEditing({ ...editing, address: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Horario de atención
                  </label>
                  <input
                    type="text"
                    value={editing.hours}
                    onChange={(e) => setEditing({ ...editing, hours: e.target.value })}
                    placeholder="Lun a Dom · 8:30 a.m. – 8:00 p.m."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Teléfono visible
                  </label>
                  <input
                    type="text"
                    value={editing.phone}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                    placeholder="+57 310 555 0142"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    WhatsApp (solo números con indicativo)
                  </label>
                  <input
                    type="text"
                    value={editing.whatsapp}
                    onChange={(e) => setEditing({ ...editing, whatsapp: e.target.value })}
                    placeholder="573105550142"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Barrio / Sector (opcional)
                  </label>
                  <input
                    type="text"
                    value={editing.neighborhood}
                    onChange={(e) => setEditing({ ...editing, neighborhood: e.target.value })}
                    placeholder="Ej. Centro Histórico"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Correo electrónico (opcional)
                  </label>
                  <input
                    type="email"
                    value={editing.email ?? ''}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                    placeholder="sede@milrojas.com"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Enlace Google Maps · Cómo llegar (opcional)
                  </label>
                  <input
                    type="text"
                    value={editing.mapsUrl ?? ''}
                    onChange={(e) => setEditing({ ...editing, mapsUrl: e.target.value })}
                    placeholder="https://maps.app.goo.gl/..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    TikTok de esta sede (opcional)
                  </label>
                  <input
                    type="text"
                    value={editing.instagram ?? ''}
                    onChange={(e) => setEditing({ ...editing, instagram: e.target.value })}
                    placeholder="@milhojas.villa.de"
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
                    Notas de contacto / referencia (visible en botón CONTACTOS, opcional)
                  </label>
                  <input
                    type="text"
                    value={editing.contactNotes ?? ''}
                    onChange={(e) => setEditing({ ...editing, contactNotes: e.target.value })}
                    placeholder="Ej. Parqueadero propio, reservas para grupos, frente a la Plaza Mayor..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm"
                  />
                </div>
              </div>

              {/* Delivery Platforms Manager */}
              <div className="p-4 rounded-2xl bg-[#FFF6F4] border border-[#C81E1A]/25 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#A11612]">
                    <Bike className="w-4 h-4 shrink-0" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider">
                        Plataformas de Domicilios (botón DOMICILIOS)
                      </p>
                      <p className="text-[11px] text-[#7E5F53]">
                        Agrega las apps o enlaces disponibles para esta sede. Si no agregas ninguna,
                        el botón DOMICILIOS no aparecerá en esta sede.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick-add buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_PLATFORM_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => addDeliveryPlatform(preset.name)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#FCE9E7] border border-[#E5D8C8] hover:border-[#C81E1A]/40 text-xs font-semibold text-[#2F1912] transition cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-[#C81E1A]" />
                      {preset.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => addDeliveryPlatform('')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2F1912] hover:bg-[#C81E1A] text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Nueva plataforma
                  </button>
                </div>

                {/* Configured Platforms List */}
                {(editing.deliveryPlatforms ?? []).length === 0 ? (
                  <p className="text-xs text-[#7E5F53] bg-white/80 border border-dashed border-[#E5D8C8] rounded-xl px-3.5 py-3 text-center">
                    Aún no hay plataformas en esta sede. Usa los botones de arriba para agregar
                    Rappi, DiDi Food, WhatsApp, Tienda Online o cualquier otra.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {(editing.deliveryPlatforms ?? []).map((plat) => (
                      <div
                        key={plat.id}
                        className="p-3 rounded-xl bg-white border border-[#E5D8C8] space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#7E5F53] mb-0.5">
                              Nombre plataforma *
                            </label>
                            <input
                              type="text"
                              value={plat.name}
                              onChange={(e) =>
                                updateDeliveryPlatform(plat.id, { name: e.target.value })
                              }
                              placeholder="Ej. Rappi, DiDi, WhatsApp..."
                              className="w-full px-3 py-1.5 rounded-lg bg-[#FAF6F0]/60 border border-[#E5D8C8] text-xs font-semibold text-[#2F1912]"
                            />
                          </div>
                          <div className="sm:col-span-7">
                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#7E5F53] mb-0.5">
                              Enlace / Link *
                            </label>
                            <input
                              type="text"
                              value={plat.url}
                              onChange={(e) =>
                                updateDeliveryPlatform(plat.id, { url: e.target.value })
                              }
                              placeholder="https://www.rappi.com.co/..."
                              className="w-full px-3 py-1.5 rounded-lg bg-[#FAF6F0]/60 border border-[#E5D8C8] text-xs font-mono text-[#2F1912]"
                            />
                          </div>
                          <div className="sm:col-span-1 flex sm:flex-col items-center justify-end gap-2 pt-2 sm:pt-4">
                            <button
                              type="button"
                              onClick={() => removeDeliveryPlatform(plat.id)}
                              title="Eliminar plataforma"
                              className="p-1.5 rounded-lg border border-[#E5D8C8] text-[#7E5F53] hover:text-red-700 hover:border-red-300 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <label className="inline-flex items-center gap-1.5 text-[11px] text-[#59392E] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={plat.active !== false}
                            onChange={(e) =>
                              updateDeliveryPlatform(plat.id, { active: e.target.checked })
                            }
                            className="accent-[#4C6447] w-3.5 h-3.5"
                          />
                          Visible para clientes en esta sede
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Lines checkboxes + optional per-branch order */}
              <div className="pt-2 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-[#2C1E18]">
                    Líneas de productos que maneja esta sede
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#9E472A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editing.customLineOrder)}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        const orderedIds = enabled
                          ? sortedLines
                              .filter((l) => editing.enabledLineIds.includes(l.id))
                              .map((l) => l.id)
                          : editing.enabledLineIds;
                        setEditing({
                          ...editing,
                          customLineOrder: enabled,
                          enabledLineIds: orderedIds,
                        });
                      }}
                      className="accent-[#B85A3A] w-3.5 h-3.5"
                    />
                    Orden personalizado solo para esta sede
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sortedLines.map((line) => {
                    const checked = editing.enabledLineIds.includes(line.id);
                    return (
                      <label
                        key={line.id}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                          checked
                            ? 'bg-[#F6E6DF]/60 border-[#B85A3A]'
                            : 'bg-white border-[#E6D8C8] hover:border-[#B85A3A]/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleLineSelection(line.id)}
                          className="accent-[#B85A3A] w-4 h-4"
                        />
                        <LineIcon icon={line.icon} className="w-4 h-4 text-[#B85A3A] shrink-0" />
                        <span className="text-xs font-semibold text-[#2C1E18]">{line.name}</span>
                      </label>
                    );
                  })}
                </div>

                {editing.customLineOrder && editing.enabledLineIds.length > 1 && (
                  <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#E6D8C8] space-y-2">
                    <p className="text-[11px] font-semibold text-[#553E34]">
                      Orden específico de secciones en <strong>{editing.shortName || 'esta sede'}</strong>:
                    </p>
                    <div className="space-y-1.5">
                      {editing.enabledLineIds.map((lineId, idx) => {
                        const line = catalog.productLines.find((l) => l.id === lineId);
                        if (!line) return null;
                        return (
                          <div
                            key={lineId}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-[#E6D8C8]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[11px] font-bold text-[#9E472A] w-5">
                                #{idx + 1}
                              </span>
                              <LineIcon icon={line.icon} className="w-3.5 h-3.5 text-[#B85A3A] shrink-0" />
                              <span className="text-xs font-semibold text-[#2C1E18] truncate">
                                {line.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveBranchLine(lineId, -1)}
                                className="p-1 rounded border border-[#E6D8C8] text-[#553E34] disabled:opacity-30 hover:bg-[#FAF6F0] cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === editing.enabledLineIds.length - 1}
                                onClick={() => moveBranchLine(lineId, 1)}
                                className="p-1 rounded border border-[#E6D8C8] text-[#553E34] disabled:opacity-30 hover:bg-[#FAF6F0] cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Restricted Branch Staff Account (ONLY toggles AGOTADO POR HOY on this branch) */}
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E6D8C8] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#2C1E18] flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#C81E1A]" />
                      Usuario de esta sede (solo AGOTADO POR HOY)
                    </p>
                    <p className="text-[11px] text-[#7E6559] mt-0.5">
                      Permite que el encargado de{' '}
                      <strong>{editing.shortName || editing.name || 'esta sede'}</strong> entre a{' '}
                      <code className="font-mono">/gestion-milrojas</code> únicamente para marcar o
                      quitar <strong>AGOTADO POR HOY</strong> en sus productos (sin acceso a precios,
                      otras sedes ni ajustes).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const suggested =
                        slugify(editing.shortName || editing.name || 'sede') || 'sede';
                      setStaffError(null);
                      setEditing({
                        ...editing,
                        staffAccess: {
                          username: editing.staffAccess?.username || suggested,
                          password: editing.staffAccess?.password || '',
                          active: true,
                        },
                      });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#E6D8C8] hover:border-[#C81E1A] text-[11px] font-semibold text-[#553E34] hover:text-[#C81E1A] transition cursor-pointer shrink-0"
                  >
                    Sugerir usuario
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#2C1E18] mb-1">
                      Usuario de la sede
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={editing.staffAccess?.username ?? ''}
                      onChange={(e) => {
                        setStaffError(null);
                        setEditing({
                          ...editing,
                          staffAccess: {
                            username: e.target.value,
                            password: editing.staffAccess?.password ?? '',
                            active: editing.staffAccess?.active !== false,
                          },
                        });
                      }}
                      placeholder={`Ej. ${slugify(editing.shortName || 'ciudad-montes') || 'sede'}`}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E6D8C8] text-xs sm:text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#2C1E18] mb-1">
                      Contraseña de la sede
                    </label>
                    <div className="relative">
                      <input
                        type={showStaffPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={editing.staffAccess?.password ?? ''}
                        onChange={(e) => {
                          setStaffError(null);
                          setEditing({
                            ...editing,
                            staffAccess: {
                              username: editing.staffAccess?.username ?? '',
                              password: e.target.value,
                              active: editing.staffAccess?.active !== false,
                            },
                          });
                        }}
                        placeholder="Mínimo 4 caracteres"
                        className="w-full pl-3 pr-9 py-2 rounded-xl bg-white border border-[#E6D8C8] text-xs sm:text-sm font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowStaffPassword((v) => !v)}
                        aria-label={showStaffPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7E6559] hover:text-[#2C1E18] cursor-pointer"
                      >
                        {showStaffPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {(editing.staffAccess?.username || editing.staffAccess?.password) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2C1E18] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editing.staffAccess?.active !== false}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            staffAccess: {
                              username: editing.staffAccess?.username ?? '',
                              password: editing.staffAccess?.password ?? '',
                              active: e.target.checked,
                            },
                          })
                        }
                        className="accent-[#4C6447] w-4 h-4"
                      />
                      Acceso de esta sede activo
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setStaffError(null);
                        setEditing({ ...editing, staffAccess: undefined });
                      }}
                      className="text-[11px] font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      Quitar usuario de esta sede
                    </button>
                  </div>
                )}

                {staffError && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{staffError}</span>
                  </div>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2C1E18] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={editing.active}
                  onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                  className="accent-[#4C6447] w-4 h-4"
                />
                Sede visible en el menú público
              </label>
            </div>

            <div className="px-6 py-4 bg-[#FAF6F0] border-t border-[#E6D8C8] flex justify-end gap-2">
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
                Guardar sede
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
