import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Clock,
  ExternalLink,
  Info,
  Instagram,
  Mail,
  MapPin,
  Navigation,
  Phone,
  ShoppingBag,
} from 'lucide-react';
import type { Branch, CustomMenuButton, DeliveryPlatform, MenuCatalog } from '../types/menu';
import {
  getBranchCoverImage,
  isGenericBranchCover,
  normalizeExternalUrl,
  normalizeWhatsappNumber,
} from '../utils/menuHelpers';
import { CustomMenuIcon } from './HeaderDropdownMenu';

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
          className="w-11 h-5 object-contain select-none"
        />
      );
    case 'whatsapp':
      return (
        <img
          src="/images/whatsapp-logo-white.svg"
          alt="WhatsApp"
          className="w-7 h-7 object-contain select-none"
        />
      );
    case 'web':
      return (
        <img
          src="/images/tienda-online-logo.svg"
          alt="Tienda Online"
          className="w-9 h-9 object-contain select-none"
        />
      );
    case 'didi':
    case 'uber':
      return <Bike className="w-5 h-5" />;
    default:
      return <ShoppingBag className="w-5 h-5" />;
  }
}

/* =========================
   1. DELIVERY PAGE VIEW
   ========================= */
interface DeliveryPageViewProps {
  branch: Branch;
  platforms: DeliveryPlatform[];
  title: string;
  subtitle: string;
  onBackToCarta: () => void;
  onSwitchBranch: () => void;
}

export function DeliveryPageView({
  branch,
  platforms,
  title,
  subtitle,
  onBackToCarta,
  onSwitchBranch,
}: DeliveryPageViewProps) {
  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBackToCarta}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7E5F53] hover:text-[#C81E1A] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a la carta
        </button>

        <div className="flex items-center gap-2 text-[#C81E1A] pt-1">
          <Bike className="w-4 h-4" />
          <span className="text-xs uppercase tracking-[0.2em] font-semibold">{branch.name}</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#2F1912] leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-[#59392E] leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>

      {platforms.length === 0 ? (
        <div className="bg-white border border-[#E5D8C8] rounded-3xl p-8 text-center space-y-3">
          <p className="font-serif text-2xl font-semibold text-[#2F1912]">
            Esta sede no tiene plataformas de domicilio activas
          </p>
          <p className="text-sm text-[#7E5F53]">
            Puedes consultar nuestras otras sedes o volver a la carta de {branch.shortName}.
          </p>
          <button
            type="button"
            onClick={onSwitchBranch}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2F1912] hover:bg-[#C81E1A] text-white text-sm font-semibold transition cursor-pointer"
          >
            Ver otras sedes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                className={`group flex items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-white border border-[#E5D8C8] ${visuals.hoverBorder} shadow-xs hover:shadow-md transition-all cursor-pointer`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`w-14 h-12 px-2 rounded-2xl ${visuals.badgeBg} flex items-center justify-center shrink-0 shadow-xs`}
                  >
                    <PlatformIcon kind={visuals.icon} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-base sm:text-lg text-[#2F1912] truncate">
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
      )}
    </main>
  );
}

/* =========================
   2. CONTACTS PAGE VIEW
   ========================= */
interface ContactsPageViewProps {
  catalog: MenuCatalog;
  currentBranchId: string;
  title: string;
  subtitle: string;
  onSelectBranch: (branch: Branch) => void;
  onBackToCarta: () => void;
}

