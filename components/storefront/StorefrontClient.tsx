'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'motion/react';
import {
  ArrowRight,
  Heart,
  Instagram,
  MapPin,
  Menu,
  MessageCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  buildWhatsAppOrderUrl,
  filterAndSortProducts,
  formatPKR,
} from '@/lib/commerce';
import type {
  Banner,
  CartItem,
  Product,
  ProductCategory,
  ProductSize,
  PublicCoupon,
  SiteSettings,
  SortOption,
} from '@/lib/types';
import { CartDrawer } from './CartDrawer';
import { HeroSection } from './HeroSection';
import { MagneticButton } from './MagneticButton';
import { Preloader } from './Preloader';
import { ProductCard } from './ProductCard';
import { ProductSpotlight } from './ProductSpotlight';
import { ProductVisual } from './ProductVisual';
import { PufferEditBanner } from './PufferEditBanner';

interface StorefrontClientProps {
  initialProducts: Product[];
  initialBanners: Banner[];
  initialSettings: SiteSettings;
  initialCoupons?: PublicCoupon[];
  autostart?: boolean;
}

interface FlyingDot {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

const CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
  'Puffer Jackets',
  'Hoodies',
  'Denim',
  'Knitwear',
  'Accessories',
];

const CART_STORAGE_KEY = 'sboutfit_hasilpur_cart_v1';
const WISHLIST_STORAGE_KEY = 'sboutfit_hasilpur_wishlist_v1';

