import { useEffect } from 'react';
import {
  Clock,
  ExternalLink,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Info,
  X,
} from 'lucide-react';
import type { Branch, MenuCatalog } from '../types/menu';
import { normalizeExternalUrl, normalizeWhatsappNumber } from '../utils/menuHelpers';

interface ContactsModalProps {
  catalog: MenuCatalog;
  currentBranchId: string;
  title: string;
  subtitle: string;
  onSelectBranch: (branch: Branch) => void;
  onClose: () => void;
}

function buildPhoneHref(phone: string): string | undefined {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : undefined;
}

function buildWhatsappHref(whatsapp: string): string | undefined {
  const digits = normalizeWhatsappNumber(whatsapp);
  return digits ? `https://wa.me/${digits}` : undefined;
}

function buildInstagramHref(handle: string): string | undefined {
  const trimmed = handle.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return normalizeExternalUrl(trimmed);
  const username = trimmed.replace(/^@+/, '').replace(/\/+$/, '');
  return username ? `https://www.instagram.com/${username}/` : undefined;
}

export function ContactsModal({
  catalog,
  currentBranchId,
  title,
  subtitle,
  onSelectBranch,
  onClose,
}: ContactsModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const activeBranches = catalog.branches.filter((b) => b.active);
  // Put the currently viewed branch first for immediate convenience
  const orderedBranches = [...activeBranches].sort((a, b) => {
    if (a.id === currentBranchId) return -1;
    if (b.id === currentBranchId) return 1;
    return 0;
  });

  const brandInstagram = catalog.brand.instagram?.trim();
  const brandInstagramHref = brandInstagram ? buildInstagramHref(brandInstagram) : undefined;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E130E]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#FDFBF7] rounded-t-3xl sm:rounded-3xl border border-[#E5D8C8] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative bg-[#2F1912] text-[#FDFBF7] px-6 py-5 border-b-2 border-[#C81E1A] shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar contactos"
            className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="pr-10">
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] font-semibold text-[#F59A4E]">
              <Phone className="w-3.5 h-3.5" />
              {catalog.brand.name}
            </span>
            <h2 className="font-serif text-3xl font-semibold mt-1 leading-tight">{title}</h2>
            {subtitle && (
              <p className="text-xs sm:text-sm text-[#E5D8C8]/85 mt-1.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Branches Contact Cards */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {orderedBranches.map((b) => {
            const isCurrent = b.id === currentBranchId;
            const phoneHref = buildPhoneHref(b.phone);
            const waHref = buildWhatsappHref(b.whatsapp);
            const mapsHref = normalizeExternalUrl(b.mapsUrl);
            const branchIg = b.instagram?.trim();
            const branchIgHref = branchIg ? buildInstagramHref(branchIg) : undefined;

            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 ${
                  isCurrent
                    ? 'bg-[#FFFDF9] border-[#C81E1A]/45 ring-1 ring-[#C81E1A]/15 shadow-sm'
                    : 'bg-white border-[#E5D8C8]'
                }`}
              >
                {/* Branch Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-2xl font-semibold text-[#2F1912] leading-tight">
                        {b.name}
                      </h3>
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FCE9E7] text-[#C81E1A]">
                          Sede actual
                        </span>
                      )}
                      {b.badge && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FEF1E4] text-[#C95B10]">
                          {b.badge}
                        </span>
                      )}
                    </div>
                    {b.concept && (
                      <p className="text-xs font-medium text-[#C95B10] mt-0.5">{b.concept}</p>
                    )}
                  </div>

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectBranch(b);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#FAF6F0] hover:bg-[#2F1912] text-[#2F1912] hover:text-white border border-[#E5D8C8] text-xs font-semibold transition cursor-pointer shrink-0"
                    >
                      Ver carta
                    </button>
                  )}
                </div>

                {/* Branch Info Details */}
                <div className="space-y-2 text-xs sm:text-sm text-[#59392E]">
                  {b.address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#C81E1A] shrink-0 mt-0.5" />
                      <span>
                        {b.address}
                        {b.neighborhood &&
                          !b.address.toLowerCase().includes(b.neighborhood.toLowerCase()) && (
                            <span className="text-[#7E5F53]"> · {b.neighborhood}</span>
                          )}
                      </span>
                    </div>
                  )}

                  {b.hours && (
                    <div className="flex items-start gap-2">
                      <Clock className="w-4 h-4 text-[#E46F18] shrink-0 mt-0.5" />
                      <span>{b.hours}</span>
                    </div>
                  )}

                  {b.phone && (
                    <div className="flex items-start gap-2">
                      <Phone className="w-4 h-4 text-[#4C6447] shrink-0 mt-0.5" />
                      <span>{b.phone}</span>
                    </div>
                  )}

                  {b.email?.trim() && (
                    <div className="flex items-start gap-2">
                      <Mail className="w-4 h-4 text-[#9C7836] shrink-0 mt-0.5" />
                      <a
                        href={`mailto:${b.email.trim()}`}
                        className="hover:text-[#C81E1A] underline underline-offset-2 break-all"
                      >
                        {b.email.trim()}
                      </a>
                    </div>
                  )}

                  {branchIg && branchIgHref && (
                    <div className="flex items-start gap-2">
                      <Instagram className="w-4 h-4 text-[#C81E1A] shrink-0 mt-0.5" />
                      <a
                        href={branchIgHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#C81E1A] font-medium underline underline-offset-2"
                      >
                        {branchIg}
                      </a>
                    </div>
                  )}

                  {b.contactNotes?.trim() && (
                    <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#FAF6F0] border border-[#E5D8C8] text-xs text-[#59392E]">
                      <Info className="w-3.5 h-3.5 text-[#E46F18] shrink-0 mt-0.5" />
                      <span>{b.contactNotes.trim()}</span>
                    </div>
                  )}
                </div>

                {/* Quick Action Buttons */}
                {(phoneHref || waHref || mapsHref) && (
                  <div className="pt-2 border-t border-[#F2EAE0] flex flex-wrap gap-2">
                    {phoneHref && (
                      <a
                        href={phoneHref}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF6F0] hover:bg-[#2F1912] text-[#2F1912] hover:text-white border border-[#E5D8C8] text-xs font-semibold transition"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Llamar
                      </a>
                    )}
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1FA855] hover:bg-[#178A44] text-white text-xs font-semibold shadow-xs transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                        <ExternalLink className="w-3 h-3 opacity-85" />
                      </a>
                    )}
                    {mapsHref && (
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FCE9E7] hover:bg-[#C81E1A] text-[#A11612] hover:text-white border border-[#C81E1A]/25 text-xs font-semibold transition"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Cómo llegar
                        <ExternalLink className="w-3 h-3 opacity-85" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Brand-level Instagram if configured */}
          {brandInstagram && brandInstagramHref && (
            <div className="p-3.5 rounded-2xl bg-[#FAF6F0] border border-[#E5D8C8] flex items-center justify-between gap-3 text-xs">
              <span className="text-[#59392E] font-medium flex items-center gap-2">
                <Instagram className="w-4 h-4 text-[#C81E1A]" />
                Síguenos en Instagram
              </span>
              <a
                href={brandInstagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#C81E1A] hover:underline"
              >
                {brandInstagram}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>

        {/* Footer */}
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

