import type {
  Branch,
  DeliveryPlatform,
  MenuCatalog,
  Product,
  ProductLine,
  PromoBanner,
  PromoBannerSchedule,
  ResolvedProduct,
} from '../types/menu';

export const DEFAULT_BRAND_TEXTS = {
  footerNote:
    'Precios expresados en pesos colombianos (COP). La disponibilidad puede variar según sede y horario.',
  welcomeBadge: 'Carta Digital por Sede',
  welcomeMessage:
    'Selecciona la sede que estás visitando. Cada espacio en Villa de Leyva ofrece una curaduría distinta de líneas de productos y preparaciones del día.',
  welcomeFooterNote:
    '¿Escaneas desde mesa? Cada sede cuenta con su propio código QR de acceso directo.',
  otherBranchesEyebrow: '',
  otherBranchesTitle: '¿Buscas una sede diferente?',
  otherBranchesSubtitle:
    'Cada sede tiene su propia personalidad y líneas habilitadas. Explora la carta de nuestros otros espacios:',
  heroChangeBranchLabel: '¿Estás en otra sede? Cambiar aquí',
  allMenuTabLabel: 'Toda la carta',
  deliveryButtonLabel: 'DOMICILIOS',
  deliveryModalTitle: 'Domicilios',
  deliveryModalSubtitle:
    'Elige la plataforma disponible para hacer tu pedido en esta sede:',
  contactsButtonLabel: 'CONTACTOS',
  contactsModalTitle: 'Sedes y Contactos',
  contactsModalSubtitle:
    'Consulta direcciones, horarios, teléfonos y canales de atención de todas nuestras sedes.',
  menuButtonLabel: 'Menú',
} as const;

export function resolveBrandText(value: string | undefined, fallback: string): string {
  return value !== undefined ? value : fallback;
}

export function normalizeWhatsappNumber(raw?: string): string {
  const digits = (raw ?? '').replace(/[^\d]/g, '');
  if (!digits) return '';
  // Auto-prepend Colombia country code (+57) for standard 10-digit Colombian mobile numbers (3XX...)
  if (digits.length === 10 && digits.startsWith('3')) {
    return `57${digits}`;
  }
  return digits;
}

export function normalizeExternalUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Invalid URL
  }
  return undefined;
}

export function buildTikTokHref(handle?: string): string | undefined {
  const trimmed = handle?.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return normalizeExternalUrl(trimmed);
  const username = trimmed.replace(/^@+/, '').replace(/\/+$/, '');
  return username ? `https://www.tiktok.com/@${username}` : undefined;
}

export function getBranchDeliveryPlatforms(branch: Branch): DeliveryPlatform[] {
  if (Array.isArray(branch.deliveryPlatforms)) {
    const result: DeliveryPlatform[] = [];
    for (const p of branch.deliveryPlatforms) {
      if (p.active === false || !p.name.trim()) continue;
      const url = normalizeExternalUrl(p.url);
      if (url) {
        result.push({ ...p, name: p.name.trim(), url, active: true });
      }
    }
    return result;
  }

  const legacyRappi = normalizeExternalUrl(branch.rappiUrl);
  if (legacyRappi) {
    return [
      {
        id: 'legacy-rappi',
        name: 'Rappi',
        url: legacyRappi,
        active: true,
      },
    ];
  }

  return [];
}

export const ALL_PRODUCT_TAGS = [
  'Insignia',
  'Recomendado',
  'Más vendido',
  'Nuevo',
  'Artesanal',
  'Para compartir',
  'Vegetariano',
  'Sin azúcar añadida',
  'Sin gluten',
  'Picante',
  'Temporada',
] as const;

