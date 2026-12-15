import { useEffect } from 'react';
import { ArrowRight, X, Sparkles } from 'lucide-react';
import type { Branch, MenuCatalog } from '../types/menu';
import {
  DEFAULT_BRAND_TEXTS,
  getBranchCoverImage,
  isGenericBranchCover,
  resolveBrandText,
} from '../utils/menuHelpers';

interface BranchSelectorModalProps {
  catalog: MenuCatalog;
  selectedBranchId: string | null;
  isFullScreenWelcome?: boolean;
  onSelectBranch: (branch: Branch) => void;
  onClose?: () => void;
}

export function BranchSelectorModal({
  catalog,
  selectedBranchId,
  isFullScreenWelcome = false,
  onSelectBranch,
  onClose,
}: BranchSelectorModalProps) {
  const activeBranches = catalog.branches.filter((b) => b.active);
  const welcomeBadge = resolveBrandText(
    catalog.brand.welcomeBadge,
    DEFAULT_BRAND_TEXTS.welcomeBadge
  ).trim();
  const welcomeMessage = resolveBrandText(
    catalog.brand.welcomeMessage,
    DEFAULT_BRAND_TEXTS.welcomeMessage
  ).trim();
  const welcomeFooterNote = resolveBrandText(
    catalog.brand.welcomeFooterNote,
    DEFAULT_BRAND_TEXTS.welcomeFooterNote
  ).trim();

  useEffect(() => {
    if (isFullScreenWelcome || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreenWelcome, onClose]);

  return (
    <div
      onClick={!isFullScreenWelcome && onClose ? onClose : undefined}
      className={`${isFullScreenWelcome
          ? 'min-h-screen bg-[#FAF6F0] colonial-pattern flex flex-col justify-center py-8 sm:py-10 px-4'
          : 'fixed inset-0 z-50 bg-[#1D100C]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto'
        }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-4xl mx-auto bg-[#FDFBF7] border border-[#E5D8C8] rounded-3xl shadow-2xl overflow-hidden ${isFullScreenWelcome ? '' : 'my-auto max-h-[92vh] overflow-y-auto'
          }`}
      >
        {/* Top ornamental banner with real brand emblem */}
        <div className="relative bg-[#2F1912] text-[#FAF6F0] px-6 sm:px-10 py-8 sm:py-10 overflow-hidden">
          <img
            src={catalog.brand.heroImage}
            alt={catalog.brand.name}
            className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1D100C]/95 via-[#2F1912]/88 to-[#2F1912]/70 pointer-events-none" />
          <div className="absolute bottom-0 inset-x-0 h-1 bg-gradient-to-r from-[#C81E1A] via-[#E46F18] to-[#C81E1A] pointer-events-none" />

          {!isFullScreenWelcome && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar selector de sede"
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-[#FAF6F0]/15 hover:bg-[#FAF6F0]/30 text-[#FAF6F0] flex items-center justify-center transition cursor-pointer shadow-sm"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-center gap-5 sm:gap-7 text-center sm:text-left">
            {catalog.brand.logoImage && (
              <img
                src={catalog.brand.logoImage}
                alt={catalog.brand.name}
                className="w-28 h-28 sm:w-32 sm:h-32 object-contain shrink-0 drop-shadow-[0_10px_22px_rgba(0,0,0,0.45)]"
              />
            )}
            <div className="max-w-xl">
              {welcomeBadge && (
                <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-[#F59A4E] font-semibold mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{welcomeBadge}</span>
                </div>
              )}
              <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-[#FDFBF7]">
                {catalog.brand.name}
              </h1>
              {welcomeMessage && (
                <p className="mt-2 text-sm sm:text-base text-[#E5D8C8] leading-relaxed">
                  {welcomeMessage}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Branch Cards */}
        <div className="p-4 sm:p-8">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
            {activeBranches.map((branch) => {
              const coverImage = getBranchCoverImage(catalog, branch);
              const isGeneric = isGenericBranchCover(coverImage);
              const isSelected = branch.id === selectedBranchId;

              return (
                <button
                  key={branch.id}
                  type="button"
                  onClick={() => onSelectBranch(branch)}
                  className={`group relative aspect-[3/4] sm:aspect-[4/5] rounded-2xl overflow-hidden bg-[#24130D] text-left shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C81E1A] ${
                    isSelected ? 'ring-2 ring-[#C81E1A] ring-offset-2 ring-offset-[#FDFBF7]' : ''
                  }`}
                >
                  <img
                    src={coverImage}
                    alt={branch.name}
                    loading="lazy"
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${
                      isGeneric
                        ? 'grayscale brightness-105 contrast-95 blur-[1.5px] scale-105 opacity-80 group-hover:opacity-90 group-hover:scale-110'
                        : 'group-hover:scale-105'
                    }`}
                  />

                  <div
                    className={`absolute inset-0 pointer-events-none ${
                      isGeneric
                        ? 'bg-gradient-to-b from-black/55 via-black/15 to-black/60'
                        : 'bg-gradient-to-b from-black/60 via-black/20 to-black/70'
                    }`}
                  />

                  <div className="relative z-10 p-4 sm:p-5 h-full flex flex-col justify-between">
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#FDFBF7] leading-[1.08] drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                      {branch.name}
                    </h2>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/15">
                      <span className="text-xs sm:text-sm font-semibold text-[#F5C59B] group-hover:text-white transition-colors">
                        Ir al menú
                      </span>

                      <span className="w-7 h-7 rounded-full bg-white/15 group-hover:bg-[#C81E1A] backdrop-blur-xs border border-white/25 text-white flex items-center justify-center shrink-0 transition-all duration-200 group-hover:translate-x-0.5">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {isFullScreenWelcome && welcomeFooterNote && (
            <div className="mt-6 pt-5 border-t border-[#F2EAE0] text-center text-xs text-[#7E5F53]">
              {welcomeFooterNote}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