export function ContactsPageView({
  catalog,
  currentBranchId,
  title,
  subtitle,
  onSelectBranch,
  onBackToCarta,
}: ContactsPageViewProps) {
  const activeBranches = catalog.branches.filter((b) => b.active);
  const orderedBranches = [...activeBranches].sort((a, b) => {
    if (a.id === currentBranchId) return -1;
    if (b.id === currentBranchId) return 1;
    return 0;
  });

  const brandInstagram = catalog.brand.instagram?.trim();
  const brandInstagramHref = brandInstagram ? buildInstagramHref(brandInstagram) : undefined;

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBackToCarta}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7E5F53] hover:text-[#C81E1A] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a la carta
        </button>

        <div className="flex items-center gap-2 text-[#C81E1A] pt-1">
          <Phone className="w-4 h-4" />
          <span className="text-xs uppercase tracking-[0.2em] font-semibold">
            {catalog.brand.name}
          </span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#2F1912] leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-[#59392E] leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              className={`rounded-2xl border p-5 space-y-3.5 flex flex-col justify-between ${
                isCurrent
                  ? 'bg-[#FFFDF9] border-[#C81E1A]/45 ring-1 ring-[#C81E1A]/15 shadow-sm'
                  : 'bg-white border-[#E5D8C8]'
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-2xl font-semibold text-[#2F1912] leading-tight">
                        {b.name}
                      </h2>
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
                      onClick={() => onSelectBranch(b)}
                      className="px-3 py-1.5 rounded-xl bg-[#FAF6F0] hover:bg-[#2F1912] text-[#2F1912] hover:text-white border border-[#E5D8C8] text-xs font-semibold transition cursor-pointer shrink-0"
                    >
                      Ver carta
                    </button>
                  )}
                </div>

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
              </div>

              {(phoneHref || waHref || mapsHref) && (
                <div className="pt-3 border-t border-[#F2EAE0] flex flex-wrap gap-2">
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
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#1EB958] text-white text-xs font-semibold shadow-xs transition"
                    >
                      <img
                        src="/images/whatsapp-logo-white.svg"
                        alt=""
                        className="w-4 h-4 object-contain shrink-0"
                      />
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
      </div>

      {brandInstagram && brandInstagramHref && (
        <div className="p-4 rounded-2xl bg-white border border-[#E5D8C8] flex items-center justify-between gap-3 text-sm">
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
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </main>
  );
}

/* =========================
   3. BRANCHES PAGE VIEW
   ========================= */
interface BranchesPageViewProps {
  catalog: MenuCatalog;
  currentBranchId: string;
  welcomeBadge: string;
  welcomeMessage: string;
  onSelectBranch: (branch: Branch) => void;
  onBackToCarta: () => void;
}

export function BranchesPageView({
  catalog,
  currentBranchId,
  welcomeBadge,
  welcomeMessage,
  onSelectBranch,
  onBackToCarta,
}: BranchesPageViewProps) {
  const activeBranches = catalog.branches.filter((b) => b.active);

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBackToCarta}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7E5F53] hover:text-[#C81E1A] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a la carta
        </button>

        {welcomeBadge && (
          <div className="flex items-center gap-2 text-[#C81E1A] pt-1">
            <MapPin className="w-4 h-4" />
            <span className="text-xs uppercase tracking-[0.2em] font-semibold">
              {welcomeBadge}
            </span>
          </div>
        )}
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#2F1912] leading-tight">
          Nuestras Sedes
        </h1>
        {welcomeMessage && (
          <p className="text-sm sm:text-base text-[#59392E] leading-relaxed max-w-2xl">
            {welcomeMessage}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
        {activeBranches.map((b) => {
          const coverImage = getBranchCoverImage(catalog, b);
          const isGeneric = isGenericBranchCover(coverImage);
          const isSelected = b.id === currentBranchId;

          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBranch(b)}
              className={`group relative aspect-[3/4] sm:aspect-[4/5] rounded-2xl overflow-hidden bg-[#24130D] text-left shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C81E1A] ${
                isSelected ? 'ring-2 ring-[#C81E1A] ring-offset-2 ring-offset-[#FAF6F0]' : ''
              }`}
            >
              <img
                src={coverImage}
                alt={b.name}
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
                  {b.name}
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
    </main>
  );
}

/* =========================
   4. CUSTOM INFO PAGE VIEW
   ========================= */
interface CustomInfoPageViewProps {
  button: CustomMenuButton;
  brandName: string;
  onBackToCarta: () => void;
}

export function CustomInfoPageView({
  button,
  brandName,
  onBackToCarta,
}: CustomInfoPageViewProps) {
  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-6">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBackToCarta}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7E5F53] hover:text-[#C81E1A] transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a la carta
        </button>

        <div className="flex items-center gap-2 text-[#C81E1A] pt-1">
          <CustomMenuIcon icon={button.icon} className="w-4 h-4" />
          <span className="text-xs uppercase tracking-[0.2em] font-semibold">{brandName}</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#2F1912] leading-tight">
          {button.label}
        </h1>
        {button.subtitle?.trim() && (
          <p className="text-sm sm:text-base text-[#7E5F53]">{button.subtitle}</p>
        )}
      </div>

      <div className="bg-white border border-[#E5D8C8] rounded-3xl p-6 sm:p-8 shadow-xs">
        <p className="text-sm sm:text-base text-[#59392E] leading-relaxed whitespace-pre-line">
          {button.infoContent}
        </p>
      </div>
    </main>
  );
}