export function getProductTagStyle(tag: string): string {
  const t = tag.toLowerCase();
  if (
    t.includes('nuevo') ||
    t.includes('insignia') ||
    t.includes('vendido') ||
    t.includes('promo') ||
    t.includes('oferta') ||
    t.includes('especial')
  ) {
    return 'bg-[#FCE9E7] text-[#A11612] border-[#C81E1A]/20';
  }
  if (
    t.includes('recomendado') ||
    t.includes('favorito') ||
    t.includes('temporada') ||
    t.includes('compartir') ||
    t.includes('picante')
  ) {
    return 'bg-[#FEF1E4] text-[#B34E09] border-[#E46F18]/25';
  }
  if (
    t.includes('vegetariano') ||
    t.includes('vegano') ||
    t.includes('sin azúcar') ||
    t.includes('sin azucar') ||
    t.includes('sin gluten') ||
    t.includes('saludable') ||
    t.includes('natural') ||
    t.includes('light')
  ) {
    return 'bg-[#E7EFE4] text-[#354B31] border-[#4C6447]/25';
  }
  return 'bg-[#FAF6F0] text-[#59392E] border-[#E5D8C8]';
}

export function formatPrice(amount: number, locale = 'es-CO'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Checks whether a product is available in a given branch.
 * Requires:
 *  1) product.active === true
 *  2) branch.active === true
 *  3) branch.enabledLineIds includes product.lineId
 *  4) branchOverrides[branch.id]?.available !== false
 */
export function isProductAvailableInBranch(product: Product, branch: Branch): boolean {
  if (!product.active || !branch.active) return false;
  if (!branch.enabledLineIds.includes(product.lineId)) return false;
  const override = product.branchOverrides[branch.id];
  if (override && override.available === false) return false;
  return true;
}

export function resolveProductForBranch(product: Product, branch: Branch): ResolvedProduct {
  const override = product.branchOverrides[branch.id];
  const validVariants = (product.variants ?? []).filter((v) => v.label.trim().length > 0);

  if (validVariants.length > 0) {
    let anyOverridden = false;
    const resolvedVariants = validVariants.map((v) => {
      const ovPrice = override?.variantPriceOverrides?.[v.id];
      const hasOv = typeof ovPrice === 'number' && ovPrice > 0;
      if (hasOv && ovPrice !== v.price) anyOverridden = true;
      return {
        ...v,
        label: v.label.trim(),
        price: hasOv ? ovPrice : v.price,
      };
    });
    const minPrice = Math.min(...resolvedVariants.map((v) => v.price));
    return {
      product,
      price: minPrice,
      variants: resolvedVariants,
      isPriceOverridden: anyOverridden,
      soldOut: Boolean(override?.soldOut),
      statusLabel: override?.statusLabel?.trim() || undefined,
    };
  }

  const hasOverridePrice =
    override !== undefined &&
    typeof override.priceOverride === 'number' &&
    override.priceOverride > 0;

  return {
    product,
    price: hasOverridePrice ? override.priceOverride! : product.basePrice,
    isPriceOverridden: hasOverridePrice && override.priceOverride !== product.basePrice,
    soldOut: Boolean(override?.soldOut),
    statusLabel: override?.statusLabel?.trim() || undefined,
  };
}

export function getEnabledLinesForBranch(catalog: MenuCatalog, branch: Branch): ProductLine[] {
  if (branch.customLineOrder) {
    const byId = new Map(catalog.productLines.map((l) => [l.id, l]));
    const ordered: ProductLine[] = [];
    for (const id of branch.enabledLineIds) {
      const line = byId.get(id);
      if (line) ordered.push(line);
    }
    return ordered;
  }

  return [...catalog.productLines]
    .filter((line) => branch.enabledLineIds.includes(line.id))
    .sort((a, b) => a.order - b.order);
}

export function sortProductsInLine(products: Product[]): Product[] {
  return products
    .map((p, index) => ({ p, index }))
    .sort((a, b) => {
      const orderA = typeof a.p.order === 'number' ? a.p.order : Number.MAX_SAFE_INTEGER;
      const orderB = typeof b.p.order === 'number' ? b.p.order : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.index - b.index;
    })
    .map(({ p }) => p);
}

