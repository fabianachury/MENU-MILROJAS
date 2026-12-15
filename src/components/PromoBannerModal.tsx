import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import type { PromoBanner } from '../types/menu';
import { normalizeExternalUrl, normalizeWhatsappNumber } from '../utils/menuHelpers';

interface PromoBannerModalProps {
  banners: PromoBanner[];
  brandName: string;
  branchWhatsapp?: string;
  onClose: () => void;
}

function resolveBannerCta(
  banner: PromoBanner,
  branchWhatsapp?: string
): { href?: string; isWhatsapp: boolean; label: string } {
  if (banner.ctaType === 'whatsapp') {
    const hasIntent = Boolean(
      banner.ctaLabel?.trim() || banner.whatsappMessage?.trim() || banner.whatsappNumber?.trim()
    );
    if (!hasIntent) {
      return { href: undefined, isWhatsapp: true, label: '' };
    }
    const digits = normalizeWhatsappNumber(
      banner.whatsappNumber?.trim() || branchWhatsapp?.trim() || ''
    );
    const msg = banner.whatsappMessage?.trim();
    if (!digits && !msg) {
      return { href: undefined, isWhatsapp: true, label: '' };
    }
    const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
    const href = msg ? `${base}?text=${encodeURIComponent(msg)}` : base;
    return {
      href,
      isWhatsapp: true,
      label: banner.ctaLabel?.trim() || 'Escribir por WhatsApp',
    };
  }

  const url = normalizeExternalUrl(banner.ctaUrl);
  return {
    href: url,
    isWhatsapp: false,
    label: banner.ctaLabel?.trim() || (url ? 'Ver más' : ''),
  };
}

export function PromoBannerModal({
  banners,
  brandName,
  branchWhatsapp,
  onClose,
}: PromoBannerModalProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (banners.length > 1 && e.key === 'ArrowRight') {
        setIndex((prev) => (prev + 1) % banners.length);
      }
      if (banners.length > 1 && e.key === 'ArrowLeft') {
        setIndex((prev) => (prev - 1 + banners.length) % banners.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [banners.length, onClose]);

  const safeIndex = Math.min(index, Math.max(0, banners.length - 1));
  const current = banners[safeIndex];
  if (!current) return null;

  const imageUrl = current.image?.trim();
  const title = current.title?.trim();
  const description = current.description?.trim();
  const cta = resolveBannerCta(current, branchWhatsapp);
  const ctaUrl = cta.href;
  const ctaLabel = cta.label;
  const hasMultiple = banners.length > 1;
  const hasTextBody = Boolean(title || description);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col items-center max-w-[92vw] max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {imageUrl ? (
          /* Pure image container — hugs the exact image dimensions with zero white margins */
          <div className="relative inline-flex items-center justify-center rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar anuncio"
              className="absolute top-2.5 right-2.5 z-20 w-9 h-9 rounded-full bg-black/75 hover:bg-[#C81E1A] text-white border border-white/30 flex items-center justify-center backdrop-blur-xs shadow-lg transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {hasMultiple && (
              <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-full bg-black/70 text-white text-[11px] font-semibold backdrop-blur-xs">
                {safeIndex + 1} / {banners.length}
              </div>
            )}

            {ctaUrl ? (
              <a
                href={ctaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block leading-none"
              >
                <img
                  src={imageUrl}
                  alt={title || `Anuncio ${brandName}`}
                  className="block max-w-[90vw] max-h-[82vh] w-auto h-auto object-contain"
                />
              </a>
            ) : (
              <img
                src={imageUrl}
                alt={title || `Anuncio ${brandName}`}
                className="block max-w-[90vw] max-h-[82vh] w-auto h-auto object-contain"
              />
            )}

            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={() => setIndex((prev) => (prev - 1 + banners.length) % banners.length)}
                  aria-label="Anuncio anterior"
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/65 hover:bg-[#C81E1A] text-white border border-white/20 flex items-center justify-center shadow-md transition cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIndex((prev) => (prev + 1) % banners.length)}
                  aria-label="Siguiente anuncio"
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/65 hover:bg-[#C81E1A] text-white border border-white/20 flex items-center justify-center shadow-md transition cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Optional subtle text overlay only if admin wrote title/description along with image */}
            {hasTextBody && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-4 pt-8 pb-4 text-center text-white">
                {title && (
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold leading-tight drop-shadow-xs">
                    {title}
                  </h2>
                )}
                {description && (
                  <p className="text-xs sm:text-sm text-white/90 mt-1 leading-snug whitespace-pre-line">
                    {description}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Text-only banner card if no image was provided */
          <div className="relative w-full max-w-md rounded-2xl bg-[#2F1912] text-[#FDFBF7] border border-[#E46F18]/40 px-6 py-8 text-center shadow-2xl space-y-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar anuncio"
              className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-white/15 hover:bg-[#C81E1A] text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-[#F59A4E]">
              {brandName}
            </p>
            {title && (
              <h2 className="font-serif text-3xl font-semibold leading-tight">{title}</h2>
            )}
            {description && (
              <p className="text-sm text-[#E5D8C8] leading-relaxed whitespace-pre-line">
                {description}
              </p>
            )}
          </div>
        )}

        {/* Optional floating CTA link / WhatsApp button only if configured */}
        {ctaUrl && ctaLabel && (
          <a
            href={ctaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-3 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full text-white text-sm font-semibold shadow-lg transition cursor-pointer ${cta.isWhatsapp
                ? 'bg-[#25D366] hover:bg-[#1EB958]'
                : 'bg-[#C81E1A] hover:bg-[#A11612]'
              }`}
          >
            {cta.isWhatsapp && (
              <img
                src="/images/whatsapp-logo-white.svg"
                alt=""
                className="w-4 h-4 object-contain shrink-0"
              />
            )}
            <span>{ctaLabel}</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-90" />
          </a>
        )}

        {/* Dots if multiple banners */}
        {hasMultiple && (
          <div className="flex items-center justify-center gap-1.5 mt-3">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ver anuncio ${i + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${i === safeIndex ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                  }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
