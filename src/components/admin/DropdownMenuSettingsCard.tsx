import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bike,
  LayoutGrid,
  MapPin,
  Menu,
  Phone,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  CustomMenuButton,
  CustomMenuIconKey,
  MenuCatalog,
} from '../../types/menu';
import {
  DEFAULT_BRAND_TEXTS,
  normalizeExternalUrl,
  normalizeWhatsappNumber,
  resolveBrandText,
} from '../../utils/menuHelpers';

interface DropdownMenuSettingsCardProps {
  catalog: MenuCatalog;
  onUpdateCatalog: (updater: (prev: MenuCatalog) => MenuCatalog) => void;
  onNotify: (msg: string) => void;
}

const ICON_OPTIONS: { value: CustomMenuIconKey; label: string }[] = [
  { value: 'credit-card', label: 'Bonos / Tarjeta' },
  { value: 'calendar', label: 'Calendario / Reservas' },
  { value: 'bag', label: 'Bolsa / Tienda / Pickup' },
  { value: 'message', label: 'WhatsApp / Mensaje' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'gift', label: 'Regalo / Eventos' },
  { value: 'map', label: 'Ubicación' },
  { value: 'star', label: 'Destacado / Reseñas' },
  { value: 'info', label: 'Información' },
  { value: 'link', label: 'Enlace / Web' },
];

const QUICK_BUTTON_PRESETS: {
  label: string;
  subtitle: string;
  icon: CustomMenuIconKey;
  actionType: 'url' | 'info' | 'whatsapp';
  whatsappMessage?: string;
}[] = [
  {
    label: 'Bonos',
    subtitle: 'Bonos de regalo',
    icon: 'credit-card',
    actionType: 'whatsapp',
    whatsappMessage: '¡Hola! Quiero información sobre los bonos de regalo.',
  },
  {
    label: 'Reservas',
    subtitle: 'Reserva tu mesa',
    icon: 'calendar',
    actionType: 'whatsapp',
    whatsappMessage: '¡Hola! Quiero hacer una reserva de mesa.',
  },
  {
    label: 'Instagram',
    subtitle: 'Síguenos en redes',
    icon: 'instagram',
    actionType: 'url',
  },
  {
    label: 'Eventos',
    subtitle: 'Cotiza tu evento especial',
    icon: 'gift',
    actionType: 'whatsapp',
    whatsappMessage: '¡Hola! Quiero cotizar un evento o pedido especial.',
  },
];

