export type ProductTag = string;

export type LineIconKey =
  | 'layers'
  | 'croissant'
  | 'cake-slice'
  | 'cake'
  | 'cookie'
  | 'donut'
  | 'ice-cream'
  | 'popsicle'
  | 'candy'
  | 'cherry'
  | 'pizza'
  | 'sandwich'
  | 'beef'
  | 'drumstick'
  | 'fish'
  | 'soup'
  | 'salad'
  | 'egg-fried'
  | 'wheat'
  | 'utensils'
  | 'chef-hat'
  | 'flame'
  | 'coffee'
  | 'glass'
  | 'wine'
  | 'martini'
  | 'beer'
  | 'milk'
  | 'citrus'
  | 'sun'
  | 'leaf'
  | 'gift'
  | 'sparkles';

export type CustomMenuIconKey =
  | 'link'
  | 'credit-card'
  | 'instagram'
  | 'calendar'
  | 'bag'
  | 'message'
  | 'map'
  | 'star'
  | 'gift'
  | 'info';

export interface CustomMenuButton {
  id: string;
  label: string;
  subtitle?: string;
  actionType: 'url' | 'info' | 'whatsapp';
  url?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
  infoContent?: string;
  icon?: CustomMenuIconKey;
  showInBottomBar?: boolean;
  active: boolean;
}

export interface PromoBannerSchedule {
  /** Days of week: 0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb. Empty = todos los días */
  daysOfWeek?: number[];
  /** Daily start time in 24h "HH:MM" (Colombia time) */
  startTime?: string;
  /** Daily end time in 24h "HH:MM" (Colombia time) */
  endTime?: string;
  /** Optional start date "YYYY-MM-DD" (inclusive) */
  startDate?: string;
  /** Optional end date "YYYY-MM-DD" (inclusive) */
  endDate?: string;
}

export interface PromoBanner {
  id: string;
  active: boolean;
  title?: string;
  description?: string;
  image?: string;
  ctaType?: 'url' | 'whatsapp';
  ctaLabel?: string;
  ctaUrl?: string;
  /** Optional WhatsApp number with country code (empty = uses active branch WhatsApp) */
  whatsappNumber?: string;
  /** Custom pre-filled greeting message for WhatsApp */
  whatsappMessage?: string;
  /** Empty or undefined means all branches */
  branchIds?: string[];
  showOncePerSession?: boolean;
  schedule?: PromoBannerSchedule;
}

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
  folder?: string;
}

export interface BrandConfig {
  name: string;
  subtitle: string;
  tagline: string;
  footerNote?: string;
  welcomeBadge?: string;
  welcomeMessage?: string;
  welcomeFooterNote?: string;
  otherBranchesEyebrow?: string;
  otherBranchesTitle?: string;
  otherBranchesSubtitle?: string;
  heroChangeBranchLabel?: string;
  allMenuTabLabel?: string;
  deliveryButtonLabel?: string;
  deliveryModalTitle?: string;
  deliveryModalSubtitle?: string;
  contactsButtonLabel?: string;
  contactsModalTitle?: string;
  contactsModalSubtitle?: string;
  menuButtonLabel?: string;
  showContactsInMenu?: boolean;
  showBottomNav?: boolean;
  bottomNavShowCarta?: boolean;
  bottomNavShowDelivery?: boolean;
  bottomNavShowContacts?: boolean;
  bottomNavShowBranches?: boolean;
  customMenuButtons?: CustomMenuButton[];
  promoBanners?: PromoBanner[];
  currency: string;
  locale: string;
  logoImage?: string;
  heroImage: string;
  adminPin: string;
  instagram?: string;
  cloudinary?: CloudinaryConfig;
}

export interface ProductLine {
  id: string;
  name: string;
  description: string;
  icon: LineIconKey;
  order: number;
  accentNote?: string;
  /** Optional custom cover photo for the section card (falls back to first product image) */
  coverImage?: string;
}

export interface DeliveryPlatform {
  id: string;
  name: string;
  url: string;
  active?: boolean;
}

export interface BranchStaffAccess {
  /** Login username for this branch's staff (case-insensitive) */
  username: string;
  /** Login password for this branch's staff (stripped from public/staff GET responses) */
  password: string;
  /** Whether this branch user can log in (defaults to true when username & password are set) */
  active?: boolean;
}

export interface Branch {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  concept: string;
  description: string;
  address: string;
  neighborhood: string;
  hours: string;
  phone: string;
  whatsapp: string;
  email?: string;
  mapsUrl?: string;
  instagram?: string;
  contactNotes?: string;
  deliveryPlatforms?: DeliveryPlatform[];
  /** @deprecated Legacy single-link fallback, migrated to deliveryPlatforms */
  rappiUrl?: string;
  /** @deprecated Legacy single-link fallback */
  rappiButtonText?: string;
  badge?: string;
  /** Optional custom cover photo for the branch card (falls back to first available product or brand hero) */
  coverImage?: string;
  /** Optional restricted staff account for this branch (can ONLY toggle AGOTADO POR HOY on this branch) */
  staffAccess?: BranchStaffAccess;
  active: boolean;
  enabledLineIds: string[];
  customLineOrder?: boolean;
}

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
}

export interface BranchProductOverride {
  available: boolean;
  soldOut?: boolean;
  priceOverride?: number;
  variantPriceOverrides?: Record<string, number>;
  statusLabel?: string;
}

export interface Product {
  id: string;
  lineId: string;
  order?: number;
  name: string;
  description: string;
  basePrice: number;
  variants?: ProductVariant[];
  image: string;
  tags: ProductTag[];
  allergens?: string[];
  featured?: boolean;
  active: boolean;
  branchOverrides: Record<string, BranchProductOverride>;
}

export interface MenuCatalog {
  version: string;
  updatedAt: string;
  brand: BrandConfig;
  branches: Branch[];
  productLines: ProductLine[];
  products: Product[];
}

export interface ResolvedProduct {
  product: Product;
  price: number;
  variants?: ProductVariant[];
  isPriceOverridden: boolean;
  soldOut: boolean;
  statusLabel?: string;
}

