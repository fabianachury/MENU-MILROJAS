import { useEffect, useRef, useState } from 'react';
import {
  Bike,
  Calendar,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Gift,
  Info,
  Link2,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import type { Branch, CustomMenuButton, CustomMenuIconKey } from '../types/menu';
import { normalizeExternalUrl, normalizeWhatsappNumber } from '../utils/menuHelpers';
import { TikTokIcon } from './TikTokIcon';

interface HeaderDropdownMenuProps {
  branch: Branch;
  menuButtonLabel: string;
  hasDelivery: boolean;
  deliveryButtonLabel: string;
  deliveryPlatformNames: string[];
  showContacts: boolean;
  contactsButtonLabel: string;
  customButtons: CustomMenuButton[];
  onOpenDelivery: () => void;
  onOpenContacts: () => void;
  onOpenCustomInfo: (button: CustomMenuButton) => void;
}

export function CustomMenuIcon({
  icon = 'link',
  className = 'w-4 h-4',
}: {
  icon?: CustomMenuIconKey;
  className?: string;
}) {
  switch (icon) {
    case 'credit-card':
      return <CreditCard className={className} />;
    case 'instagram':
      return <TikTokIcon className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'bag':
      return <ShoppingBag className={className} />;
    case 'message':
      return <MessageCircle className={className} />;
    case 'map':
      return <MapPin className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'info':
      return <Info className={className} />;
    case 'link':
    default:
      return <Link2 className={className} />;
  }
}

export function resolveCustomButtonWhatsappUrl(
  btn: CustomMenuButton,
  branchWhatsapp?: string
): string | undefined {
  const digits = normalizeWhatsappNumber(btn.whatsappNumber?.trim() || branchWhatsapp?.trim() || '');
  const msg = btn.whatsappMessage?.trim();
  if (!digits && !msg) return undefined;
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return msg ? `${base}?text=${encodeURIComponent(msg)}` : base;
}

export function HeaderDropdownMenu({
  branch,
  menuButtonLabel,
  hasDelivery,
  deliveryButtonLabel,
  deliveryPlatformNames,
  showContacts,
  contactsButtonLabel,
  customButtons,
  onOpenDelivery,
  onOpenContacts,
  onOpenCustomInfo,
}: HeaderDropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeCustomButtons = customButtons.filter((btn) => {
    if (!btn.active || !btn.label.trim()) return false;
    if (btn.actionType === 'info') return Boolean(btn.infoContent?.trim());
    if (btn.actionType === 'whatsapp') {
      return Boolean(resolveCustomButtonWhatsappUrl(btn, branch.whatsapp));
    }
    return Boolean(normalizeExternalUrl(btn.url));
  });

  const totalItems =
    (hasDelivery ? 1 : 0) + (showContacts ? 1 : 0) + activeCustomButtons.length;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (totalItems === 0) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Cerrar menú de opciones' : 'Abrir menú de opciones'}
        className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold transition cursor-pointer shadow-sm ${
          open
            ? 'bg-[#FDFBF7] text-[#2F1912]'
            : 'bg-[#C81E1A] hover:bg-[#A11612] text-white'
        }`}
      >
        {open ? (
          <X className="w-4 h-4 shrink-0" />
        ) : (
          <Menu className="w-4 h-4 text-[#FEF1E4] shrink-0" />
        )}
        <span className="hidden sm:inline">{menuButtonLabel}</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2.5 w-72 sm:w-80 rounded-2xl bg-[#FDFBF7] border border-[#E5D8C8] shadow-2xl overflow-hidden z-40">
          {/* Header strip */}
          <div className="px-4 py-2.5 bg-[#2F1912] text-[#FDFBF7] flex items-center justify-between border-b-2 border-[#C81E1A]">
            <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#F59A4E] truncate">
              Opciones · {branch.shortName}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar menú"
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Menu Items */}
          <div className="p-2 space-y-1 max-h-[70vh] overflow-y-auto">
            {hasDelivery && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenDelivery();
                }}
                className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#FCE9E7]/70 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl ${
                      deliveryPlatformNames.length === 1 &&
                      deliveryPlatformNames[0].toLowerCase().includes('rappi')
                        ? 'bg-[#FF441F] px-1'
                        : 'bg-[#C81E1A]'
                    } text-white flex items-center justify-center shrink-0 shadow-xs`}
                  >
                    {deliveryPlatformNames.length === 1 &&
                    deliveryPlatformNames[0].toLowerCase().includes('rappi') ? (
                      <img
                        src="/images/rappi-logo-white.svg"
                        alt="Rappi"
                        className="w-full h-3.5 object-contain select-none"
                      />
                    ) : (
                      <Bike className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold tracking-wide text-[#2F1912] group-hover:text-[#C81E1A] truncate">
                      {deliveryButtonLabel}
                    </p>
                    <p className="text-[11px] text-[#7E5F53] truncate">
                      {deliveryPlatformNames.join(' · ')}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#7E5F53] group-hover:text-[#C81E1A] shrink-0" />
              </button>
            )}

            {showContacts && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenContacts();
                }}
                className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#FAF6F0] text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#2F1912] text-[#F5C59B] flex items-center justify-center shrink-0 shadow-xs">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold tracking-wide text-[#2F1912] group-hover:text-[#C81E1A] truncate">
                      {contactsButtonLabel}
                    </p>
                    <p className="text-[11px] text-[#7E5F53] truncate">
                      Todas las sedes, horarios y teléfonos
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#7E5F53] group-hover:text-[#C81E1A] shrink-0" />
              </button>
            )}

            {activeCustomButtons.length > 0 && (hasDelivery || showContacts) && (
              <div className="my-1 border-t border-[#F2EAE0]" />
            )}

            {activeCustomButtons.map((btn) => {
              if (btn.actionType === 'info') {
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpenCustomInfo(btn);
                    }}
                    className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#FAF6F0] text-left transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#FEF1E4] text-[#C95B10] border border-[#E46F18]/25 flex items-center justify-center shrink-0">
                        <CustomMenuIcon icon={btn.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold tracking-wide text-[#2F1912] group-hover:text-[#C81E1A] truncate">
                          {btn.label}
                        </p>
                        {btn.subtitle?.trim() && (
                          <p className="text-[11px] text-[#7E5F53] truncate">{btn.subtitle}</p>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#7E5F53] group-hover:text-[#C81E1A] shrink-0" />
                  </button>
                );
              }

              const href =
                btn.actionType === 'whatsapp'
                  ? resolveCustomButtonWhatsappUrl(btn, branch.whatsapp)
                  : normalizeExternalUrl(btn.url);
              if (!href) return null;

              const isWa = btn.actionType === 'whatsapp';

              return (
                <a
                  key={btn.id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#FAF6F0] text-left transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isWa
                          ? 'bg-[#25D366] text-white shadow-xs'
                          : 'bg-[#FEF1E4] text-[#C95B10] border border-[#E46F18]/25'
                      }`}
                    >
                      {isWa ? (
                        <img
                          src="/images/whatsapp-logo-white.svg"
                          alt="WhatsApp"
                          className="w-5 h-5 object-contain select-none"
                        />
                      ) : (
                        <CustomMenuIcon icon={btn.icon} className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold tracking-wide text-[#2F1912] group-hover:text-[#C81E1A] truncate">
                        {btn.label}
                      </p>
                      {btn.subtitle?.trim() && (
                        <p className="text-[11px] text-[#7E5F53] truncate">{btn.subtitle}</p>
                      )}
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-[#7E5F53] group-hover:text-[#C81E1A] shrink-0" />
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface CustomInfoModalProps {
  button: CustomMenuButton;
  brandName: string;
  onClose: () => void;
}

export function CustomInfoModal({ button, brandName, onClose }: CustomInfoModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E130E]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#FDFBF7] rounded-t-3xl sm:rounded-3xl border border-[#E5D8C8] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-[#2F1912] text-[#FDFBF7] px-6 py-5 border-b-2 border-[#C81E1A]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="pr-10">
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] font-semibold text-[#F59A4E]">
              <CustomMenuIcon icon={button.icon} className="w-3.5 h-3.5" />
              {brandName}
            </span>
            <h2 className="font-serif text-3xl font-semibold mt-1 leading-tight">{button.label}</h2>
            {button.subtitle?.trim() && (
              <p className="text-xs sm:text-sm text-[#E5D8C8]/85 mt-1">{button.subtitle}</p>
            )}
          </div>
        </div>

        <div className="p-6 overflow-y-auto">
          <p className="text-sm sm:text-base text-[#59392E] leading-relaxed whitespace-pre-line">
            {button.infoContent}
          </p>
        </div>

        <div className="px-6 py-4 bg-[#FAF6F0] border-t border-[#E5D8C8] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#2F1912] hover:bg-[#C81E1A] text-[#FDFBF7] transition cursor-pointer"
          >
            Volver al menú
          </button>
        </div>
      </div>
    </div>
  );
}

