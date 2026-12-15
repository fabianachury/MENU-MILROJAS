import { AlertCircle, CheckCircle2, MapPin, X } from 'lucide-react';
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
  const { product, price, variants, statusLabel } = resolved;
  const hasVariants = Boolean(variants && variants.length > 0);
  const line = catalog.productLines.find((l) => l.id === product.lineId);
  const availableBranches = getAvailableBranchesForProduct(catalog, product);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E130E]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-[#FDFBF7] rounded-t-3xl sm:rounded-3xl border border-[#E6D8C8] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Header — full uncropped showcase */}
        <div className="relative bg-[#F6F1EA] shrink-0 flex items-center justify-center border-b border-[#E5D8C8]">
          <img
            src={product.image}
            alt={product.name}
            className="w-full max-h-[45vh] sm:max-h-[340px] object-contain"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="absolute top-3.5 right-3.5 z-20 w-10 h-10 rounded-full bg-[#2F1912]/75 hover:bg-[#2F1912] text-white flex items-center justify-center backdrop-blur-sm transition cursor-pointer shadow-md"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center gap-2 pointer-events-none">
            {line && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#2F1912]/85 text-[#FEF1E4] backdrop-blur-sm shadow-xs">
                {line.name}
              </span>
            )}
            {statusLabel && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#C81E1A] text-white shadow-xs">
                {statusLabel}
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div className="flex items-start justify-between gap-4">
            <h2 className="font-serif text-3xl font-semibold text-[#2F1912] leading-tight">
              {product.name}
            </h2>
            <div className="text-right shrink-0">
              {hasVariants && (
                <p className="text-[10px] uppercase tracking-wider font-semibold text-[#7E5F53]">
                  Desde
                </p>
              )}
              <p className="text-xl font-bold text-[#C81E1A]">{formatPrice(price)}</p>
              <p className="text-[11px] text-[#7E5F53]">{branch.shortName}</p>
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

          <p className="text-sm sm:text-base text-[#59392E] leading-relaxed">
            {product.description}
          </p>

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
            <p className="text-xs font-semibold uppercase tracking-wider text-[#7E5F53] mb-2.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C81E1A]" />
              Disponibilidad en sedes
            </p>
            <div className="flex flex-wrap gap-2">
              {availableBranches.map((b) => (
                <span
                  key={b.id}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border ${
                    b.id === branch.id
                      ? 'bg-[#E7EFE4] text-[#354B31] border-[#4C6447]/30'
                      : 'bg-white text-[#59392E] border-[#E5D8C8]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4C6447]" />
                  {b.shortName}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="p-4 sm:px-6 bg-[#FAF6F0] border-t border-[#E5D8C8] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-sm font-semibold bg-[#2F1912] hover:bg-[#C81E1A] text-[#FDFBF7] transition shadow-sm cursor-pointer"
          >
            Volver al menú
          </button>
        </div>
      </div>
    </div>
  );
}

