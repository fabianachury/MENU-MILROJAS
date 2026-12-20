import { useEffect } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, MapPin, X } from 'lucide-react';
import type { Branch, MenuCatalog, ResolvedProduct } from '../types/menu';
import {
  formatPrice,
  getAvailableBranchesForProduct,
  getProductTagStyle,
} from '../utils/menuHelpers';

interface ProductDetailModalProps {
  catalog: MenuCatalog;
  branch: Branch;
  resolved: ResolvedProduct;
  onClose: () => void;
}

export function ProductDetailModal({
  catalog,
  branch,
  resolved,
  onClose,
}: ProductDetailModalProps) {
  const { product, price, variants, soldOut, statusLabel } = resolved;
  const hasVariants = Boolean(variants && variants.length > 0);
  const line = catalog.productLines.find((l) => l.id === product.lineId);
  const availableBranches = getAvailableBranchesForProduct(catalog, product);

  // Lock background page scroll and support Escape key while viewing product
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A0E0A]/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] sm:max-w-xl bg-[#FDFBF7] sm:rounded-3xl sm:border sm:border-[#E6D8C8] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Always-visible floating top controls (never scroll out of view on mobile) */}
        <div className="pointer-events-none absolute top-0 inset-x-0 z-30 flex items-center justify-between px-4 pt-3.5 sm:px-5 sm:pt-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Volver al menú"
            className="pointer-events-auto inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-[#2F1912]/80 hover:bg-[#C81E1A] text-white text-xs font-semibold border border-white/20 backdrop-blur-md shadow-lg transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Volver</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="pointer-events-auto w-10 h-10 rounded-full bg-[#2F1912]/80 hover:bg-[#C81E1A] text-white border border-white/20 flex items-center justify-center backdrop-blur-md shadow-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Single continuous scroll area: full-bleed photo flows seamlessly into the details sheet */}
        <div className="flex-1 overflow-y-auto overscroll-contain bg-[#FDFBF7]">
          {/* Edge-to-edge hero image */}
          <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] bg-[#24130D] overflow-hidden">
            <img
              src={product.image}
              alt={product.name}
              className={`w-full h-full object-cover object-center ${soldOut ? 'grayscale-[35%] opacity-80' : ''
                }`}
            />
            {/* Soft top gradient so floating controls always remain readable */}
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/55 via-black/20 to-transparent pointer-events-none" />
            {/* Soft bottom fade into the overlapping curved sheet */}
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />

            {soldOut && (
              <div className="absolute inset-0 bg-[#1A0D09]/35 flex items-center justify-center p-4 pointer-events-none">
                <span className="px-6 py-2.5 rounded-2xl bg-[#C81E1A]/95 text-white border-2 border-white/90 shadow-[0_12px_32px_rgba(0,0,0,0.5)] font-extrabold text-lg sm:text-2xl tracking-[0.15em] uppercase -rotate-6 text-center select-none">
                  AGOTADO POR HOY
                </span>
              </div>
            )}
          </div>

          {/* Seamless curved content sheet overlapping photo */}
          <div className="relative z-10 -mt-6 rounded-t-[28px] bg-[#FDFBF7] px-5 sm:px-7 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] space-y-5 shadow-[0_-8px_24px_rgba(31,15,10,0.12)]">
            {/* Subtle drag handle aesthetic */}
            <div className="w-10 h-1 rounded-full bg-[#E5D8C8] mx-auto -mt-2 mb-1" />

            {/* Section & status badges */}
            {(line || statusLabel || soldOut) && (
              <div className="flex flex-wrap items-center gap-2">
                {soldOut && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-[#C81E1A] text-white shadow-2xs">
                    Agotado hoy en {branch.shortName}
                  </span>
                )}
                {line && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#2F1912] text-[#FEF1E4]">
                    {line.name}
                  </span>
                )}
                {statusLabel && (
                  <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#C81E1A] text-white">
                    {statusLabel}
                  </span>
                )}
              </div>
            )}

            {/* Title & Price */}
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#2F1912] leading-[1.08]">
                {product.name}
              </h2>
              <div className="text-right shrink-0 pt-0.5">
                {hasVariants && (
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53]">
                    Desde
                  </p>
                )}
                <p className="text-xl sm:text-2xl font-bold text-[#C81E1A] leading-tight">
                  {formatPrice(price)}
                </p>
                <p className="text-[11px] text-[#7E5F53] mt-0.5">{branch.shortName}</p>
              </div>
            </div>

            {product.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {product.tags.map((tag) => (
                  <span
                    key={tag}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getProductTagStyle(tag)}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {product.description?.trim() && (
              <p className="text-sm sm:text-base text-[#59392E] leading-relaxed">
                {product.description}
              </p>
            )}

            {hasVariants && variants && (
              <div className="p-4 rounded-2xl bg-[#FAF6F0] border border-[#E5D8C8] space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#2F1912]">
                  Tamaños / Presentaciones disponibles
                </p>
                <div className="space-y-2">
                  {variants.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white border border-[#E5D8C8]"
                    >
                      <span className="text-sm font-semibold text-[#2F1912]">{v.label}</span>
                      <span className="text-base font-bold text-[#C81E1A] shrink-0">
                        {formatPrice(v.price)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {product.allergens && product.allergens.length > 0 && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FAF6F0] border border-[#E5D8C8] text-xs text-[#59392E]">
                <AlertCircle className="w-4 h-4 text-[#C81E1A] shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-[#2F1912]">Alérgenos: </span>
                  {product.allergens.join(' · ')}
                </div>
              </div>
            )}

            {/* Availability across branches */}
            <div className="pt-4 border-t border-[#F2EAE0]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7E5F53] mb-3 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C81E1A]" />
                Disponibilidad en sedes
              </p>
              <div className="flex flex-wrap gap-2">
                {availableBranches.map((b) => {
                  const branchSoldOut = Boolean(product.branchOverrides[b.id]?.soldOut);
                  return (
                    <span
                      key={b.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border ${branchSoldOut
                          ? 'bg-[#FCE9E7] text-[#A11612] border-[#C81E1A]/30'
                          : b.id === branch.id
                            ? 'bg-[#E7EFE4] text-[#354B31] border-[#4C6447]/30'
                            : 'bg-white text-[#59392E] border-[#E5D8C8]'
                        }`}
                    >
                      <CheckCircle2
                        className={`w-3.5 h-3.5 ${branchSoldOut ? 'text-[#C81E1A]' : 'text-[#4C6447]'
                          }`}
                      />
                      {b.shortName}
                      {branchSoldOut && (
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          · Agotado
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Clean inline bottom button inside the continuous scroll */}
            <div className="pt-3">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3.5 rounded-2xl text-sm font-semibold bg-[#2F1912] hover:bg-[#C81E1A] text-[#FDFBF7] transition shadow-sm cursor-pointer"
              >
                Volver al menú
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
