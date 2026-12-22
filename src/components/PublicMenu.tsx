import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  LayoutGrid,
  MapPin,
  Phone,
} from 'lucide-react';
import type { Branch, CustomMenuButton, MenuCatalog, ResolvedProduct } from '../types/menu';
import {
  buildTikTokHref,
  DEFAULT_BRAND_TEXTS,
  formatPrice,
  getActiveBannersForBranch,
  getBranchCoverImage,
  getBranchDeliveryPlatforms,
  getEnabledLinesForBranch,
  getProductsForBranchAndLine,
  getProductTagStyle,
  isGenericBranchCover,
  resolveBrandText,
} from '../utils/menuHelpers';
import { BottomNavBar, type BottomNavActiveKey } from './BottomNavBar';
import { HeaderDropdownMenu } from './HeaderDropdownMenu';
import { LineIcon } from './LineIcon';
import { ProductDetailModal } from './ProductDetailModal';
import { PromoBannerModal } from './PromoBannerModal';
import { TikTokIcon } from './TikTokIcon';
import {
  BranchesPageView,
  ContactsPageView,
  CustomInfoPageView,
  DeliveryPageView,
} from './PublicSectionViews';

type PublicView =
  | { type: 'hub' }
  | { type: 'section'; lineId: string }
  | { type: 'delivery' }
  | { type: 'contacts' }
  | { type: 'branches' }
  | { type: 'custom-info'; buttonId: string };

function parseViewFromSearch(search: string): PublicView {
  const params = new URLSearchParams(search);
  const vista = params.get('vista');
  if (vista === 'domicilios') return { type: 'delivery' };
  if (vista === 'contactos') return { type: 'contacts' };
  if (vista === 'sedes') return { type: 'branches' };
  if (vista === 'info') {
    const buttonId = params.get('btn');
    if (buttonId) return { type: 'custom-info', buttonId };
  }
  const seccion = params.get('seccion');
  if (seccion) return { type: 'section', lineId: seccion };
  return { type: 'hub' };
}

function buildUrlForPublicState(
  branchSlug: string,
  view: PublicView,
  productId?: string | null
): string {
  const url = new URL(window.location.href);
  url.pathname = '/';
  url.hash = '';
  url.searchParams.set('sede', branchSlug);
  url.searchParams.delete('seccion');
  url.searchParams.delete('vista');
  url.searchParams.delete('btn');
  url.searchParams.delete('producto');

  if (view.type === 'section') {
    url.searchParams.set('seccion', view.lineId);
  } else if (view.type === 'delivery') {
    url.searchParams.set('vista', 'domicilios');
  } else if (view.type === 'contacts') {
    url.searchParams.set('vista', 'contactos');
  } else if (view.type === 'branches') {
    url.searchParams.set('vista', 'sedes');
  } else if (view.type === 'custom-info') {
    url.searchParams.set('vista', 'info');
    url.searchParams.set('btn', view.buttonId);
  }

  if (productId) {
    url.searchParams.set('producto', productId);
  }

  return url.toString();
}

function areViewsEqual(a: PublicView, b: PublicView): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'section' && b.type === 'section') return a.lineId === b.lineId;
  if (a.type === 'custom-info' && b.type === 'custom-info') return a.buttonId === b.buttonId;
  return true;
}

interface PublicMenuProps {
  catalog: MenuCatalog;
  branch: Branch;
  onOpenBranchSelector: () => void;
  onSelectBranch: (branch: Branch) => void;
}

