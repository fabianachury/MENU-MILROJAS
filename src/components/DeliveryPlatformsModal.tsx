import {
  Bike,
  ExternalLink,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { Branch, DeliveryPlatform } from '../types/menu';

interface DeliveryPlatformsModalProps {
  branch: Branch;
  platforms: DeliveryPlatform[];
  title: string;
  subtitle: string;
  onClose: () => void;
}

function getPlatformVisuals(name: string): {
  badgeBg: string;
  hoverBorder: string;
  icon: 'rappi' | 'didi' | 'whatsapp' | 'web' | 'uber' | 'default';
} {
  const normalized = name.toLowerCase();
  if (normalized.includes('rappi')) {
    return {
      badgeBg: 'bg-[#FF441F] text-white',
      hoverBorder: 'hover:border-[#FF441F] hover:bg-[#FFF6F4]',
      icon: 'rappi',
    };
  }
  if (normalized.includes('didi')) {
    return {
      badgeBg: 'bg-[#FF6B00] text-white',
      hoverBorder: 'hover:border-[#FF6B00] hover:bg-[#FFF8F2]',
      icon: 'didi',
    };
  }
  if (normalized.includes('whatsapp') || normalized.includes('wa')) {
    return {
      badgeBg: 'bg-[#25D366] text-white',
      hoverBorder: 'hover:border-[#25D366] hover:bg-[#F1FCF4]',
      icon: 'whatsapp',
    };
  }
  if (normalized.includes('uber')) {
    return {
      badgeBg: 'bg-[#142328] text-[#06C167]',
      hoverBorder: 'hover:border-[#06C167] hover:bg-[#F3FBF7]',
      icon: 'uber',
    };
  }
  if (
    normalized.includes('tienda') ||
    normalized.includes('online') ||
    normalized.includes('web') ||
    normalized.includes('propio')
  ) {
    return {
      badgeBg: 'bg-gradient-to-br from-[#C81E1A] via-[#A11612] to-[#5E110E] text-white',
      hoverBorder: 'hover:border-[#C81E1A] hover:bg-[#FCE9E7]/50',
      icon: 'web',
    };
  }
  return {
    badgeBg: 'bg-[#2F1912] text-[#F59A4E]',
    hoverBorder: 'hover:border-[#C81E1A] hover:bg-[#FAF6F0]',
    icon: 'default',
  };
}

function PlatformIcon({ kind }: { kind: ReturnType<typeof getPlatformVisuals>['icon'] }) {
  switch (kind) {
    case 'rappi':
      return (
        <img
          src="/images/rappi-logo-white.svg"
          alt="Rappi"
          className="w-10 h-4 object-contain select-none"
        />
      );
    case 'whatsapp':
      return (
        <img
          src="/images/whatsapp-logo-white.svg"
          alt="WhatsApp"
          className="w-6 h-6 object-contain select-none"
        />
      );
    case 'web':
      return (
        <img
          src="/images/tienda-online-logo.svg"
          alt="Tienda Online"
          className="w-8 h-8 object-contain select-none"
        />
      );
    case 'didi':
    case 'uber':
      return <Bike className="w-5 h-5" />;
    default:
      return <ShoppingBag className="w-5 h-5" />;
  }
}

export function DeliveryPlatformsModal({
  branch,
  platforms,
  title,
  subtitle,
  onClose,
}: DeliveryPlatformsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E130E]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[#FDFBF7] rounded-t-3xl sm:rounded-3xl border border-[#E5D8C8] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative bg-[#2F1912] text-[#FDFBF7] px-6 py-5 border-b-2 border-[#C81E1A]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar domicilios"
            className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="pr-10">
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] font-semibold text-[#F59A4E]">
              <Bike className="w-3.5 h-3.5" />
              {branch.name}
            </span>
            <h2 className="font-serif text-3xl font-semibold mt-1 leading-tight">{title}</h2>
          </div>
        </div>

        {/* Platforms List */}
        <div className="p-6 overflow-y-auto space-y-4">
          {subtitle && <p className="text-sm text-[#59392E] leading-relaxed">{subtitle}</p>}

          <div className="space-y-2.5">
            {platforms.map((platform) => {
              const visuals = getPlatformVisuals(platform.name);
              const subtitleText =
                visuals.icon === 'rappi'
                  ? `Si tienes Rappi, lo tienes todo · ${branch.shortName}`
                  : visuals.icon === 'whatsapp'
                    ? `Atención y pedidos directos · ${branch.shortName}`
                    : visuals.icon === 'web'
                      ? `Compra directa sin intermediarios · ${branch.shortName}`
                      : `Pedir domicilio · ${branch.shortName}`;
              return (
                <a
                  key={platform.id}
                  href={platform.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-[#E5D8C8] ${visuals.hoverBorder} shadow-xs hover:shadow-md transition-all cursor-pointer`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-14 h-11 px-1.5 rounded-xl ${visuals.badgeBg} flex items-center justify-center shrink-0 shadow-xs`}
                    >
                      <PlatformIcon kind={visuals.icon} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-base text-[#2F1912] truncate">
                        {platform.name}
                      </p>
                      <p className="text-xs text-[#7E5F53] truncate">{subtitleText}</p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#7E5F53] group-hover:text-[#C81E1A] shrink-0 transition-colors" />
                </a>
              );
            })}
          </div>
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