export function getProductsForBranchAndLine(
  catalog: MenuCatalog,
  branch: Branch,
  lineId: string
): ResolvedProduct[] {
  const lineProducts = sortProductsInLine(
    catalog.products.filter((p) => p.lineId === lineId && isProductAvailableInBranch(p, branch))
  );
  return lineProducts.map((p) => resolveProductForBranch(p, branch));
}

export function getAvailableBranchesForProduct(catalog: MenuCatalog, product: Product): Branch[] {
  return catalog.branches.filter((b) => isProductAvailableInBranch(product, b));
}

export function getBranchProductCount(catalog: MenuCatalog, branch: Branch): number {
  return catalog.products.filter((p) => isProductAvailableInBranch(p, branch)).length;
}

export const GENERIC_BRANCH_COVERS: { url: string; label: string }[] = [
  { url: '/images/sede-patio-colonial.jpg', label: 'Patio colonial & café' },
  { url: '/images/sede-barra-cafe.jpg', label: 'Barra de café & repostería' },
  { url: '/images/sede-horno-bistro.jpg', label: 'Salón bistró & horno' },
  { url: '/images/sede-terraza-brunch.jpg', label: 'Terraza & brunch' },
  { url: '/images/sede-cafe-latte.jpg', label: 'Barista & arte latte' },
  { url: '/images/sede-hojaldre-horno.jpg', label: 'Hojaldre & milhojas' },
  { url: '/images/sede-mesa-velas.jpg', label: 'Mesa cálida con velas' },
  { url: '/images/sede-arco-colonial.jpg', label: 'Arco colonial al atardecer' },
  { url: '/images/sede-horno-lena.jpg', label: 'Horno artesanal de leña' },
  { url: '/images/sede-jardin-nocturno.jpg', label: 'Patio nocturno con luces' },
  { url: '/images/sede-taza-espresso.jpg', label: 'Espresso & café de origen' },
  { url: '/images/sede-vitrina-postres.jpg', label: 'Vitrina de pastelería' },
  { url: '/images/sede-rincon-ventana.jpg', label: 'Rincón junto a la ventana' },
  { url: '/images/sede-cocina-artesanal.jpg', label: 'Cocina artesanal' },
  { url: '/images/hero-villa.jpg', label: 'Casa colonial clásica' },
];

const GENERIC_BRANCH_COVER_SET = new Set(GENERIC_BRANCH_COVERS.map((item) => item.url));

export function isGenericBranchCover(url?: string): boolean {
  if (!url?.trim()) return true;
  return GENERIC_BRANCH_COVER_SET.has(url.trim());
}

export function getBranchCoverImage(catalog: MenuCatalog, branch: Branch): string {
  if (branch.coverImage?.trim()) {
    return branch.coverImage.trim();
  }
  const branchIdx = catalog.branches.findIndex((b) => b.id === branch.id);
  if (branchIdx >= 0) {
    return GENERIC_BRANCH_COVERS[branchIdx % GENERIC_BRANCH_COVERS.length].url;
  }
  const seed = (branch.id || branch.name || 'sede')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return GENERIC_BRANCH_COVERS[seed % GENERIC_BRANCH_COVERS.length].url;
}

const WEEKDAY_SHORT_LABELS: Record<number, string> = {
  1: 'Lun',
  2: 'Mar',
  3: 'Mié',
  4: 'Jue',
  5: 'Vie',
  6: 'Sáb',
  0: 'Dom',
};