export function StorefrontClient({
  initialProducts,
  initialBanners,
  initialSettings,
  initialCoupons = [],
  autostart = false,
}: StorefrontClientProps) {
  const [products] = useState<Product[]>(initialProducts);
  const [banners] = useState<Banner[]>(initialBanners);
  const [settings] = useState<SiteSettings>(initialSettings);
  const [availableCoupons] = useState<PublicCoupon[]>(initialCoupons);

  // Preloader state (honors ?autostart=1 to skip directly)
  const skipPreloader = autostart || !initialSettings.enablePreloader;
  const [preloaderDone, setPreloaderDone] = useState(skipPreloader);

  // Silky champagne-gold scroll progress thread
  const { scrollYProgress } = useScroll();
  const scrollScaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  // Collection filters & sort
  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [sort, setSort] = useState<SortOption>('featured');
  const [searchQuery, setSearchQuery] = useState('');
  const [sizeFilter, setSizeFilter] = useState<string>('All');
  const [saleOnly, setSaleOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Signature Pop-up to Top Spotlight
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Drawers & overlays
  const [cartOpen, setCartOpen] = useState(false);
  const [cartCheckoutMode, setCartCheckoutMode] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Persistent cart & wishlist
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedCart = localStorage.getItem(CART_STORAGE_KEY);
        if (savedCart) setCart(JSON.parse(savedCart) as CartItem[]);
        const savedWish = localStorage.getItem(WISHLIST_STORAGE_KEY);
        if (savedWish) setWishlist(JSON.parse(savedWish) as string[]);
      } catch {
        // ignore storage errors
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, hydrated]);

  // Bag bounce & flying particle animation
  const bagIconRef = useRef<HTMLButtonElement>(null);
  const [bagBump, setBagBump] = useState(0);
  const [flyingDots, setFlyingDots] = useState<FlyingDot[]>([]);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [newsletterMessage, setNewsletterMessage] = useState('');
  const [newsletterError, setNewsletterError] = useState('');

  const visibleProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        category,
        sort,
        searchQuery,
        sizeFilter,
        saleOnly,
        inStockOnly,
      }),
    [products, category, sort, searchQuery, sizeFilter, saleOnly, inStockOnly]
  );

  const wishlistedProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartWithCategories = useMemo(
    () =>
      cart.map((item) =>
        item.category
          ? item
          : { ...item, category: products.find((p) => p.id === item.productId)?.category }
      ),
    [cart, products]
  );

  const spawnFlyingParticle = useCallback((sourceEl: HTMLElement | null) => {
    if (!sourceEl || !bagIconRef.current) return;
    const src = sourceEl.getBoundingClientRect();
    const dst = bagIconRef.current.getBoundingClientRect();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setFlyingDots((prev) => [
      ...prev,
      {
        id,
        startX: src.left + src.width / 2,
        startY: src.top + src.height / 2,
        endX: dst.left + dst.width / 2,
        endY: dst.top + dst.height / 2,
      },
    ]);
    setTimeout(() => {
      setFlyingDots((prev) => prev.filter((dot) => dot.id !== id));
      setBagBump((n) => n + 1);
    }, 620);
  }, []);

  const addToBag = useCallback(
    (product: Product, size: ProductSize, sourceEl?: HTMLElement | null) => {
      const key = `${product.id}__${size}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(20, i.quantity + 1) } : i
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            image: product.image,
            visualType: product.visualType,
            colorHex: product.colorHex,
            colorName: product.colorName,
            size,
            quantity: 1,
          },
        ];
      });
      if (sourceEl) {
        spawnFlyingParticle(sourceEl);
      } else {
        setBagBump((n) => n + 1);
      }
    },
    [spawnFlyingParticle]
  );

  const handleQuickAdd = useCallback(
    (product: Product, el: HTMLButtonElement) => {
      const defaultSize: ProductSize = product.sizes.includes('L')
        ? 'L'
        : product.sizes[0] ?? 'M';
      addToBag(product, defaultSize, el);
    },
    [addToBag]
  );

  const handleOrderNow = useCallback(
    (product: Product, size?: ProductSize) => {
      const chosenSize: ProductSize =
        size ?? (product.sizes.includes('L') ? 'L' : product.sizes[0] ?? 'M');
      addToBag(product, chosenSize);
      setSelectedProduct(null);
      setCartCheckoutMode(true);
      setCartOpen(true);
    },
    [addToBag]
  );

  const handleHeroOrderNow = useCallback(() => {
    const featured = products.find((p) => p.trending && p.stock > 0) ?? products[0];
    if (featured) {
      handleOrderNow(featured);
    } else {
      setCartCheckoutMode(true);
      setCartOpen(true);
    }
  }, [products, handleOrderNow]);

  const handleUpdateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const scrollToCollection = (targetCategory?: 'All' | ProductCategory) => {
    if (targetCategory) setCategory(targetCategory);
    setMobileMenuOpen(false);
    const el = document.getElementById('collection');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterError('');
    setNewsletterMessage('');
    if (!newsletterEmail.trim()) {
      setNewsletterError('Please enter your email address.');
      return;
    }
    setNewsletterLoading(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setNewsletterError(data.error || 'Could not subscribe.');
        return;
      }
      setNewsletterMessage(data.message || 'Subscribed! Use code WINTER10 for 10% off.');
      setNewsletterEmail('');
    } catch {
      setNewsletterError('Network error while subscribing.');
    } finally {
      setNewsletterLoading(false);
    }
  };

  const activeFiltersCount =
    (sizeFilter !== 'All' ? 1 : 0) + (saleOnly ? 1 : 0) + (inStockOnly ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#FAFBF9] text-[#0D1F18]">
      {/* Emerald, Crimson & White Couture Preloader */}
      {!skipPreloader && settings.enablePreloader && (
        <Preloader
          skip={skipPreloader}
          onComplete={() => setPreloaderDone(true)}
        />
      )}

      {/* Flying Add-to-Bag particles */}
      <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-hidden="true">
        <AnimatePresence>
          {flyingDots.map((dot) => (
            <motion.span
              key={dot.id}
              initial={{ x: dot.startX, y: dot.startY, scale: 1, opacity: 1 }}
              animate={{
                x: [dot.startX, (dot.startX + dot.endX) / 2, dot.endX],
                y: [dot.startY, Math.min(dot.startY, dot.endY) - 90, dot.endY],
                scale: [1, 1.35, 0.45],
                opacity: [1, 1, 0],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-0 left-0 -ml-2 -mt-2 h-3.5 w-3.5 rounded-full bg-[#9E1B28] shadow-[0_0_16px_rgba(158,27,40,0.85)]"
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Slim Deep Emerald Announcement Bar */}
      <div className="w-full overflow-hidden border-b border-[#082B20] bg-[#0B3D2E] text-white">
        <div className="hidden h-8 items-center justify-center px-4 text-[10px] font-semibold tracking-[0.22em] uppercase sm:flex">
          <span className="truncate">{settings.announcementText}</span>
        </div>
        <div className="flex h-8 items-center overflow-hidden sm:hidden">
          <div className="animate-marquee text-[10px] font-semibold tracking-[0.2em] uppercase whitespace-nowrap">
            <span className="pr-12">{settings.announcementText}</span>
            <span className="pr-12" aria-hidden="true">
              {settings.announcementText}
            </span>
          </div>
        </div>
      </div>

      {/* 3-Zone Frosted White Sticky Header + Emerald/Crimson Scroll Thread */}
      <header className="sticky top-0 z-40 border-b border-[#D6E1DB] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-15 max-w-[1440px] items-center justify-between gap-6 px-4 sm:h-16 sm:px-8 lg:px-12">
          {/* Zone 1: Single-line Couture Serif Wordmark */}
          <a
            href="#"
            className="font-display text-2xl font-semibold tracking-[0.03em] text-[#0B3D2E] whitespace-nowrap shrink-0 sm:text-[1.65rem]"
          >
            {settings.brandName}
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-[11px] font-semibold tracking-[0.18em] text-[#4B5D55] uppercase lg:flex"
          >
            <button
              type="button"
              onClick={() => scrollToCollection('All')}
              className="cursor-pointer border-b-2 border-transparent py-1 uppercase transition-colors hover:border-[#9E1B28] hover:text-[#0B3D2E] whitespace-nowrap shrink-0"
            >
              Collection
            </button>
            <button
              type="button"
              onClick={() => scrollToCollection('Puffer Jackets')}
              className="cursor-pointer border-b-2 border-transparent py-1 uppercase transition-colors hover:border-[#9E1B28] hover:text-[#0B3D2E] whitespace-nowrap shrink-0"
            >
              Outerwear
            </button>
            <button
              type="button"
              onClick={() => scrollToCollection('Hoodies')}
              className="cursor-pointer border-b-2 border-transparent py-1 uppercase transition-colors hover:border-[#9E1B28] hover:text-[#0B3D2E] whitespace-nowrap shrink-0"
            >
              Hoodies
            </button>
            <a
              href="#puffer-edit"
              className="border-b-2 border-transparent py-1 uppercase transition-colors hover:border-[#9E1B28] hover:text-[#0B3D2E] whitespace-nowrap shrink-0"
            >
              Puffer Edit
            </a>
          </nav>

          {/* Zone 3: Crisp utility icons + crimson Shop Now button */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Search collection"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#0B3D2E] transition-colors hover:bg-[#EEF4F1] hover:text-[#9E1B28]"
            >
              <Search className="h-[17px] w-[17px]" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              aria-label="Open wishlist"
              onClick={() => setWishlistOpen(true)}
              className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#0B3D2E] transition-colors hover:bg-[#EEF4F1] hover:text-[#9E1B28]"
            >
              <Heart className="h-[17px] w-[17px]" strokeWidth={1.8} />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#9E1B28] px-1 font-mono text-[10px] font-bold tabular-nums text-white">
                  {wishlist.length}
                </span>
              )}
            </button>

            <motion.button
              ref={bagIconRef}
              key={bagBump}
              initial={bagBump > 0 ? { scale: 1.24 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 450, damping: 14 }}
              type="button"
              aria-label="Open shopping bag"
              onClick={() => {
                setCartCheckoutMode(false);
                setCartOpen(true);
              }}
              className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#0B3D2E] transition-colors hover:bg-[#EEF4F1] hover:text-[#9E1B28]"
            >
              <ShoppingBag className="h-[17px] w-[17px]" strokeWidth={1.8} />
              {cartCount > 0 && (
                <span
                  data-testid="cart-badge"
                  className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0B3D2E] px-1 font-mono text-[10px] font-bold tabular-nums text-white"
                >
                  {cartCount}
                </span>
              )}
            </motion.button>

            <MagneticButton
              onClick={() => scrollToCollection('All')}
              className="btn-shimmer ml-2 hidden min-h-[38px] cursor-pointer items-center rounded-full bg-[#9E1B28] px-5 text-[11px] font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#C22635] sm:inline-flex whitespace-nowrap shrink-0"
            >
              Shop Now
            </MagneticButton>

            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#0B3D2E] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Hair-thin Emerald → Crimson Scroll Progress Thread */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollScaleX }}
          className="h-[2px] w-full origin-left bg-gradient-to-r from-[#0B3D2E] via-[#135A44] to-[#9E1B28]"
        />

        {/* Mobile dropdown nav */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-[#D6E1DB] bg-white lg:hidden"
            >
              <div className="flex flex-col divide-y divide-[#E4ECE8] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em]">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => scrollToCollection(cat)}
                    className="cursor-pointer py-3.5 text-left text-[#0B3D2E] hover:text-[#9E1B28]"
                  >
                    {cat === 'All' ? 'All Collection' : cat}
                  </button>
                ))}
                <a
                  href="#puffer-edit"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 text-[#9E1B28]"
                >
                  The Puffer Edit
                </a>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* Crisp Editorial Hero */}
        <HeroSection
          settings={settings}
          ready={preloaderDone}
          onSelectCategory={(cat) => scrollToCollection(cat)}
          onExploreClick={() => scrollToCollection('All')}
          onHeroOrderNow={handleHeroOrderNow}
        />

        {/* Shop the Album Collection */}
        <section
          id="collection"
          className="scroll-mt-24 bg-[#FAFBF9] mx-auto max-w-[1440px] px-4 pt-10 pb-16 sm:px-8 sm:pt-12 sm:pb-20 lg:px-12"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-between gap-4 border-b border-[#D6E1DB] pb-5 md:flex-row md:items-end"
          >
            <div>
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[#4B5D55] uppercase">
                <span className="font-display text-sm italic tracking-normal text-[#9E1B28]">Drop I</span>
                <span aria-hidden="true" className="mx-2 text-[#D6E1DB]">·</span>
                Winter &apos;26 Album Collection
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-medium tracking-[-0.015em] text-[#0B3D2E] sm:text-5xl">
                Shop the <span className="italic text-crimson-foil">Album</span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[11px] font-medium tabular-nums text-[#4B5D55]">
                {String(visibleProducts.length).padStart(2, '0')} plates
              </span>

              <div className="relative">
                <label htmlFor="sort-select" className="sr-only">
                  Sort products
                </label>
                <select
                  id="sort-select"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortOption)}
                  className="min-h-[40px] cursor-pointer rounded-full border border-[#D6E1DB] bg-white px-4 pr-7 text-[11px] font-semibold tracking-[0.06em] text-[#0B3D2E] outline-none focus:border-[#0B3D2E]"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                aria-expanded={filtersOpen}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border px-4 text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors ${
                  filtersOpen || activeFiltersCount > 0
                    ? 'border-[#0B3D2E] bg-[#0B3D2E] text-white'
                    : 'border-[#D6E1DB] bg-white text-[#0B3D2E] hover:border-[#9E1B28]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>
                  Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
                </span>
              </button>
            </div>
          </motion.div>

          {/* Emerald / Crimson Underline Category Tabs */}
          <div className="flex items-center gap-6 overflow-x-auto border-b border-[#E4ECE8] pt-1 sm:gap-8" role="tablist" aria-label="Product categories">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedProduct(null);
                    setCategory(cat);
                  }}
                  className={`relative min-h-[46px] cursor-pointer text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#0B3D2E]' : 'text-[#4B5D55] hover:text-[#9E1B28]'
                  }`}
                >
                  <span className="relative z-10">{cat}</span>
                  {active && (
                    <motion.span
                      layoutId="active-category-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#9E1B28]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Expandable secondary filters */}
          <AnimatePresence>
            {filtersOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-5 flex flex-wrap items-center gap-6 rounded-2xl border border-[#D6E1DB] bg-white px-5 py-4 text-[11px] shadow-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold tracking-[0.14em] text-[#4B5D55] uppercase">Size:</span>
                    {['All', 'S', 'M', 'L', 'XL', 'One Size'].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSizeFilter(sz)}
                        className={`cursor-pointer rounded-full border px-3 py-1 font-mono font-semibold transition-colors ${
                          sizeFilter === sz
                            ? 'border-[#0B3D2E] bg-[#0B3D2E] text-white'
                            : 'border-[#D6E1DB] bg-[#FAFBF9] text-[#0B3D2E] hover:border-[#9E1B28]'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 font-semibold tracking-[0.08em] text-[#0B3D2E] uppercase">
                    <input
                      type="checkbox"
                      checked={saleOnly}
                      onChange={(e) => setSaleOnly(e.target.checked)}
                      className="accent-[#9E1B28]"
                    />
                    On Sale Only
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 font-semibold tracking-[0.08em] text-[#0B3D2E] uppercase">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="accent-[#0B3D2E]"
                    />
                    In Stock Only
                  </label>

                  {(activeFiltersCount > 0 || searchQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSizeFilter('All');
                        setSaleOnly(false);
                        setInStockOnly(false);
                        setSearchQuery('');
                      }}
                      className="ml-auto cursor-pointer font-semibold tracking-[0.1em] text-[#9E1B28] uppercase hover:underline"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Stacked Album Cards Grid */}
          {visibleProducts.length === 0 ? (
            <div className="mt-12 rounded-3xl border border-[#D6E1DB] bg-white px-6 py-16 text-center shadow-sm">
              <p className="font-display text-3xl font-medium text-[#0B3D2E]">No matching pieces found</p>
              <p className="mt-2 text-sm text-[#4B5D55]">
                Try resetting your category or filter selection.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory('All');
                  setSizeFilter('All');
                  setSaleOnly(false);
                  setInStockOnly(false);
                  setSearchQuery('');
                }}
                className="btn-shimmer mt-6 cursor-pointer rounded-full bg-[#0B3D2E] px-7 py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#9E1B28]"
              >
                Show All Pieces
              </button>
            </div>
          ) : (
            <motion.div
              layout
              className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-x-7 lg:gap-y-11"
            >
              {visibleProducts.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  isSelected={selectedProduct?.id === product.id}
                  isAnySelected={selectedProduct !== null}
                  isWishlisted={wishlist.includes(product.id)}
                  onSelect={(p) => setSelectedProduct(p)}
                  onQuickAdd={handleQuickAdd}
                  onOrderNow={(p) => handleOrderNow(p)}
                  onToggleWishlist={handleToggleWishlist}
                />
              ))}
            </motion.div>
          )}
        </section>

        {/* Emerald Couture Campaign Banner: "The Puffer Edit" */}
        <PufferEditBanner
          banners={banners}
          products={products}
          onShopLook={(p) => setSelectedProduct(p)}
          onCtaClick={(banner) => {
            const target = banner.title.toLowerCase().includes('fleece')
              ? 'Hoodies'
              : 'Puffer Jackets';
            scrollToCollection(target);
          }}
        />

        {/* Crisp White & Emerald Trust Trio */}
        <section className="border-b border-[#D6E1DB] bg-white">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 divide-y divide-[#E4ECE8] md:grid-cols-3 md:divide-x md:divide-y-0">
            {[
              {
                index: 'I',
                icon: Truck,
                title: 'Free Hasilpur Delivery',
                desc: `Same-day dispatch across ${settings.storeCity}. Free nationwide delivery over ${formatPKR(settings.freeDeliveryThresholdPKR)}.`,
              },
              {
                index: 'II',
                icon: ShieldCheck,
                title: 'WhatsApp OTP & Confirmation',
                desc: 'Verify your number cleanly and receive instant itemized order confirmations on WhatsApp.',
              },
              {
                index: 'III',
                icon: RotateCcw,
                title: 'Easy 7-Day Exchange',
                desc: 'Wrong size? Exchange cleanly within 7 days with full Cash on Delivery support.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col justify-between gap-5 px-5 py-9 sm:px-8 lg:px-12"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-2xl italic text-[#9E1B28]">
                      {item.index}.
                    </span>
                    <Icon className="h-4 w-4 text-[#0B3D2E]" strokeWidth={1.7} />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-medium text-[#0B3D2E]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B5D55]">{item.desc}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Deep Forest Green & Crisp White Footer — zero admin references */}
      <footer className="bg-[#0B3D2E] text-white">
        <div className="mx-auto max-w-[1440px] px-5 pt-16 pb-10 sm:px-8 sm:pt-20 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-[10px] font-semibold tracking-[0.22em] text-[#F4B8BE] uppercase">
                Private Client List
              </p>
              <p className="mt-2.5 font-display text-3xl font-light tracking-[-0.015em] text-white sm:text-5xl">
                Get <span className="italic text-crest-light">10% off</span> your first order
              </p>
              <p className="mt-3 max-w-md text-sm text-white/75">
                Join the SBOutfit Hasilpur private list for early Winter &apos;26 restock alerts
                and exclusive seasonal drops.
              </p>

              <form
                onSubmit={handleNewsletterSubmit}
                className="mt-6 flex max-w-md flex-col gap-2.5 sm:flex-row"
              >
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="min-h-[46px] flex-1 rounded-full border border-white/25 bg-[#082B20] px-5 text-sm text-white placeholder:text-white/50 outline-none focus:border-white"
                />
                <MagneticButton
                  type="submit"
                  disabled={newsletterLoading}
                  className="btn-shimmer inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[#9E1B28] px-7 text-xs font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#C22635] disabled:opacity-60"
                >
                  <span>{newsletterLoading ? 'Joining...' : 'Subscribe'}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                </MagneticButton>
              </form>

              {newsletterMessage && (
                <p className="mt-3 text-xs font-medium text-[#F4B8BE]">{newsletterMessage}</p>
              )}
              {newsletterError && (
                <p className="mt-3 text-xs font-medium text-red-200">{newsletterError}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-6">
              <div>
                <h4 className="text-[10px] font-semibold tracking-[0.2em] text-white/60 uppercase">
                  Collections
                </h4>
                <ul className="mt-4 space-y-2.5 text-sm text-white/85">
                  {(['Puffer Jackets', 'Hoodies', 'Denim', 'Knitwear', 'Accessories'] as const).map(
                    (cat) => (
                      <li key={cat}>
                        <button
                          type="button"
                          onClick={() => scrollToCollection(cat)}
                          className="cursor-pointer transition-colors hover:text-[#F4B8BE]"
                        >
                          {cat}
                        </button>
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div>
                <h4 className="text-[10px] font-semibold tracking-[0.2em] text-white/60 uppercase">
                  Studio
                </h4>
                <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-white/85">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F4B8BE]" strokeWidth={1.7} />
                  <span>{settings.storeAddress}</span>
                </p>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <h4 className="text-[10px] font-semibold tracking-[0.2em] text-white/60 uppercase">
                  Connect
                </h4>
                <div className="mt-4 space-y-3 text-sm text-white/85">
                  <a
                    href={`https://instagram.com/${settings.instagramHandle.replace(/^@/, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 transition-colors hover:text-[#F4B8BE]"
                  >
                    <Instagram className="h-4 w-4 text-[#F4B8BE]" strokeWidth={1.7} />
                    <span>{settings.instagramHandle}</span>
                  </a>
                  <a
                    href={buildWhatsAppOrderUrl({
                      businessPhone: settings.whatsappNumber,
                      productName: 'General Inquiry',
                      size: 'N/A',
                      color: 'N/A',
                      price: 0,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 transition-colors hover:text-[#F4B8BE]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#F4B8BE]" strokeWidth={1.7} />
                    <span>WhatsApp Desk</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Monumental Crisp White Wordmark */}
          <div className="mt-16 border-t border-white/15 pt-8">
            <p className="text-white font-display text-[clamp(3.2rem,11.5vw,10.5rem)] font-light italic leading-[1.06] pb-3 tracking-[-0.02em] select-none">
              {settings.brandName}
            </p>
            <div className="mt-4 flex flex-col items-start justify-between gap-2 text-[11px] tracking-[0.14em] text-white/70 uppercase sm:flex-row sm:items-center">
              <p>
                {settings.brandName} · {settings.brandSubtitle}
              </p>
              <p>
                © {new Date().getFullYear()} {settings.brandName} {settings.storeCity}. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* Signature Pop-up to Top Product Spotlight */}
      <ProductSpotlight
        product={selectedProduct}
        isWishlisted={selectedProduct ? wishlist.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onAddToBag={(p, size) => addToBag(p, size)}
        onOrderNow={(p, size) => handleOrderNow(p, size)}
        onToggleWishlist={handleToggleWishlist}
      />

      {/* Slide-out Shopping Bag Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cartWithCategories}
        settings={settings}
        availableCoupons={availableCoupons}
        checkoutMode={cartCheckoutMode}
        onCheckoutModeChange={setCartCheckoutMode}
        onClose={() => {
          setCartOpen(false);
          setCartCheckoutMode(false);
        }}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
      />

      {/* Wishlist Drawer */}
      <AnimatePresence>
        {wishlistOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Saved Wishlist"
            className="fixed inset-0 z-50 flex justify-end"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWishlistOpen(false)}
              className="fixed inset-0 bg-[#0B3D2E]/55 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: '0%' }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
              className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#D6E1DB] bg-white text-[#0D1F18]"
            >
              <div className="flex items-center justify-between border-b border-[#D6E1DB] bg-[#FAFBF9] px-6 py-4">
                <h2 className="font-display text-2xl font-medium text-[#0B3D2E]">Saved Pieces</h2>
                <button
                  type="button"
                  aria-label="Close wishlist"
                  onClick={() => setWishlistOpen(false)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D6E1DB] text-[#0B3D2E] hover:border-[#9E1B28] hover:bg-[#9E1B28] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-5">
                {wishlistedProducts.length === 0 ? (
                  <p className="py-16 text-center text-sm text-[#4B5D55]">
                    Tap the heart on any album card to save it here.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {wishlistedProducts.map((p) => (
                      <div key={p.id} className="flex gap-3.5 border-b border-dashed border-[#D6E1DB] pb-4">
                        <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-[#D6E1DB] bg-[#EEF4F1]">
                          <ProductVisual product={p} />
                        </div>
                        <div className="flex flex-1 flex-col justify-between">
                          <div>
                            <p className="font-display text-lg font-semibold text-[#0B3D2E]">{p.name}</p>
                            <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#9E1B28]">
                              {formatPKR(p.price)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setWishlistOpen(false);
                                handleOrderNow(p);
                              }}
                              className="cursor-pointer rounded-full bg-[#0B3D2E] px-4 py-1.5 text-[10px] font-semibold tracking-[0.1em] text-white uppercase hover:bg-[#9E1B28]"
                            >
                              Order Now
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${p.name} from wishlist`}
                              onClick={() => handleToggleWishlist(p.id)}
                              className="cursor-pointer p-1.5 text-[#4B5D55] hover:text-[#9E1B28]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Search Overlay */}
      <AnimatePresence>
        {searchOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search Products"
            className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSearchOpen(false)}
              className="fixed inset-0 bg-[#0B3D2E]/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              className="relative z-10 w-full max-w-xl rounded-[24px] border border-[#D6E1DB] bg-white p-6 text-[#0D1F18] shadow-[0_32px_80px_-20px_rgba(11,61,46,0.42)]"
            >
              <div className="flex items-center gap-3 border-b border-[#D6E1DB] pb-3">
                <Search className="h-4 w-4 text-[#0B3D2E]" strokeWidth={1.9} />
                <input
                  autoFocus
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search puffers, hoodies, denim, beanie..."
                  className="flex-1 bg-transparent text-base text-[#0D1F18] outline-none placeholder:text-[#4B5D55]/60"
                />
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setSearchOpen(false)}
                  className="cursor-pointer rounded-full p-1.5 text-[#4B5D55] hover:bg-[#EEF4F1] hover:text-[#0B3D2E]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 max-h-72 space-y-1.5 overflow-y-auto">
                {visibleProducts.slice(0, 6).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSelectedProduct(p);
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-transparent p-2 text-left transition-colors hover:border-[#D6E1DB] hover:bg-[#FAFBF9]"
                  >
                    <div className="h-14 w-12 shrink-0 overflow-hidden rounded-xl border border-[#D6E1DB] bg-[#EEF4F1]">
                      <ProductVisual product={p} />
                    </div>
                    <div className="flex-1">
                      <p className="font-display text-lg font-semibold text-[#0B3D2E]">{p.name}</p>
                      <p className="text-[10px] font-medium tracking-[0.14em] text-[#4B5D55] uppercase">{p.category}</p>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#9E1B28]">
                      {formatPKR(p.price)}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
