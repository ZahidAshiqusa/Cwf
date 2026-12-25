export type ProductCategory =
  | 'Puffer Jackets'
  | 'Hoodies'
  | 'Denim'
  | 'Knitwear'
  | 'Accessories';

export type ProductSize = 'S' | 'M' | 'L' | 'XL' | 'One Size';

export type ProductBadge = 'Bestseller' | 'New' | 'Sale' | 'Limited' | '';

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  price: number;
  compareAtPrice?: number;
  rating: number;
  reviewsCount: number;
  badge: ProductBadge;
  colorName: string;
  colorHex: string;
  sizes: ProductSize[];
  stock: number;
  fabric: string;
  warmthRating: string;
  description: string;
  image: string;
  imageFilter?: string;
  visualType: 'photo' | 'editorial-knit' | 'editorial-beanie';
  featured: boolean;
  trending: boolean;
  active: boolean;
  createdAt: string;
}

export interface Banner {
  id: string;
  eyebrow: string;
  title: string;
  highlight: string;
  subtitle: string;
  offerText: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  featuredProductId?: string;
  active: boolean;
  order: number;
}

export type CouponScope = 'all' | 'categories' | 'products';

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderPKR: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  scope?: CouponScope;
  applicableCategories?: ProductCategory[];
  applicableProductIds?: string[];
}

export interface PublicCoupon {
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderPKR: number;
  expiresAt: string;
  scope: CouponScope;
  applicableCategories?: ProductCategory[];
  applicableProductIds?: string[];
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  image: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  normalizedPhone: string;
  city: string;
  address: string;
  notes?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
  paymentMethod: 'COD' | 'WhatsApp';
  status: OrderStatus;
  whatsappNotified?: boolean;
  otpVerified?: boolean;
  createdAt: string;
}

export interface Subscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface SiteSettings {
  brandName: string;
  brandSubtitle: string;
  tagline: string;
  announcementText: string;
  heroTitleItalic: string;
  heroTitleMain: string;
  heroYear: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroSaleBadge: string;
  heroSaleLabel: string;
  heroImage: string;
  heroWarmthLabel: string;
  heroWarmthTitle: string;
  heroTrendingLabel: string;
  heroTrendingTitle: string;
  whatsappNumber: string;
  instagramHandle: string;
  storeCity: string;
  storeAddress: string;
  freeDeliveryThresholdPKR: number;
  standardDeliveryFeePKR: number;
  ratingScore: string;
  customerCountLabel: string;
  enablePreloader: boolean;
}

export interface AdminCredentialRecord {
  username: string;
  salt: string;
  hash: string;
  createdAt: string;
}

export interface OtpRecord {
  id: string;
  normalizedPhone: string;
  salt: string;
  codeHash: string;
  expiresAt: string;
  attempts: number;
  verified: boolean;
  createdAt: string;
}

export interface StoreData {
  products: Product[];
  banners: Banner[];
  coupons: Coupon[];
  orders: Order[];
  subscribers: Subscriber[];
  settings: SiteSettings;
  adminCredential?: AdminCredentialRecord;
  otpRecords?: OtpRecord[];
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  category?: ProductCategory;
  price: number;
  image: string;
  visualType: Product['visualType'];
  colorHex: string;
  colorName: string;
  size: ProductSize;
  quantity: number;
}

export interface PublicStoreResponse {
  products: Product[];
  banners: Banner[];
  settings: SiteSettings;
  coupons?: PublicCoupon[];
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';