function parseTimeToMinutes(time?: string): number | null {
  if (!time) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function getColombiaNowParts(now: Date): {
  dateStr: string;
  dayOfWeek: number;
  minutesOfDay: number;
} {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const year = get('year');
    const month = get('month');
    const day = get('day');
    const hourRaw = Number(get('hour'));
    const hour = hourRaw === 24 ? 0 : hourRaw;
    const minute = Number(get('minute'));
    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const dayOfWeek = weekdayMap[get('weekday')] ?? now.getDay();
    return {
      dateStr: `${year}-${month}-${day}`,
      dayOfWeek,
      minutesOfDay: hour * 60 + minute,
    };
  } catch {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return {
      dateStr: `${y}-${m}-${d}`,
      dayOfWeek: now.getDay(),
      minutesOfDay: now.getHours() * 60 + now.getMinutes(),
    };
  }
}

export function isBannerScheduledNow(banner: PromoBanner, now = new Date()): boolean {
  const schedule = banner.schedule;
  if (!schedule) return true;

  const { dateStr, dayOfWeek, minutesOfDay } = getColombiaNowParts(now);

  if (schedule.startDate && dateStr < schedule.startDate) return false;
  if (schedule.endDate && dateStr > schedule.endDate) return false;

  if (schedule.daysOfWeek && schedule.daysOfWeek.length > 0) {
    if (!schedule.daysOfWeek.includes(dayOfWeek)) return false;
  }

  const startMin = parseTimeToMinutes(schedule.startTime);
  const endMin = parseTimeToMinutes(schedule.endTime);

  if (startMin !== null && endMin !== null) {
    if (startMin <= endMin) {
      if (minutesOfDay < startMin || minutesOfDay > endMin) return false;
    } else {
      // Overnight window (e.g. 20:00 - 02:00)
      if (minutesOfDay < startMin && minutesOfDay > endMin) return false;
    }
  } else if (startMin !== null) {
    if (minutesOfDay < startMin) return false;
  } else if (endMin !== null) {
    if (minutesOfDay > endMin) return false;
  }

  return true;
}

export function formatBannerScheduleSummary(schedule?: PromoBannerSchedule): string {
  if (!schedule) return 'Siempre visible (todos los días y horas)';

  const segments: string[] = [];

  if (schedule.daysOfWeek && schedule.daysOfWeek.length > 0 && schedule.daysOfWeek.length < 7) {
    const order = [1, 2, 3, 4, 5, 6, 0];
    const sorted = order.filter((d) => schedule.daysOfWeek?.includes(d));
    segments.push(sorted.map((d) => WEEKDAY_SHORT_LABELS[d]).join(', '));
  }

  if (schedule.startTime && schedule.endTime) {
    segments.push(`${schedule.startTime} – ${schedule.endTime}`);
  } else if (schedule.startTime) {
    segments.push(`Desde ${schedule.startTime}`);
  } else if (schedule.endTime) {
    segments.push(`Hasta ${schedule.endTime}`);
  }

  if (schedule.startDate && schedule.endDate) {
    segments.push(`${schedule.startDate} al ${schedule.endDate}`);
  } else if (schedule.startDate) {
    segments.push(`Desde ${schedule.startDate}`);
  } else if (schedule.endDate) {
    segments.push(`Hasta ${schedule.endDate}`);
  }

  return segments.length > 0
    ? segments.join(' · ')
    : 'Siempre visible (todos los días y horas)';
}

export function getActiveBannersForBranch(
  catalog: MenuCatalog,
  branchId: string,
  now = new Date()
): PromoBanner[] {
  const banners = catalog.brand.promoBanners ?? [];
  return banners.filter((banner) => {
    if (!banner.active) return false;
    const hasContent = Boolean(
      banner.image?.trim() || banner.title?.trim() || banner.description?.trim()
    );
    if (!hasContent) return false;
    if (banner.branchIds && banner.branchIds.length > 0 && !banner.branchIds.includes(branchId)) {
      return false;
    }
    return isBannerScheduledNow(banner, now);
  });
}

export function buildBranchUrl(slug: string): string {
  if (typeof window === 'undefined') return `?sede=${slug}`;
  const url = new URL(window.location.href);
  url.hash = '';
  url.searchParams.set('sede', slug);
  return url.toString();
}

