import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  ExternalLink,
  ImagePlus,
  Loader2,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  Type,
} from 'lucide-react';
import type { MenuCatalog } from '../../types/menu';
import {
  isCloudinaryConfigured,
  resolveCloudinaryConfig,
  uploadImageToCloudinary,
} from '../../utils/cloudinary';
import { DEFAULT_BRAND_TEXTS, resolveBrandText } from '../../utils/menuHelpers';
import { DropdownMenuSettingsCard } from './DropdownMenuSettingsCard';

interface SettingsTabProps {
  catalog: MenuCatalog;
  onUpdateCatalog: (updater: (prev: MenuCatalog) => MenuCatalog) => void;
  onNotify: (msg: string) => void;
}

export function SettingsTab({ catalog, onUpdateCatalog, onNotify }: SettingsTabProps) {
  const resolvedCloud = resolveCloudinaryConfig(catalog.brand.cloudinary);

  const [cloudName, setCloudName] = useState(resolvedCloud.cloudName);
  const [uploadPreset, setUploadPreset] = useState(resolvedCloud.uploadPreset);
  const [folder, setFolder] = useState(resolvedCloud.folder ?? 'milrojas-menu');

  const [brandName, setBrandName] = useState(catalog.brand.name);
  const [subtitle, setSubtitle] = useState(catalog.brand.subtitle);
  const [tagline, setTagline] = useState(catalog.brand.tagline);
  const [instagram, setInstagram] = useState(catalog.brand.instagram ?? '');
  const [logoImage, setLogoImage] = useState(catalog.brand.logoImage ?? '');
  const [heroImage, setHeroImage] = useState(catalog.brand.heroImage);

  const [footerNote, setFooterNote] = useState(() =>
    resolveBrandText(catalog.brand.footerNote, DEFAULT_BRAND_TEXTS.footerNote)
  );
  const [welcomeBadge, setWelcomeBadge] = useState(() =>
    resolveBrandText(catalog.brand.welcomeBadge, DEFAULT_BRAND_TEXTS.welcomeBadge)
  );
  const [welcomeMessage, setWelcomeMessage] = useState(() =>
    resolveBrandText(catalog.brand.welcomeMessage, DEFAULT_BRAND_TEXTS.welcomeMessage)
  );
  const [welcomeFooterNote, setWelcomeFooterNote] = useState(() =>
    resolveBrandText(catalog.brand.welcomeFooterNote, DEFAULT_BRAND_TEXTS.welcomeFooterNote)
  );
  const [otherBranchesEyebrow, setOtherBranchesEyebrow] = useState(() =>
    resolveBrandText(
      catalog.brand.otherBranchesEyebrow,
      DEFAULT_BRAND_TEXTS.otherBranchesEyebrow
    )
  );
  const [otherBranchesTitle, setOtherBranchesTitle] = useState(() =>
    resolveBrandText(catalog.brand.otherBranchesTitle, DEFAULT_BRAND_TEXTS.otherBranchesTitle)
  );
  const [otherBranchesSubtitle, setOtherBranchesSubtitle] = useState(() =>
    resolveBrandText(
      catalog.brand.otherBranchesSubtitle,
      DEFAULT_BRAND_TEXTS.otherBranchesSubtitle
    )
  );
  const [heroChangeBranchLabel, setHeroChangeBranchLabel] = useState(() =>
    resolveBrandText(
      catalog.brand.heroChangeBranchLabel,
      DEFAULT_BRAND_TEXTS.heroChangeBranchLabel
    )
  );
  const [allMenuTabLabel, setAllMenuTabLabel] = useState(() =>
    resolveBrandText(catalog.brand.allMenuTabLabel, DEFAULT_BRAND_TEXTS.allMenuTabLabel)
  );
  const [deliveryButtonLabel, setDeliveryButtonLabel] = useState(() =>
    resolveBrandText(catalog.brand.deliveryButtonLabel, DEFAULT_BRAND_TEXTS.deliveryButtonLabel)
  );
  const [deliveryModalTitle, setDeliveryModalTitle] = useState(() =>
    resolveBrandText(catalog.brand.deliveryModalTitle, DEFAULT_BRAND_TEXTS.deliveryModalTitle)
  );
  const [deliveryModalSubtitle, setDeliveryModalSubtitle] = useState(() =>
    resolveBrandText(
      catalog.brand.deliveryModalSubtitle,
      DEFAULT_BRAND_TEXTS.deliveryModalSubtitle
    )
  );
  const [contactsButtonLabel, setContactsButtonLabel] = useState(() =>
    resolveBrandText(catalog.brand.contactsButtonLabel, DEFAULT_BRAND_TEXTS.contactsButtonLabel)
  );
  const [contactsModalTitle, setContactsModalTitle] = useState(() =>
    resolveBrandText(catalog.brand.contactsModalTitle, DEFAULT_BRAND_TEXTS.contactsModalTitle)
  );
  const [contactsModalSubtitle, setContactsModalSubtitle] = useState(() =>
    resolveBrandText(
      catalog.brand.contactsModalSubtitle,
      DEFAULT_BRAND_TEXTS.contactsModalSubtitle
    )
  );

  // Sync form state if catalog is imported or reloaded from cloud
  useEffect(() => {
    const cloud = resolveCloudinaryConfig(catalog.brand.cloudinary);
    setCloudName(cloud.cloudName);
    setUploadPreset(cloud.uploadPreset);
    setFolder(cloud.folder ?? 'milrojas-menu');

    setBrandName(catalog.brand.name);
    setSubtitle(catalog.brand.subtitle);
    setTagline(catalog.brand.tagline);
    setInstagram(catalog.brand.instagram ?? '');
    setLogoImage(catalog.brand.logoImage ?? '');
    setHeroImage(catalog.brand.heroImage);

    setFooterNote(resolveBrandText(catalog.brand.footerNote, DEFAULT_BRAND_TEXTS.footerNote));
    setWelcomeBadge(
      resolveBrandText(catalog.brand.welcomeBadge, DEFAULT_BRAND_TEXTS.welcomeBadge)
    );
    setWelcomeMessage(
      resolveBrandText(catalog.brand.welcomeMessage, DEFAULT_BRAND_TEXTS.welcomeMessage)
    );
    setWelcomeFooterNote(
      resolveBrandText(catalog.brand.welcomeFooterNote, DEFAULT_BRAND_TEXTS.welcomeFooterNote)
    );
    setOtherBranchesEyebrow(
      resolveBrandText(
        catalog.brand.otherBranchesEyebrow,
        DEFAULT_BRAND_TEXTS.otherBranchesEyebrow
      )
    );
    setOtherBranchesTitle(
      resolveBrandText(catalog.brand.otherBranchesTitle, DEFAULT_BRAND_TEXTS.otherBranchesTitle)
    );
    setOtherBranchesSubtitle(
      resolveBrandText(
        catalog.brand.otherBranchesSubtitle,
        DEFAULT_BRAND_TEXTS.otherBranchesSubtitle
      )
    );
    setHeroChangeBranchLabel(
      resolveBrandText(
        catalog.brand.heroChangeBranchLabel,
        DEFAULT_BRAND_TEXTS.heroChangeBranchLabel
      )
    );
    setAllMenuTabLabel(
      resolveBrandText(catalog.brand.allMenuTabLabel, DEFAULT_BRAND_TEXTS.allMenuTabLabel)
    );
    setDeliveryButtonLabel(
      resolveBrandText(catalog.brand.deliveryButtonLabel, DEFAULT_BRAND_TEXTS.deliveryButtonLabel)
    );
    setDeliveryModalTitle(
      resolveBrandText(catalog.brand.deliveryModalTitle, DEFAULT_BRAND_TEXTS.deliveryModalTitle)
    );
    setDeliveryModalSubtitle(
      resolveBrandText(
        catalog.brand.deliveryModalSubtitle,
        DEFAULT_BRAND_TEXTS.deliveryModalSubtitle
      )
    );
    setContactsButtonLabel(
      resolveBrandText(catalog.brand.contactsButtonLabel, DEFAULT_BRAND_TEXTS.contactsButtonLabel)
    );
    setContactsModalTitle(
      resolveBrandText(catalog.brand.contactsModalTitle, DEFAULT_BRAND_TEXTS.contactsModalTitle)
    );
    setContactsModalSubtitle(
      resolveBrandText(
        catalog.brand.contactsModalSubtitle,
        DEFAULT_BRAND_TEXTS.contactsModalSubtitle
      )
    );
  }, [catalog.brand]);

  const [testingUpload, setTestingUpload] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; url?: string } | null>(
    null
  );
  const testFileRef = useRef<HTMLInputElement>(null);

  const configured = isCloudinaryConfigured({ cloudName, uploadPreset, folder });

  const handleSaveCloudinary = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCatalog((prev) => ({
      ...prev,
      brand: {
        ...prev.brand,
        cloudinary: {
          cloudName: cloudName.trim(),
          uploadPreset: uploadPreset.trim(),
          folder: folder.trim() || 'milrojas-menu',
        },
      },
    }));
    onNotify('Configuración de Cloudinary guardada. Ya puedes subir fotos desde Productos.');
  };

  const handleSaveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCatalog((prev) => ({
      ...prev,
      brand: {
        ...prev.brand,
        name: brandName.trim() || prev.brand.name,
        subtitle: subtitle.trim(),
        tagline: tagline.trim(),
        instagram: instagram.trim() || undefined,
        logoImage: logoImage.trim() || undefined,
        heroImage: heroImage.trim() || prev.brand.heroImage,
      },
    }));
    onNotify('Datos de marca y eslogan actualizados.');
  };

  const handleSaveTexts = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCatalog((prev) => ({
      ...prev,
      brand: {
        ...prev.brand,
        tagline: tagline.trim(),
        footerNote: footerNote.trim(),
        instagram: instagram.trim() || undefined,
        welcomeBadge: welcomeBadge.trim(),
        welcomeMessage: welcomeMessage.trim(),
        welcomeFooterNote: welcomeFooterNote.trim(),
        otherBranchesEyebrow: otherBranchesEyebrow.trim(),
        otherBranchesTitle: otherBranchesTitle.trim(),
        otherBranchesSubtitle: otherBranchesSubtitle.trim(),
        heroChangeBranchLabel: heroChangeBranchLabel.trim(),
        allMenuTabLabel: allMenuTabLabel.trim(),
        deliveryButtonLabel: deliveryButtonLabel.trim(),
        deliveryModalTitle: deliveryModalTitle.trim(),
        deliveryModalSubtitle: deliveryModalSubtitle.trim(),
        contactsButtonLabel: contactsButtonLabel.trim(),
        contactsModalTitle: contactsModalTitle.trim(),
        contactsModalSubtitle: contactsModalSubtitle.trim(),
      },
    }));
    onNotify('Textos de la carta pública actualizados.');
  };

  const handleRestoreDefaultTexts = () => {
    setFooterNote(DEFAULT_BRAND_TEXTS.footerNote);
    setWelcomeBadge(DEFAULT_BRAND_TEXTS.welcomeBadge);
    setWelcomeMessage(DEFAULT_BRAND_TEXTS.welcomeMessage);
    setWelcomeFooterNote(DEFAULT_BRAND_TEXTS.welcomeFooterNote);
    setOtherBranchesEyebrow(DEFAULT_BRAND_TEXTS.otherBranchesEyebrow);
    setOtherBranchesTitle(DEFAULT_BRAND_TEXTS.otherBranchesTitle);
    setOtherBranchesSubtitle(DEFAULT_BRAND_TEXTS.otherBranchesSubtitle);
    setHeroChangeBranchLabel(DEFAULT_BRAND_TEXTS.heroChangeBranchLabel);
    setAllMenuTabLabel(DEFAULT_BRAND_TEXTS.allMenuTabLabel);
    setDeliveryButtonLabel(DEFAULT_BRAND_TEXTS.deliveryButtonLabel);
    setDeliveryModalTitle(DEFAULT_BRAND_TEXTS.deliveryModalTitle);
    setDeliveryModalSubtitle(DEFAULT_BRAND_TEXTS.deliveryModalSubtitle);
    setContactsButtonLabel(DEFAULT_BRAND_TEXTS.contactsButtonLabel);
    setContactsModalTitle(DEFAULT_BRAND_TEXTS.contactsModalTitle);
    setContactsModalSubtitle(DEFAULT_BRAND_TEXTS.contactsModalSubtitle);
    onNotify('Textos restablecidos en el formulario. Haz clic en "Guardar textos" para aplicar.');
  };

  const handleTestUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTestingUpload(true);
    setTestResult(null);
    try {
      const url = await uploadImageToCloudinary(file, {
        cloudName: cloudName.trim(),
        uploadPreset: uploadPreset.trim(),
        folder: folder.trim() || 'milrojas-menu',
      });
      setTestResult({
        ok: true,
        message: '¡Conexión exitosa! La imagen se subió y optimizó automáticamente en Cloudinary.',
        url,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'No se pudo completar la carga de prueba.',
      });
    } finally {
      setTestingUpload(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Dropdown Menu Manager */}
      <DropdownMenuSettingsCard
        catalog={catalog}
        onUpdateCatalog={onUpdateCatalog}
        onNotify={onNotify}
      />

      {/* Public Menu Editable Texts Card (Full Width) */}
      <form
        onSubmit={handleSaveTexts}
        className="bg-white border border-[#E5D8C8] rounded-2xl p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FEF1E4] text-[#C95B10] flex items-center justify-center shrink-0">
              <Type className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#2F1912]">
                Textos y Eslogan de la Carta Pública
              </h2>
              <p className="text-xs text-[#7E5F53]">
                Edita cualquier texto visible del menú. Si dejas un campo opcional vacío, ese texto
                se ocultará automáticamente.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRestoreDefaultTexts}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5D8C8] bg-[#FAF6F0] hover:bg-[#F2EAE0] text-xs font-semibold text-[#59392E] transition cursor-pointer self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar textos por defecto
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Group 1: Pie de página */}
          <div className="p-4 rounded-xl bg-[#FAF6F0]/70 border border-[#E5D8C8] space-y-3">
            <p className="text-xs uppercase tracking-wider font-bold text-[#C81E1A]">
              Pie de página (Footer)
            </p>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                Eslogan / Frase del negocio
              </label>
              <textarea
                rows={3}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Ej. Hojaldre artesanal horneado cada mañana..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                Nota legal / de precios
              </label>
              <textarea
                rows={3}
                value={footerNote}
                onChange={(e) => setFooterNote(e.target.value)}
                placeholder="Ej. Precios expresados en pesos colombianos (COP)..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                Instagram / Red social (opcional)
              </label>
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@milrojasvilladeleyva"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
              />
            </div>
          </div>

          {/* Group 2: Pantalla de bienvenida */}
          <div className="p-4 rounded-xl bg-[#FAF6F0]/70 border border-[#E5D8C8] space-y-3">
            <p className="text-xs uppercase tracking-wider font-bold text-[#C81E1A]">
              Pantalla de bienvenida (Selector de sedes)
            </p>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                Etiqueta superior
              </label>
              <input
                type="text"
                value={welcomeBadge}
                onChange={(e) => setWelcomeBadge(e.target.value)}
                placeholder="Carta Digital por Sede"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                Mensaje de bienvenida
              </label>
              <textarea
                rows={3}
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                Nota inferior (códigos QR)
              </label>
              <textarea
                rows={2}
                value={welcomeFooterNote}
                onChange={(e) => setWelcomeFooterNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
              />
            </div>
          </div>

          {/* Group 3: Menú y Otras Sedes */}
          <div className="p-4 rounded-xl bg-[#FAF6F0]/70 border border-[#E5D8C8] space-y-3">
            <p className="text-xs uppercase tracking-wider font-bold text-[#C81E1A]">
              Carta y bloque «Otras sedes»
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Pestaña principal del menú
                </label>
                <input
                  type="text"
                  value={allMenuTabLabel}
                  onChange={(e) => setAllMenuTabLabel(e.target.value)}
                  placeholder="Toda la carta"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Enlace para cambiar de sede (banner)
                </label>
                <input
                  type="text"
                  value={heroChangeBranchLabel}
                  onChange={(e) => setHeroChangeBranchLabel(e.target.value)}
                  placeholder="¿Estás en otra sede? Cambiar aquí"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                Etiqueta bloque «Otras sedes»
              </label>
              <input
                type="text"
                value={otherBranchesEyebrow}
                onChange={(e) => setOtherBranchesEyebrow(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                Título bloque «Otras sedes»
              </label>
              <input
                type="text"
                value={otherBranchesTitle}
                onChange={(e) => setOtherBranchesTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                Descripción bloque «Otras sedes»
              </label>
              <textarea
                rows={2}
                value={otherBranchesSubtitle}
                onChange={(e) => setOtherBranchesSubtitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
              />
            </div>

            <div className="pt-2 border-t border-[#E5D8C8] space-y-2.5">
              <p className="text-[11px] uppercase tracking-wider font-bold text-[#C81E1A]">
                Botón y ventana de Domicilios
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Texto del botón (encabezado)
                </label>
                <input
                  type="text"
                  value={deliveryButtonLabel}
                  onChange={(e) => setDeliveryButtonLabel(e.target.value)}
                  placeholder="DOMICILIOS"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Título ventana de plataformas
                </label>
                <input
                  type="text"
                  value={deliveryModalTitle}
                  onChange={(e) => setDeliveryModalTitle(e.target.value)}
                  placeholder="Domicilios"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Subtítulo ventana de plataformas
                </label>
                <input
                  type="text"
                  value={deliveryModalSubtitle}
                  onChange={(e) => setDeliveryModalSubtitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5D8C8] space-y-2.5">
              <p className="text-[11px] uppercase tracking-wider font-bold text-[#2F1912]">
                Botón y ventana de Contactos
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Texto del botón (encabezado)
                </label>
                <input
                  type="text"
                  value={contactsButtonLabel}
                  onChange={(e) => setContactsButtonLabel(e.target.value)}
                  placeholder="CONTACTOS"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Título ventana de contactos
                </label>
                <input
                  type="text"
                  value={contactsModalTitle}
                  onChange={(e) => setContactsModalTitle(e.target.value)}
                  placeholder="Sedes y Contactos"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Subtítulo ventana de contactos
                </label>
                <input
                  type="text"
                  value={contactsModalSubtitle}
                  onChange={(e) => setContactsModalSubtitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#F2EAE0] flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C81E1A] hover:bg-[#A11612] text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Guardar textos del menú
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Brand Identity Card */}
        <form
          onSubmit={handleSaveBrand}
          className="bg-white border border-[#E5D8C8] rounded-2xl p-6 space-y-5 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#2F1912]">
                Identidad de Marca y Portada
              </h2>
              <p className="text-xs text-[#7E5F53]">
                Personaliza el nombre visible del negocio, subtítulo superior, logo y foto de
                portada.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Nombre del negocio
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Subtítulo (barra superior)
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    URL / Ruta del Logo
                  </label>
                  <input
                    type="text"
                    value={logoImage}
                    onChange={(e) => setLogoImage(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                    URL / Ruta Foto de Portada
                  </label>
                  <input
                    type="text"
                    value={heroImage}
                    onChange={(e) => setHeroImage(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-xs font-mono"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#E5D8C8] text-xs text-[#59392E]">
                <strong className="text-[#2F1912]">Seguridad de contraseña:</strong> en producción,
                tu contraseña de administrador se configura directamente en el servidor de Vercel (
                <code className="px-1 bg-white rounded font-mono">ADMIN_PASSWORD</code>) y nunca
                queda visible en el código público.
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#F2EAE0] flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2F1912] hover:bg-[#C81E1A] text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Guardar identidad
            </button>
          </div>
        </form>

        {/* Cloudinary Card */}
        <form
          onSubmit={handleSaveCloudinary}
          className="bg-white border border-[#E5D8C8] rounded-2xl p-6 space-y-5 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FCE9E7] text-[#C81E1A] flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#2F1912]">
                    Fotos en Cloudinary
                  </h2>
                  <p className="text-xs text-[#7E5F53]">
                    Sube fotos desde tu PC o celular con optimización WebP automática
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                  configured
                    ? 'bg-[#E7EFE4] text-[#354B31]'
                    : 'bg-[#FEF1E4] text-[#C95B10]'
                }`}
              >
                {configured ? 'Conectado' : 'Pendiente'}
              </span>
            </div>

            {/* Step-by-step quick guide */}
            <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#E5D8C8] text-xs text-[#59392E] space-y-2">
              <p className="font-semibold text-[#2F1912] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#E46F18]" />
                Cómo obtener estos 2 datos gratis en 2 minutos:
              </p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  Crea tu cuenta gratis en{' '}
                  <a
                    href="https://cloudinary.com/users/register_free"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#C81E1A] font-semibold underline inline-flex items-center gap-0.5"
                  >
                    cloudinary.com <ExternalLink className="w-3 h-3" />
                  </a>
                  .
                </li>
                <li>
                  En el Dashboard copia tu <strong>Cloud Name</strong> (ej.{' '}
                  <code className="px-1 bg-white rounded">dxyz12345</code>).
                </li>
                <li>
                  Ve a <strong>Settings → Upload → Upload presets → Add upload preset</strong>,
                  elige Signing Mode: <strong>Unsigned</strong>, ponle un nombre (ej.{' '}
                  <code className="px-1 bg-white rounded">milrojas_menu</code>) y guarda.
                </li>
                <li>Pega ambos valores aquí abajo y haz clic en Guardar.</li>
              </ol>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Cloud Name *
                </label>
                <input
                  type="text"
                  value={cloudName}
                  onChange={(e) => setCloudName(e.target.value)}
                  placeholder="Ej. dmilrojas2026"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Upload Preset (modo Unsigned) *
                </label>
                <input
                  type="text"
                  value={uploadPreset}
                  onChange={(e) => setUploadPreset(e.target.value)}
                  placeholder="Ej. milrojas_menu"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2F1912] mb-1">
                  Carpeta en Cloudinary (opcional)
                </label>
                <input
                  type="text"
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                  placeholder="milrojas-menu"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm font-mono"
                />
              </div>
            </div>

            {/* Test upload button */}
            <div className="pt-1">
              <input
                ref={testFileRef}
                type="file"
                accept="image/*,.heic,.heif,.HEIC,.HEIF,.webp,.avif"
                onChange={handleTestUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={!configured || testingUpload}
                onClick={() => testFileRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E5D8C8] bg-[#FAF6F0] hover:bg-[#F2EAE0] disabled:opacity-45 text-xs font-semibold text-[#2F1912] transition cursor-pointer"
              >
                {testingUpload ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C81E1A]" />
                    Subiendo foto de prueba...
                  </>
                ) : (
                  <>
                    <ImagePlus className="w-3.5 h-3.5 text-[#C81E1A]" />
                    Probar subiendo una imagen ahora
                  </>
                )}
              </button>

              {testResult && (
                <div
                  className={`mt-3 p-3 rounded-xl text-xs border flex items-start gap-2.5 ${
                    testResult.ok
                      ? 'bg-[#E7EFE4]/70 border-[#4C6447]/30 text-[#354B31]'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#4C6447]" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  )}
                  <div className="space-y-1.5 min-w-0">
                    <p className="font-medium">{testResult.message}</p>
                    {testResult.url && (
                      <img
                        src={testResult.url}
                        alt="Prueba Cloudinary"
                        className="w-24 h-16 object-cover rounded-lg border border-[#4C6447]/30"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-[#F2EAE0] flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C81E1A] hover:bg-[#A11612] text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Guardar configuración Cloudinary
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