export function PublicMenu({
  catalog,
  branch,
  onSelectBranch,
}: PublicMenuProps) {
  const [activeView, setActiveView] = useState<PublicView>(() =>
    typeof window !== 'undefined' ? parseViewFromSearch(window.location.search) : { type: 'hub' }
  );
  const [activeProductId, setActiveProductId] = useState<string | null>(() =>
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('producto')
      : null
  );
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);

  // Sync in-menu views & product modal with mobile/browser Back & Forward buttons
  useEffect(() => {
    const syncFromLocation = () => {
      const nextView = parseViewFromSearch(window.location.search);
      const nextProductId = new URLSearchParams(window.location.search).get('producto');
      setActiveProductId(nextProductId);
      setActiveView((prev) => {
        if (!areViewsEqual(prev, nextView)) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
        return nextView;
      });
    };

    window.addEventListener('popstate', syncFromLocation);
    return () => window.removeEventListener('popstate', syncFromLocation);
  }, []);

  const activeBanners = useMemo(
    () => getActiveBannersForBranch(catalog, branch.id),
    [catalog, branch.id]
  );

  const bannerSessionKey = useMemo(() => {
    const ids = activeBanners.map((b) => b.id).join(',');
    return `milrojas_promo_seen_${branch.id}_${ids}`;
  }, [activeBanners, branch.id]);

  useEffect(() => {
    if (activeBanners.length === 0) {
      setIsPromoModalOpen(false);
      return;
    }
    const allShowOnce = activeBanners.every((b) => b.showOncePerSession !== false);
    if (allShowOnce) {
      try {
        if (sessionStorage.getItem(bannerSessionKey) === '1') {
          setIsPromoModalOpen(false);
          return;
        }
      } catch {
        // ignore storage errors
      }
    }
    setIsPromoModalOpen(true);
  }, [activeBanners, bannerSessionKey]);

  const handleClosePromoModal = () => {
    setIsPromoModalOpen(false);
    try {
      sessionStorage.setItem(bannerSessionKey, '1');
    } catch {
      // ignore
    }
  };

  const enabledLines = useMemo(
    () => getEnabledLinesForBranch(catalog, branch),
    [catalog, branch]
  );

  const allSections = useMemo(() => {
    return enabledLines
      .map((line) => {
        const products = getProductsForBranchAndLine(catalog, branch, line.id);
        const coverImage =
          line.coverImage?.trim() || products[0]?.product.image || catalog.brand.heroImage;
        const allSoldOut = products.length > 0 && products.every((rp) => rp.soldOut);
        return { line, products, coverImage, allSoldOut };
      })
      .filter((section) => section.products.length > 0);
  }, [catalog, branch, enabledLines]);

  const activeProduct: ResolvedProduct | null = useMemo(() => {
    if (!activeProductId) return null;
    for (const section of allSections) {
      const found = section.products.find((rp) => rp.product.id === activeProductId);
      if (found) return found;
    }
    return null;
  }, [allSections, activeProductId]);

  const navigateTo = (view: PublicView) => {
    const sameView = areViewsEqual(activeView, view) && !activeProductId;
    setActiveView(view);
    setActiveProductId(null);

    if (typeof window !== 'undefined') {
      const nextUrl = buildUrlForPublicState(branch.slug, view, null);
      if (!sameView && nextUrl !== window.location.href) {
        window.history.pushState({ fromApp: true }, '', nextUrl);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openProductModal = (resolved: ResolvedProduct) => {
    setActiveProductId(resolved.product.id);
    if (typeof window !== 'undefined') {
      const nextUrl = buildUrlForPublicState(branch.slug, activeView, resolved.product.id);
      if (nextUrl !== window.location.href) {
        window.history.pushState({ fromApp: true, fromAppProduct: true }, '', nextUrl);
      }
    }
  };

  const closeProductModal = () => {
    if (
      typeof window !== 'undefined' &&
      (window.history.state as { fromAppProduct?: boolean } | null)?.fromAppProduct
    ) {
      window.history.back();
      return;
    }
    setActiveProductId(null);
    if (typeof window !== 'undefined') {
      const nextUrl = buildUrlForPublicState(branch.slug, activeView, null);
      window.history.replaceState({ fromApp: true }, '', nextUrl);
    }
  };

  const handleSelectBranchInline = (nextBranch: Branch) => {
    setActiveView({ type: 'hub' });
    setActiveProductId(null);
    onSelectBranch(nextBranch);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeSection = useMemo(() => {
    if (activeView.type !== 'section') return null;
    return allSections.find((s) => s.line.id === activeView.lineId) ?? null;
  }, [allSections, activeView]);

  const otherBranches = catalog.branches.filter((b) => b.active && b.id !== branch.id);

  const footerNote = resolveBrandText(
    catalog.brand.footerNote,
    DEFAULT_BRAND_TEXTS.footerNote
  ).trim();
  const welcomeBadge = resolveBrandText(
    catalog.brand.welcomeBadge,
    DEFAULT_BRAND_TEXTS.welcomeBadge
  ).trim();
  const welcomeMessage = resolveBrandText(
    catalog.brand.welcomeMessage,
    DEFAULT_BRAND_TEXTS.welcomeMessage
  ).trim();
  const otherBranchesEyebrow = resolveBrandText(
    catalog.brand.otherBranchesEyebrow,
    DEFAULT_BRAND_TEXTS.otherBranchesEyebrow
  ).trim();
  const otherBranchesTitle = resolveBrandText(
    catalog.brand.otherBranchesTitle,
    DEFAULT_BRAND_TEXTS.otherBranchesTitle
  ).trim();
  const otherBranchesSubtitle = resolveBrandText(
    catalog.brand.otherBranchesSubtitle,
    DEFAULT_BRAND_TEXTS.otherBranchesSubtitle
  ).trim();

  const deliveryPlatforms = useMemo(() => getBranchDeliveryPlatforms(branch), [branch]);
  const hasDelivery = deliveryPlatforms.length > 0;
  const deliveryButtonLabel =
    resolveBrandText(
      catalog.brand.deliveryButtonLabel,
      DEFAULT_BRAND_TEXTS.deliveryButtonLabel
    ).trim() || DEFAULT_BRAND_TEXTS.deliveryButtonLabel;
  const deliveryModalTitle =
    resolveBrandText(
      catalog.brand.deliveryModalTitle,
      DEFAULT_BRAND_TEXTS.deliveryModalTitle
    ).trim() || DEFAULT_BRAND_TEXTS.deliveryModalTitle;
  const deliveryModalSubtitle = resolveBrandText(
    catalog.brand.deliveryModalSubtitle,
    DEFAULT_BRAND_TEXTS.deliveryModalSubtitle
  ).trim();

  const contactsButtonLabel =
    resolveBrandText(
      catalog.brand.contactsButtonLabel,
      DEFAULT_BRAND_TEXTS.contactsButtonLabel
    ).trim() || DEFAULT_BRAND_TEXTS.contactsButtonLabel;
  const contactsModalTitle =
    resolveBrandText(
      catalog.brand.contactsModalTitle,
      DEFAULT_BRAND_TEXTS.contactsModalTitle
    ).trim() || DEFAULT_BRAND_TEXTS.contactsModalTitle;
  const contactsModalSubtitle = resolveBrandText(
    catalog.brand.contactsModalSubtitle,
    DEFAULT_BRAND_TEXTS.contactsModalSubtitle
  ).trim();
  const menuButtonLabel =
    resolveBrandText(
      catalog.brand.menuButtonLabel,
      DEFAULT_BRAND_TEXTS.menuButtonLabel
    ).trim() || DEFAULT_BRAND_TEXTS.menuButtonLabel;

  const showContactsInMenu = catalog.brand.showContactsInMenu !== false;
  const customMenuButtons = catalog.brand.customMenuButtons ?? [];
  const showBottomNav = catalog.brand.showBottomNav !== false;
  const bottomNavShowCarta = catalog.brand.bottomNavShowCarta !== false;
  const bottomNavShowDelivery = catalog.brand.bottomNavShowDelivery !== false && hasDelivery;
  const bottomNavShowContacts = catalog.brand.bottomNavShowContacts !== false;
  const bottomNavShowBranches = catalog.brand.bottomNavShowBranches !== false;

  const activeCustomInfoButton: CustomMenuButton | null =
    activeView.type === 'custom-info'
      ? (customMenuButtons.find((b) => b.id === activeView.buttonId) ?? null)
      : null;

  const bottomNavActiveKey: BottomNavActiveKey =
    activeView.type === 'delivery'
      ? 'delivery'
      : activeView.type === 'contacts'
        ? 'contacts'
        : activeView.type === 'branches'
          ? 'branches'
          : activeView.type === 'custom-info'
            ? `custom-${activeView.buttonId}`
            : 'carta';

  return (
    <div className={`min-h-screen flex flex-col bg-[#FAF6F0] ${showBottomNav ? 'pb-16' : ''}`}>
      {/* Sticky Top Header — Dark Espresso with animated emblem & centered branch centerpiece */}
      <header className="sticky top-0 z-30 bg-[#2F1912]/96 backdrop-blur-md border-b-2 border-[#C81E1A] shadow-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-[74px] sm:h-20 grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-4">
          {/* Left: Brand with prominent animated emblem — click returns to sections hub */}
          <button
            type="button"
            onClick={() => navigateTo({ type: 'hub' })}
            aria-label="Volver al inicio del menú"
            className="group flex items-center gap-3 min-w-0 text-left cursor-pointer focus:outline-none"
          >
            {catalog.brand.logoImage ? (
              <div className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 flex items-center justify-center transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
                <span
                  aria-hidden="true"
                  className="logo-sun-halo absolute -inset-2 rounded-full pointer-events-none blur-[5px]"
                />
                <div className="logo-sun-float relative w-full h-full flex items-center justify-center">
                  <img
                    src={catalog.brand.logoImage}
                    alt={catalog.brand.name}
                    className="w-full h-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.48)]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    style={{
                      WebkitMaskImage: `url("${catalog.brand.logoImage}")`,
                      maskImage: `url("${catalog.brand.logoImage}")`,
                      WebkitMaskSize: 'contain',
                      maskSize: 'contain',
                      WebkitMaskRepeat: 'no-repeat',
                      maskRepeat: 'no-repeat',
                      WebkitMaskPosition: 'center',
                      maskPosition: 'center',
                    }}
                  >
                    <span className="logo-sun-glint absolute inset-y-0 -left-1/2 w-1/2" />
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#C81E1A] text-[#FDFBF7] flex items-center justify-center font-serif text-xl font-bold shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
                M
              </div>
            )}
            <div className="min-w-0 hidden md:block">
              <p className="font-serif text-xl font-bold tracking-wide text-[#FDFBF7] group-hover:text-[#FEF1E4] transition-colors leading-[1.08]">
                {catalog.brand.name}
              </p>
              {catalog.brand.subtitle && (
                <p className="text-[11px] text-[#F5C59B]/85 truncate mt-0.5">
                  {catalog.brand.subtitle}
                </p>
              )}
            </div>
          </button>

          {/* Center: Prominent Centered Branch Selector */}
          <div className="flex justify-center min-w-0 px-1">
            <button
              type="button"
              onClick={() => navigateTo({ type: 'branches' })}
              className="group inline-flex flex-col items-center justify-center max-w-full px-3.5 sm:px-6 py-1.5 rounded-2xl bg-gradient-to-b from-white/15 to-white/8 hover:from-white/22 hover:to-white/12 border border-[#F59A4E]/55 shadow-[0_4px_14px_rgba(0,0,0,0.22)] transition cursor-pointer backdrop-blur-xs"
            >
              <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] uppercase tracking-[0.2em] font-bold text-[#F59A4E] leading-none">
                <MapPin className="w-2.5 h-2.5 shrink-0" />
                <span>Estás en</span>
              </span>
              <span className="mt-1 inline-flex items-center gap-1.5 max-w-full">
                <span className="font-serif text-[17px] sm:text-xl font-bold tracking-wide text-[#FDFBF7] group-hover:text-white leading-none truncate">
                  {branch.shortName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F59A4E] shrink-0 transition-transform group-hover:translate-y-0.5" />
              </span>
            </button>
          </div>

          {/* Right: Dropdown Options Menu */}
          <div className="flex items-center justify-end shrink-0">
            <HeaderDropdownMenu
              branch={branch}
              menuButtonLabel={menuButtonLabel}
              hasDelivery={hasDelivery}
              deliveryButtonLabel={deliveryButtonLabel}
              deliveryPlatformNames={deliveryPlatforms.map((p) => p.name)}
              showContacts={showContactsInMenu}
              contactsButtonLabel={contactsButtonLabel}
              customButtons={customMenuButtons}
              onOpenDelivery={() => navigateTo({ type: 'delivery' })}
              onOpenContacts={() => navigateTo({ type: 'contacts' })}
              onOpenCustomInfo={(btn) => navigateTo({ type: 'custom-info', buttonId: btn.id })}
            />
          </div>
        </div>
      </header>

      {/* INLINE PAGE VIEWS */}
      {activeView.type === 'delivery' ? (
        <DeliveryPageView
          branch={branch}
          platforms={deliveryPlatforms}
          title={deliveryModalTitle}
          subtitle={deliveryModalSubtitle}
          onBackToCarta={() => navigateTo({ type: 'hub' })}
          onSwitchBranch={() => navigateTo({ type: 'branches' })}
        />
      ) : activeView.type === 'contacts' ? (
        <ContactsPageView
          catalog={catalog}
          currentBranchId={branch.id}
          title={contactsModalTitle}
          subtitle={contactsModalSubtitle}
          onSelectBranch={handleSelectBranchInline}
          onBackToCarta={() => navigateTo({ type: 'hub' })}
        />
      ) : activeView.type === 'branches' ? (
        <BranchesPageView
          catalog={catalog}
          currentBranchId={branch.id}
          welcomeBadge={welcomeBadge}
          welcomeMessage={welcomeMessage}
          onSelectBranch={handleSelectBranchInline}
          onBackToCarta={() => navigateTo({ type: 'hub' })}
        />
      ) : activeView.type === 'custom-info' && activeCustomInfoButton ? (
        <CustomInfoPageView
          button={activeCustomInfoButton}
          brandName={catalog.brand.name}
          onBackToCarta={() => navigateTo({ type: 'hub' })}
        />
      ) : activeSection ? (
        /* INSIDE A SELECTED PRODUCT SECTION */
        <>
          <div className="sticky top-[74px] sm:top-20 z-20 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#E5D8C8] shadow-xs">
            <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => navigateTo({ type: 'hub' })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2F1912] hover:bg-[#C81E1A] text-[#FDFBF7] text-xs sm:text-sm font-semibold shadow-xs transition cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4 text-[#F5C59B]" />
                <span>Todas las secciones</span>
              </button>

              <div className="flex items-center gap-2 min-w-0 text-right">
                <span className="w-7 h-7 rounded-lg bg-[#FCE9E7] text-[#C81E1A] flex items-center justify-center shrink-0">
                  <LineIcon icon={activeSection.line.icon} className="w-3.5 h-3.5" />
                </span>
                <span className="font-serif text-base sm:text-lg font-bold text-[#2F1912] truncate">
                  {activeSection.line.name}
                </span>
              </div>
            </div>
          </div>

          <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-10">
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#E5D8C8]">
                <div>
                  <div className="flex items-center gap-2 text-[#C81E1A] mb-1">
                    <LineIcon icon={activeSection.line.icon} className="w-4 h-4" />
                    <span className="text-xs uppercase tracking-[0.2em] font-semibold">
                      Sección · {branch.shortName}
                    </span>
                    {activeSection.line.accentNote && (
                      <>
                        <span className="text-[#E46F18]">•</span>
                        <span className="text-xs font-medium text-[#C95B10]">
                          {activeSection.line.accentNote}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#2F1912]">
                      {activeSection.line.name}
                    </h1>
                    {activeSection.allSoldOut && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-900/85 text-white/95 border border-white/15 text-[11px] font-semibold tracking-[0.14em] uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-white/75" />
                        Agotado por hoy
                      </span>
                    )}
                  </div>
                  {activeSection.line.description && (
                    <p className="text-sm text-[#7E5F53] mt-1.5 max-w-2xl">
                      {activeSection.line.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {activeSection.products.map((resolved) => {
                  const { product, price, variants, soldOut, statusLabel } = resolved;
                  const hasVariants = Boolean(variants && variants.length > 0);
                  return (
                    <article
                      key={product.id}
                      onClick={() => openProductModal(resolved)}
                      className={`group bg-white rounded-2xl border shadow-xs hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col cursor-pointer ${
                        soldOut
                          ? 'border-[#E5D8C8] opacity-85'
                          : 'border-[#E5D8C8] hover:border-[#C81E1A]/45'
                      }`}
                    >
                      <div className="relative w-full aspect-[4/3] bg-[#F6F1EA] overflow-hidden flex items-center justify-center border-b border-[#F2EAE0]">
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className={`w-full h-full object-contain transition-transform duration-500 ${
                            soldOut
                              ? 'grayscale contrast-95 opacity-60'
                              : 'group-hover:scale-[1.03]'
                          }`}
                        />
                        {soldOut && (
                          <div className="absolute inset-0 bg-black/15 flex items-end justify-start p-3 pointer-events-none">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-950/78 backdrop-blur-md text-white/95 border border-white/25 text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] uppercase shadow-sm select-none">
                              <span className="w-1.5 h-1.5 rounded-full bg-white/75" />
                              Agotado por hoy
                            </span>
                          </div>
                        )}
                      </div>

                      <div
                        className={`flex-1 p-4 sm:p-5 flex flex-col justify-between min-w-0 ${
                          soldOut ? 'opacity-70' : ''
                        }`}
                      >
                        <div>
                          {(statusLabel || product.tags.length > 0) && (
                            <div className="mb-2 flex flex-wrap items-center gap-1.5">
                              {statusLabel && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#C81E1A] text-white shadow-2xs">
                                  {statusLabel}
                                </span>
                              )}
                              {product.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getProductTagStyle(tag)}`}
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <h2 className="font-serif text-2xl font-semibold text-[#2F1912] group-hover:text-[#C81E1A] transition-colors leading-snug">
                            {product.name}
                          </h2>
                          <p className="mt-1.5 text-xs sm:text-sm text-[#59392E] line-clamp-2 leading-relaxed">
                            {product.description}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#F2EAE0]">
                          {hasVariants && variants ? (
                            <div className="space-y-2">
                              <div className="space-y-1.5">
                                {variants.map((v) => (
                                  <div
                                    key={v.id}
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#FAF6F0] border border-[#E5D8C8]/80"
                                  >
                                    <span className="text-xs font-semibold text-[#2F1912] truncate">
                                      {v.label}
                                    </span>
                                    <span className="text-sm font-bold text-[#C81E1A] shrink-0">
                                      {formatPrice(v.price)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                              <div className="flex justify-end">
                                <span className="text-xs font-medium text-[#7E5F53] group-hover:text-[#C81E1A] transition-colors">
                                  Ver detalle
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-lg font-bold text-[#C81E1A]">
                                {formatPrice(price)}
                              </span>
                              <span className="text-xs font-medium text-[#7E5F53] group-hover:text-[#C81E1A] transition-colors">
                                Ver detalle
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {allSections.length > 1 && (
              <section className="pt-4 border-t border-[#E5D8C8] space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-serif text-2xl font-semibold text-[#2F1912]">
                    Otras secciones de {branch.shortName}
                  </h3>
                  <button
                    type="button"
                    onClick={() => navigateTo({ type: 'hub' })}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C81E1A] hover:underline cursor-pointer shrink-0"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Ver todas
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {allSections
                    .filter((s) => s.line.id !== activeSection.line.id)
                    .map(({ line, coverImage, allSoldOut }) => (
                      <button
                        key={line.id}
                        type="button"
                        onClick={() => navigateTo({ type: 'section', lineId: line.id })}
                        className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#2F1912] text-left shadow-sm hover:shadow-md transition cursor-pointer"
                      >
                        <img
                          src={coverImage}
                          alt={line.name}
                          loading="lazy"
                          className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${
                            allSoldOut
                              ? 'grayscale contrast-95 opacity-60'
                              : 'group-hover:scale-105'
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />
                        <div className="relative z-10 p-3 h-full flex flex-col justify-between">
                          {allSoldOut ? (
                            <span className="inline-flex items-center gap-1 self-start px-2.5 py-0.5 rounded-full bg-neutral-950/75 backdrop-blur-md text-white/90 border border-white/25 text-[9px] font-semibold tracking-[0.12em] uppercase">
                              <span className="w-1 h-1 rounded-full bg-white/75" />
                              Agotado hoy
                            </span>
                          ) : (
                            <span />
                          )}
                          <p className="font-serif text-lg sm:text-xl font-bold text-white leading-tight drop-shadow-xs">
                            {line.name}
                          </p>
                        </div>
                      </button>
                    ))}
                </div>
              </section>
            )}
          </main>
        </>
      ) : (
        /* VISUAL SECTIONS HUB (Takami-style large photo cards directly under header) */
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-10">
          <section className="space-y-5">
            <div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#2F1912] leading-tight">
                Explora nuestra carta
              </h2>
              <p className="text-xs sm:text-sm text-[#7E5F53] mt-1">
                Toca cualquier sección para ver sus productos y precios en{' '}
                <strong className="text-[#2F1912]">{branch.shortName}</strong>.
              </p>
            </div>

            {allSections.length === 0 ? (
              <div className="text-center py-14 bg-white rounded-3xl border border-[#E5D8C8] px-6">
                <p className="font-serif text-2xl text-[#2F1912]">
                  Aún no hay secciones con productos activos en esta sede
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                {allSections.map(({ line, coverImage, allSoldOut }) => (
                  <button
                    key={line.id}
                    type="button"
                    onClick={() => navigateTo({ type: 'section', lineId: line.id })}
                    className="group relative aspect-[3/4] sm:aspect-[4/5] rounded-2xl overflow-hidden bg-[#2F1912] text-left shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C81E1A]"
                  >
                    <img
                      src={coverImage}
                      alt={line.name}
                      loading="lazy"
                      className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${
                        allSoldOut
                          ? 'grayscale contrast-95 opacity-60'
                          : 'group-hover:scale-105'
                      }`}
                    />

                    <div
                      className={`absolute inset-0 pointer-events-none ${
                        allSoldOut
                          ? 'bg-gradient-to-b from-black/75 via-black/25 to-black/65'
                          : 'bg-gradient-to-b from-black/75 via-black/30 to-transparent h-1/2'
                      }`}
                    />

                    <div className="relative z-10 p-3.5 sm:p-5 h-full flex flex-col justify-between">
                      <div>
                        <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white leading-[1.06] drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                          {line.name}
                        </h3>
                        {line.accentNote && !allSoldOut && (
                          <p className="mt-1.5 text-[11px] sm:text-xs font-medium text-[#F5C59B] drop-shadow-xs line-clamp-1">
                            {line.accentNote}
                          </p>
                        )}
                      </div>

                      {allSoldOut && (
                        <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-neutral-950/78 backdrop-blur-md text-white/95 border border-white/25 text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] uppercase shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-white/75" />
                          Agotado por hoy
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {otherBranches.length > 0 && (
            <section className="pt-2">
              <div className="bg-[#FDFBF7] rounded-3xl border border-[#E5D8C8] p-6 sm:p-8 colonial-pattern">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                  <div>
                    {otherBranchesEyebrow && (
                      <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C81E1A]">
                        {otherBranchesEyebrow}
                      </p>
                    )}
                    {otherBranchesTitle && (
                      <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2F1912] mt-1">
                        {otherBranchesTitle}
                      </h3>
                    )}
                    {otherBranchesSubtitle && (
                      <p className="text-sm text-[#59392E] mt-1">{otherBranchesSubtitle}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                  {otherBranches.map((other) => {
                    const coverImage = getBranchCoverImage(catalog, other);
                    const isGeneric = isGenericBranchCover(coverImage);
                    return (
                      <button
                        key={other.id}
                        type="button"
                        onClick={() => handleSelectBranchInline(other)}
                        className="group relative aspect-[3/4] sm:aspect-[4/5] rounded-2xl overflow-hidden bg-[#24130D] text-left shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C81E1A]"
                      >
                        <img
                          src={coverImage}
                          alt={other.name}
                          loading="lazy"
                          className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${isGeneric
                              ? 'grayscale brightness-105 contrast-95 blur-[1.5px] scale-105 opacity-80 group-hover:opacity-90 group-hover:scale-110'
                              : 'group-hover:scale-105'
                            }`}
                        />
                        <div
                          className={`absolute inset-0 pointer-events-none ${isGeneric
                              ? 'bg-gradient-to-b from-black/55 via-black/15 to-black/60'
                              : 'bg-gradient-to-b from-black/60 via-black/20 to-black/70'
                            }`}
                        />

                        <div className="relative z-10 p-4 sm:p-5 h-full flex flex-col justify-between">
                          <h4 className="font-serif text-2xl sm:text-3xl font-bold text-[#FDFBF7] leading-[1.08] drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
                            {other.name}
                          </h4>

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
              </div>
            </section>
          )}
        </main>
      )}

      {/* Footer */}
      <footer className="bg-[#2F1912] text-[#E5D8C8] mt-12 border-t-4 border-[#C81E1A]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-white/10">
            <div className="flex items-center gap-4">
              {catalog.brand.logoImage && (
                <img
                  src={catalog.brand.logoImage}
                  alt={catalog.brand.name}
                  className="w-16 h-16 object-contain shrink-0 drop-shadow-md"
                />
              )}
              <div>
                <p className="font-serif text-2xl font-semibold text-[#FDFBF7]">
                  {catalog.brand.name}
                </p>
                {catalog.brand.tagline.trim() && (
                  <p className="text-sm text-[#E5D8C8]/80 mt-1">{catalog.brand.tagline}</p>
                )}
              </div>
            </div>
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-semibold text-[#F59A4E]">{branch.name}</p>
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#E46F18]" /> {branch.address}
              </p>
              <p className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#E46F18]" /> {branch.phone}
              </p>
            </div>
          </div>

          {(footerNote || catalog.brand.instagram) && (
            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E5D8C8]/70">
              {footerNote ? <p>{footerNote}</p> : <span />}
              {catalog.brand.instagram && (
                <a
                  href={buildTikTokHref(catalog.brand.instagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#F59A4E] hover:text-white font-medium transition"
                >
                  <TikTokIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{catalog.brand.instagram}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </footer>

      {/* Product Detail Modal */}
      {activeProduct && (
        <ProductDetailModal
          catalog={catalog}
          branch={branch}
          resolved={activeProduct}
          onClose={closeProductModal}
        />
      )}

      {/* Promotional Entry Banner Modal */}
      {isPromoModalOpen && activeBanners.length > 0 && (
        <PromoBannerModal
          banners={activeBanners}
          brandName={catalog.brand.name}
          branchWhatsapp={branch.whatsapp}
          onClose={handleClosePromoModal}
        />
      )}

      {/* Fixed App-Style Bottom Navigation Bar */}
      {showBottomNav && (
        <BottomNavBar
          branch={branch}
          activeKey={bottomNavActiveKey}
          showCarta={bottomNavShowCarta}
          showDelivery={bottomNavShowDelivery}
          deliveryLabel={deliveryButtonLabel}
          showContacts={bottomNavShowContacts}
          contactsLabel={contactsButtonLabel}
          showBranches={bottomNavShowBranches}
          customButtons={customMenuButtons}
          onGoHome={() => navigateTo({ type: 'hub' })}
          onOpenDelivery={() => navigateTo({ type: 'delivery' })}
          onOpenContacts={() => navigateTo({ type: 'contacts' })}
          onOpenBranches={() => navigateTo({ type: 'branches' })}
          onOpenCustomInfo={(btn) => navigateTo({ type: 'custom-info', buttonId: btn.id })}
        />
      )}
    </div>
  );
}
