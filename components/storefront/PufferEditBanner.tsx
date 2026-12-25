'use client';

import { useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { formatPKR, sanitizeUrl } from '@/lib/commerce';
import type { Banner, Product } from '@/lib/types';
import { MagneticButton } from './MagneticButton';
import { ProductVisual } from './ProductVisual';

interface PufferEditBannerProps {
  banners: Banner[];
  products: Product[];
  onShopLook: (product: Product) => void;
  onCtaClick: (banner: Banner) => void;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

export function PufferEditBanner({
  banners,
  products,
  onShopLook,
  onCtaClick,
}: PufferEditBannerProps) {
  const activeList = banners.filter((b) => b.active);
  const [index, setIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.14, 1.0]);
  const bgY = useTransform(scrollYProgress, [0, 1], [-24, 24]);

  if (activeList.length === 0) return null;
  const current = activeList[index % activeList.length];
  const featured =
    products.find((p) => p.id === current.featuredProductId) ??
    products.find((p) => p.featured) ??
    products[0];

  const safeBg = sanitizeUrl(current.image, '/images/banner-puffer-edit.jpg');

  return (
    <section
      id="puffer-edit"
      ref={sectionRef}
      className="relative w-full overflow-hidden border-y border-[#0B3D2E] bg-[#082B20] text-white"
    >
      {/* Continuous scroll-linked parallax backdrop */}
      <motion.div
        style={{ scale: bgScale, y: bgY }}
        className="pointer-events-none absolute inset-0"
      >
        <img
          src={safeBg}
          alt={current.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-38 mix-blend-luminosity"
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06241B]/95 via-[#0B3D2E]/82 to-[#0B3D2E]/55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#06241B] to-transparent"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[#F4B8BE] uppercase">
                  <span className="font-display text-sm italic">
                    {ROMAN[index % ROMAN.length]}.
                  </span>
                  <span className="h-px w-8 bg-[#C22635]" />
                  <span className="text-white/90">{current.eyebrow}</span>
                </div>

                <h2 className="mt-4 font-display text-4xl font-light leading-[0.98] tracking-[-0.02em] text-white sm:text-5xl lg:text-6xl">
                  {current.title}{' '}
                  <span className="mt-1 block italic font-light text-crest-light">
                    {current.highlight}
                  </span>
                </h2>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/80 sm:text-[15px]">
                  {current.subtitle}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <MagneticButton
                    onClick={() => onCtaClick(current)}
                    className="btn-shimmer inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-full bg-[#9E1B28] px-7 py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase shadow-[0_14px_34px_-12px_rgba(158,27,40,0.65)] transition-colors hover:bg-[#C22635] whitespace-nowrap"
                  >
                    <span>{current.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </MagneticButton>
                  <span className="text-xs text-white/75">
                    {current.offerText}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>

            {activeList.length > 1 && (
              <div className="mt-9 flex items-center gap-4" role="tablist" aria-label="Campaign slides">
                {activeList.map((slide, i) => {
                  const active = i === index;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show slide ${i + 1}: ${slide.title}`}
                      onClick={() => setIndex(i)}
                      className="group flex cursor-pointer items-center gap-2.5 py-1"
                    >
                      <span
                        className={`font-display text-sm italic transition-colors ${
                          active ? 'text-white' : 'text-white/45 group-hover:text-white/80'
                        }`}
                      >
                        {ROMAN[i % ROMAN.length]}
                      </span>
                      <span className="relative h-[2px] w-12 overflow-hidden rounded-full bg-white/20">
                        {active && (
                          <motion.span
                            layoutId="banner-progress-crimson"
                            className="absolute inset-0 bg-[#C22635]"
                            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {featured && (
            <div className="flex lg:col-span-5 lg:justify-end">
              <motion.button
                type="button"
                whileHover={{ y: -6, scale: 1.015 }}
                transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                onClick={() => onShopLook(featured)}
                className="group flex w-full max-w-[380px] cursor-pointer items-center gap-4 rounded-[22px] border border-white/25 bg-white p-3.5 text-left text-[#0D1F18] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] transition-colors hover:border-[#C22635]"
              >
                <div className="h-24 w-22 shrink-0 overflow-hidden rounded-2xl border border-[#D6E1DB] bg-[#EEF4F1]">
                  <ProductVisual product={featured} />
                </div>
                <div className="min-w-0 flex-1 pr-1">
                  <p className="text-[10px] font-semibold tracking-[0.18em] text-[#9E1B28] uppercase">
                    Shop the Album
                  </p>
                  <p className="mt-1 truncate font-display text-xl font-medium text-[#0B3D2E]">
                    {featured.name}
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-[#0B3D2E]">
                    {formatPKR(featured.price)}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B3D2E] text-white transition-all duration-300 group-hover:bg-[#9E1B28]">
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </span>
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