export function DropdownMenuSettingsCard({
  catalog,
  onUpdateCatalog,
  onNotify,
}: DropdownMenuSettingsCardProps) {
  const [menuButtonLabel, setMenuButtonLabel] = useState(() =>
    resolveBrandText(catalog.brand.menuButtonLabel, DEFAULT_BRAND_TEXTS.menuButtonLabel)
  );
  const [showContactsInMenu, setShowContactsInMenu] = useState(
    catalog.brand.showContactsInMenu !== false
  );
  const [showBottomNav, setShowBottomNav] = useState(catalog.brand.showBottomNav !== false);
  const [bottomNavShowCarta, setBottomNavShowCarta] = useState(
    catalog.brand.bottomNavShowCarta !== false
  );
  const [bottomNavShowDelivery, setBottomNavShowDelivery] = useState(
    catalog.brand.bottomNavShowDelivery !== false
  );
  const [bottomNavShowContacts, setBottomNavShowContacts] = useState(
    catalog.brand.bottomNavShowContacts !== false
  );
  const [bottomNavShowBranches, setBottomNavShowBranches] = useState(
    catalog.brand.bottomNavShowBranches !== false
  );
  const [buttons, setButtons] = useState<CustomMenuButton[]>(
    () =>
      catalog.brand.customMenuButtons?.map((b) => ({
        ...b,
        showInBottomBar: b.showInBottomBar !== false,
      })) ?? []
  );

  useEffect(() => {
    setMenuButtonLabel(
      resolveBrandText(catalog.brand.menuButtonLabel, DEFAULT_BRAND_TEXTS.menuButtonLabel)
    );
    setShowContactsInMenu(catalog.brand.showContactsInMenu !== false);
    setShowBottomNav(catalog.brand.showBottomNav !== false);
    setBottomNavShowCarta(catalog.brand.bottomNavShowCarta !== false);
    setBottomNavShowDelivery(catalog.brand.bottomNavShowDelivery !== false);
    setBottomNavShowContacts(catalog.brand.bottomNavShowContacts !== false);
    setBottomNavShowBranches(catalog.brand.bottomNavShowBranches !== false);
    setButtons(
      catalog.brand.customMenuButtons?.map((b) => ({
        ...b,
        showInBottomBar: b.showInBottomBar !== false,
      })) ?? []
    );
  }, [catalog.brand]);

  const addButton = (preset?: (typeof QUICK_BUTTON_PRESETS)[number]) => {
    const next: CustomMenuButton = {
      id: `menu-btn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: preset?.label ?? '',
      subtitle: preset?.subtitle ?? '',
      actionType: preset?.actionType ?? 'url',
      url: '',
      whatsappNumber: '',
      whatsappMessage: preset?.whatsappMessage ?? '',
      infoContent: '',
      icon: preset?.icon ?? 'link',
      showInBottomBar: true,
      active: true,
    };
    setButtons((prev) => [...prev, next]);
  };

  const updateButton = (id: string, patch: Partial<CustomMenuButton>) => {
    setButtons((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const removeButton = (id: string) => {
    setButtons((prev) => prev.filter((b) => b.id !== id));
  };

  const moveButton = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= buttons.length) return;
    setButtons((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: CustomMenuButton[] = buttons
      .map((b) => ({
        ...b,
        label: b.label.trim(),
        subtitle: b.subtitle?.trim() || undefined,
        url: b.actionType === 'url' ? (normalizeExternalUrl(b.url) ?? b.url?.trim()) : undefined,
        whatsappNumber:
          b.actionType === 'whatsapp'
            ? normalizeWhatsappNumber(b.whatsappNumber) || undefined
            : undefined,
        whatsappMessage:
          b.actionType === 'whatsapp' ? b.whatsappMessage?.trim() || undefined : undefined,
        infoContent: b.actionType === 'info' ? b.infoContent?.trim() : undefined,
        icon: b.icon ?? 'link',
        showInBottomBar: b.showInBottomBar !== false,
      }))
      .filter((b) => b.label.length > 0);

    onUpdateCatalog((prev) => ({
      ...prev,
      brand: {
        ...prev.brand,
        menuButtonLabel: menuButtonLabel.trim() || DEFAULT_BRAND_TEXTS.menuButtonLabel,
        showContactsInMenu,
        showBottomNav,
        bottomNavShowCarta,
        bottomNavShowDelivery,
        bottomNavShowContacts,
        bottomNavShowBranches,
        customMenuButtons: cleaned,
      },
    }));
    onNotify('Barra inferior y menú desplegable actualizados.');
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white border border-[#E5D8C8] rounded-2xl p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#2F1912] text-[#F5C59B] flex items-center justify-center shrink-0">
            <Menu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#2F1912]">
              Barra Inferior Fija y Menú Desplegable
            </h2>
            <p className="text-xs text-[#7E5F53]">
              Elige qué accesos aparecen en la <strong>barra oscura inferior</strong> (estilo app) y
              en el menú desplegable superior (<strong>Bonos, Reservas, Domicilios, Contactos...</strong>).
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#E5D8C8] text-xs font-semibold text-[#2F1912] cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={showBottomNav}
            onChange={(e) => setShowBottomNav(e.target.checked)}
            className="accent-[#C81E1A] w-4 h-4"
          />
          Barra inferior fija activa
        </label>
      </div>

      {/* Built-in Bottom Bar & Header Options */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#E5D8C8] space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#2F1912]">
            Accesos principales en la barra inferior
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="flex items-center gap-2 p-2.5 rounded-lg bg-white border border-[#E5D8C8] cursor-pointer">
              <input
                type="checkbox"
                checked={bottomNavShowCarta}
                onChange={(e) => setBottomNavShowCarta(e.target.checked)}
                className="accent-[#C81E1A] w-3.5 h-3.5"
              />
              <LayoutGrid className="w-3.5 h-3.5 text-[#C81E1A]" />
              <span className="font-semibold text-[#2F1912]">Carta</span>
            </label>

            <label className="flex items-center gap-2 p-2.5 rounded-lg bg-white border border-[#E5D8C8] cursor-pointer">
              <input
                type="checkbox"
                checked={bottomNavShowDelivery}
                onChange={(e) => setBottomNavShowDelivery(e.target.checked)}
                className="accent-[#C81E1A] w-3.5 h-3.5"
              />
              <Bike className="w-3.5 h-3.5 text-[#C81E1A]" />
              <span className="font-semibold text-[#2F1912]">Domicilios</span>
            </label>

            <label className="flex items-center gap-2 p-2.5 rounded-lg bg-white border border-[#E5D8C8] cursor-pointer">
              <input
                type="checkbox"
                checked={bottomNavShowContacts}
                onChange={(e) => setBottomNavShowContacts(e.target.checked)}
                className="accent-[#C81E1A] w-3.5 h-3.5"
              />
              <Phone className="w-3.5 h-3.5 text-[#2F1912]" />
              <span className="font-semibold text-[#2F1912]">Contactos</span>
            </label>

            <label className="flex items-center gap-2 p-2.5 rounded-lg bg-white border border-[#E5D8C8] cursor-pointer">
              <input
                type="checkbox"
                checked={bottomNavShowBranches}
                onChange={(e) => setBottomNavShowBranches(e.target.checked)}
                className="accent-[#C81E1A] w-3.5 h-3.5"
              />
              <MapPin className="w-3.5 h-3.5 text-[#E46F18]" />
              <span className="font-semibold text-[#2F1912]">Sedes</span>
            </label>
          </div>
          <p className="text-[11px] text-[#7E5F53]">
            <strong>Domicilios</strong> se muestra automáticamente solo cuando la sede tiene
            plataformas configuradas en la pestaña <strong>Sedes</strong>.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#FAF6F0] border border-[#E5D8C8] space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#2F1912] mb-1">
              Texto del botón desplegable superior (pantallas grandes)
            </label>
            <input
              type="text"
              value={menuButtonLabel}
              onChange={(e) => setMenuButtonLabel(e.target.value)}
              placeholder="Menú"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5D8C8] text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#2F1912] font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={showContactsInMenu}
              onChange={(e) => setShowContactsInMenu(e.target.checked)}
              className="accent-[#4C6447] w-4 h-4"
            />
            Mostrar también «Contactos» dentro del menú desplegable superior (≡)
          </label>
        </div>
      </div>

      {/* Custom Buttons Section */}
      <div className="space-y-3 pt-2 border-t border-[#F2EAE0]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wider font-bold text-[#C81E1A]">
              Secciones / botones adicionales ({buttons.length})
            </p>
            <p className="text-[11px] text-[#7E5F53]">
              Agrega <strong>Bonos</strong>, <strong>Reservas</strong>, <strong>Eventos</strong>,{' '}
              <strong>Instagram</strong> o cualquier enlace / chat WhatsApp / ventana informativa.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_BUTTON_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => addButton(preset)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] hover:bg-[#FCE9E7] border border-[#E5D8C8] hover:border-[#C81E1A]/40 text-xs font-semibold text-[#2F1912] transition cursor-pointer"
              >
                <Plus className="w-3 h-3 text-[#C81E1A]" />
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => addButton()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2F1912] hover:bg-[#C81E1A] text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nuevo botón
            </button>
          </div>
        </div>

        {buttons.length === 0 ? (
          <p className="text-xs text-[#7E5F53] bg-[#FAF6F0]/60 border border-dashed border-[#E5D8C8] rounded-xl px-4 py-4 text-center">
            No has agregado secciones adicionales todavía. Prueba los atajos de arriba como{' '}
            <strong>+ Bonos</strong> o <strong>+ Reservas</strong> para verlos aparecer en la barra
            inferior.
          </p>
        ) : (
          <div className="space-y-3">
            {buttons.map((btn, index) => (
              <div
                key={btn.id}
                className="p-4 rounded-xl bg-[#FAF6F0]/70 border border-[#E5D8C8] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-1">
                      Nombre del botón *
                    </label>
                    <input
                      type="text"
                      value={btn.label}
                      onChange={(e) => updateButton(btn.id, { label: e.target.value })}
                      placeholder="Ej. Bonos, Reservas..."
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs font-semibold text-[#2F1912]"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-1">
                      Subtítulo corto (para el menú ≡)
                    </label>
                    <input
                      type="text"
                      value={btn.subtitle ?? ''}
                      onChange={(e) => updateButton(btn.id, { subtitle: e.target.value })}
                      placeholder="Ej. Bonos de regalo"
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs text-[#2F1912]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-1">
                      Ícono
                    </label>
                    <select
                      value={btn.icon ?? 'link'}
                      onChange={(e) =>
                        updateButton(btn.id, { icon: e.target.value as CustomMenuIconKey })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs text-[#2F1912]"
                    >
                      {ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-1">
                      Acción al tocar
                    </label>
                    <select
                      value={btn.actionType}
                      onChange={(e) =>
                        updateButton(btn.id, {
                          actionType: e.target.value as 'url' | 'info' | 'whatsapp',
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs text-[#2F1912]"
                    >
                      <option value="whatsapp">Chat WhatsApp</option>
                      <option value="url">Abrir enlace (URL)</option>
                      <option value="info">Mostrar texto informativo</option>
                    </select>
                  </div>
                </div>

                {btn.actionType === 'whatsapp' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-4">
                      <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-1">
                        WhatsApp (vacío = usa el de la sede)
                      </label>
                      <input
                        type="text"
                        value={btn.whatsappNumber ?? ''}
                        onChange={(e) => updateButton(btn.id, { whatsappNumber: e.target.value })}
                        placeholder="Ej. 3105550142"
                        className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs font-mono text-[#2F1912]"
                      />
                    </div>
                    <div className="sm:col-span-8">
                      <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-1">
                        Mensaje de saludo en WhatsApp
                      </label>
                      <input
                        type="text"
                        value={btn.whatsappMessage ?? ''}
                        onChange={(e) => updateButton(btn.id, { whatsappMessage: e.target.value })}
                        placeholder="Ej. ¡Hola! Quiero información sobre los bonos de regalo."
                        className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs text-[#2F1912]"
                      />
                    </div>
                  </div>
                ) : btn.actionType === 'url' ? (
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-1">
                      Enlace / URL de destino *
                    </label>
                    <input
                      type="text"
                      value={btn.url ?? ''}
                      onChange={(e) => updateButton(btn.id, { url: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs font-mono text-[#2F1912]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53] mb-1">
                      Texto informativo a mostrar *
                    </label>
                    <textarea
                      rows={2}
                      value={btn.infoContent ?? ''}
                      onChange={(e) => updateButton(btn.id, { infoContent: e.target.value })}
                      placeholder="Escribe la información que aparecerá al hacer clic en este botón..."
                      className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E5D8C8] text-xs text-[#2F1912]"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#59392E] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={btn.active}
                        onChange={(e) => updateButton(btn.id, { active: e.target.checked })}
                        className="accent-[#4C6447] w-3.5 h-3.5"
                      />
                      Activo
                    </label>

                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F1912] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={btn.showInBottomBar !== false}
                        onChange={(e) =>
                          updateButton(btn.id, { showInBottomBar: e.target.checked })
                        }
                        className="accent-[#C81E1A] w-3.5 h-3.5"
                      />
                      Mostrar en la barra inferior
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveButton(index, -1)}
                      title="Subir"
                      className="p-1.5 rounded-lg bg-white border border-[#E5D8C8] text-[#59392E] hover:border-[#2F1912] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === buttons.length - 1}
                      onClick={() => moveButton(index, 1)}
                      title="Bajar"
                      className="p-1.5 rounded-lg bg-white border border-[#E5D8C8] text-[#59392E] hover:border-[#2F1912] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeButton(btn.id)}
                      title="Eliminar botón"
                      className="p-1.5 rounded-lg bg-white border border-[#E5D8C8] text-[#7E5F53] hover:text-red-700 hover:border-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-[#F2EAE0] flex justify-end">
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2F1912] hover:bg-[#C81E1A] text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
        >
          <Save className="w-4 h-4" />
          Guardar barra inferior y menú
        </button>
      </div>
    </form>
  );
}
