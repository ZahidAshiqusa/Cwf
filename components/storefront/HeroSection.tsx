'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, ShoppingBag, Star } from 'lucide-react';
import { formatPKR, sanitizeUrl } from '@/lib/commerce';
import type { ProductCategory, SiteSettings } from '@/lib/types';
import { MagneticButton } from './MagneticButton';

interface HeroSectionProps {
  settings: SiteSettings;
  ready: boolean;
  onSelectCategory: (cat: 'All' | ProductCategory) => void;
  onExploreClick: () => void;
  onHeroOrderNow: () => void;
}

const QUICK_CATEGORIES: Array<{ roman: string; category: ProductCategory; short: string }> = [
  { roman: 'I', category: 'Puffer Jackets', short: 'Puffers' },
  { roman: 'II', category: 'Hoodies', short: 'Hoodies' },
  { roman: 'III', category: 'Denim', short: 'Denim' },
  { roman: 'IV', category: 'Accessories', short: 'Accessories' },
];

export function HeroSection({
  settings,
  ready,
  onSelectCategory,
  onExploreClick,
  onHeroOrderNow,
}: HeroSectionProps) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [heroImgError, setHeroImgError] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx, y: ny });
  };

  const handleMouseLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  const safeHeroImage = sanitizeUrl(settings.heroImage, '/images/hero-winter-model.jpg');

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden border-b border-[#D6E1DB] bg-[#FAFBF9]"
    >
      {/* Slow-breathing ambient emerald & crimson radial light */}
      <div
        aria-hidden="true"
        className="animate-atelier-breathe pointer-events-none absolute -top-24 right-[10%] h-[460px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(11,61,46,0.12)_0%,transparent_68%)] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-[2%] h-[320px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(158,27,40,0.08)_0%,transparent_70%)] blur-2xl"
      />

      <div className="relative mx-auto max-w-[1440px]">
        <div className="grid grid-cols-1 items-stretch lg:grid-cols-12 lg:grid-rows-[460px]">
          {/* Left editorial column */}
          <div className="flex min-h-0 flex-col justify-between px-4 py-7 sm:px-8 sm:py-8 lg:col-span-7 lg:px-12 lg:py-9">
            <div>
              {/* Quiet unboxed kicker */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold tracking-[0.22em] text-[#4B5D55] uppercase"
              >
                <span className="text-[#0B3D2E]">Hasilpur Atelier</span>
                <span aria-hidden="true" className="text-[#D6E1DB]">·</span>
                <span>Winter &apos;26 Edition</span>
                <span aria-hidden="true" className="hidden text-[#D6E1DB] sm:inline">·</span>
                <span className="hidden text-[#9E1B28] sm:inline">
                  {settings.heroSaleBadge} {settings.heroSaleLabel}
                </span>
              </motion.div>

              {/* Sculptural Cormorant Garamond headline */}
              <motion.h1
                initial={{ opacity: 0, y: 22 }}
                animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }}
                transition={{ duration: 0.85, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="mt-3 font-display text-[3.1rem] font-light leading-[0.92] tracking-[-0.02em] text-[#0B3D2E] sm:text-[4.25rem] lg:text-[4.65rem] xl:text-[5.25rem]"
              >
                <span className="block italic font-light text-[#9E1B28]">
                  {settings.heroTitleItalic}
                </span>
                <span className="mt-0.5 flex flex-wrap items-baseline gap-x-3 sm:gap-x-4">
                  <span className="font-normal tracking-[-0.015em]">{settings.heroTitleMain}</span>
                  <span className="relative inline-block font-light italic text-crimson-foil">
                    {settings.heroYear}
                    <motion.svg
                      viewBox="0 0 120 12"
                      fill="none"
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-1 left-0 h-2.5 w-full overflow-visible"
                    >
                      <motion.path
                        d="M2 8.5C34 2 84 2 118 7"
                        stroke="#9E1B28"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={ready ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                        transition={{ duration: 0.95, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </motion.svg>
                  </span>
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                transition={{ duration: 0.7, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-[#4B5D55] sm:text-[14.5px]"
              >
                {settings.heroDescription}
              </motion.p>

              {/* Emerald primary CTA + Crimson Order Now CTA */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                transition={{ duration: 0.65, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="mt-5 flex flex-wrap items-center gap-2 sm:gap-3"
              >
                <MagneticButton
                  onClick={onExploreClick}
                  className="btn-shimmer inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[#0B3D2E] px-4 py-2 text-[10px] font-semibold tracking-[0.09em] text-white uppercase shadow-[0_12px_30px_-12px_rgba(11,61,46,0.55)] transition-colors hover:bg-[#135A44] active:scale-[0.98] whitespace-nowrap shrink-0 sm:min-h-[44px] sm:gap-2 sm:px-6 sm:py-2.5 sm:text-xs sm:tracking-[0.1em]"
                >
                  <span>{settings.heroPrimaryCta}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </MagneticButton>

                <MagneticButton
                  onClick={onHeroOrderNow}
                  className="btn-shimmer inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[#9E1B28] px-4 py-2 text-[10px] font-semibold tracking-[0.09em] text-white uppercase shadow-[0_12px_28px_-12px_rgba(158,27,40,0.5)] transition-colors hover:bg-[#C22635] active:scale-[0.98] whitespace-nowrap shrink-0 sm:min-h-[44px] sm:gap-2 sm:px-6 sm:py-2.5 sm:text-xs sm:tracking-[0.1em]"
                >
                  <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>Order Now</span>
                </MagneticButton>
              </motion.div>
            </div>

            {/* Bottom proof + Roman numeral quick category index */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.65, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 flex flex-col gap-3 border-t border-[#D6E1DB] pt-4 sm:flex-row sm:items-center sm:justify-between lg:mt-4"
            >
              <div className="flex items-center gap-2.5 text-[11px] text-[#4B5D55]">
                <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#0B3D2E]">
                  <Star className="h-3 w-3 fill-[#9E1B28] text-[#9E1B28]" strokeWidth={1.5} />
                  {settings.ratingScore}
                </span>
                <span aria-hidden="true" className="text-[#D6E1DB]">·</span>
                <span>{settings.customerCountLabel}</span>
                <span aria-hidden="true" className="text-[#D6E1DB]">·</span>
                <span className="font-medium text-[#0B3D2E]">WhatsApp OTP &amp; COD</span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-1.5">
                {QUICK_CATEGORIES.map((item) => (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() => onSelectCategory(item.category)}
                    className="group inline-flex cursor-pointer items-baseline gap-1.5 text-[11px] font-medium tracking-[0.1em] text-[#4B5D55] transition-colors hover:text-[#0B3D2E] whitespace-nowrap"
                  >
                    <span className="font-display text-xs italic text-[#9E1B28]">
                      {item.roman}.
                    </span>
                    <span className="border-b border-transparent uppercase transition-colors group-hover:border-[#0B3D2E]">
                      {item.short}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Right edge-feathered portrait framed in emerald-white */}
          <div className="relative min-h-0 overflow-hidden bg-[#0B3D2E] lg:col-span-5">
            <div className="relative h-[340px] w-full overflow-hidden sm:h-[400px] lg:absolute lg:inset-0 lg:h-full">
              {heroImgError ? (
                <div className="flex h-full w-full items-center justify-center bg-[#0B3D2E] font-display text-4xl italic text-white">
                  {settings.brandName}
                </div>
              ) : (
                <motion.img
                  src={safeHeroImage}
                  alt="SBOutfit Hasilpur Winter '26 matte black down puffer editorial lookbook"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  initial={{ scale: 1.12, opacity: 0.85 }}
                  animate={
                    ready
                      ? {
                          scale: 1.04,
                          opacity: 1,
                          x: parallax.x * -14,
                          y: parallax.y * -8,
                        }
                      : { scale: 1.12, opacity: 0.85 }
                  }
                  transition={{
                    scale: { duration: 1.35, ease: [0.16, 1, 0.3, 1] },
                    opacity: { duration: 0.8 },
                    x: { type: 'spring', stiffness: 90, damping: 24 },
                    y: { type: 'spring', stiffness: 90, damping: 24 },
                  }}
                  className="h-full w-full object-cover object-[center_8%]"
                />
              )}

              {/* Subtle emerald bottom fade for crisp floating white album card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0B3D2E]/82 via-[#0B3D2E]/25 to-transparent"
              />

              {/* Crisp emerald-white warmth badge */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.75, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute top-4 right-4 rounded-full border border-white/60 bg-white/90 px-3.5 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-[#0B3D2E] uppercase shadow-sm backdrop-blur-md"
              >
                {settings.heroWarmthTitle}
              </motion.div>

              {/* Floating white album-style spotlight quick-order card */}
              <motion.button
                type="button"
                onClick={onHeroOrderNow}
                initial={{ opacity: 0, y: 16 }}
                animate={
                  ready
                    ? { opacity: 1, y: 0, x: parallax.x * 8 }
                    : { opacity: 0, y: 16 }
                }
                transition={{
                  opacity: { duration: 0.8, delay: 0.55 },
                  y: { duration: 0.8, delay: 0.55, ease: [0.16, 1, 0.3, 1] },
                  x: { type: 'spring', stiffness: 110, damping: 24 },
                }}
                className="animate-levitate group absolute inset-x-4 bottom-4 flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#D6E1DB] bg-white/96 p-2.5 pr-3 text-left shadow-[0_20px_48px_-16px_rgba(11,61,46,0.45)] backdrop-blur-xl transition-colors hover:border-[#9E1B28] sm:left-auto sm:right-5 sm:bottom-5 sm:w-[328px]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src="/images/product-cloud-puffer.jpg"
                    alt="Cloud Puffer featured thumbnail"
                    referrerPolicy="no-referrer"
                    className="h-12 w-11 shrink-0 rounded-xl border border-[#D6E1DB] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate whitespace-nowrap text-[9.5px] font-semibold tracking-[0.14em] text-[#9E1B28] uppercase">
                      {settings.heroTrendingLabel} · {settings.heroSaleBadge}
                    </p>
                    <p className="truncate font-display text-lg font-medium leading-tight text-[#0B3D2E]">
                      {settings.heroTrendingTitle}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#0B3D2E]">
                    {formatPKR(8900)}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B3D2E] text-white transition-all duration-300 group-hover:rotate-45 group-hover:bg-[#9E1B28]">
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </span>
                </div>
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
