'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Heart, Plus, ShoppingBag, Star } from 'lucide-react';
import { formatPKR } from '@/lib/commerce';
import type { Product } from '@/lib/types';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  index: number;
  isSelected: boolean;
  isAnySelected: boolean;
  isWishlisted: boolean;
  onSelect: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, sourceEl: HTMLButtonElement) => void;
  onOrderNow: (product: Product) => void;
}

export function ProductCard({
  product,
  index,
  isSelected,
  isAnySelected,
  isWishlisted,
  onSelect,
  onToggleWishlist,
  onQuickAdd,
  onOrderNow,
}: ProductCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [albumFrame, setAlbumFrame] = useState<0 | 1>(0);

  const faded = isAnySelected && !isSelected;
  const outOfStock = product.stock <= 0;
  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  const displayIndex = String(index + 1).padStart(2, '0');

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 6,
      ry: (px - 0.5) * 7,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 28, scale: 0.96 }}
      whileInView={{
        opacity: faded ? 0.08 : isSelected ? 0.25 : 1,
        y: faded ? 26 : 0,
        scale: faded ? 0.84 : isSelected ? 0.95 : 1,
      }}
      animate={{
        opacity: faded ? 0.08 : isSelected ? 0.25 : 1,
        y: faded ? 26 : 0,
        scale: faded ? 0.84 : isSelected ? 0.95 : 1,
        filter: faded ? 'blur(7px)' : 'blur(0px)',
      }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        type: 'spring',
        stiffness: 220,
        damping: 26,
        mass: 0.9,
        delay: faded ? 0 : Math.min(index * 0.045, 0.26),
      }}
      className={`group relative flex h-full flex-col pt-1.5 ${faded ? 'pointer-events-none' : ''}`}
      style={{ perspective: 1000 }}
    >
      {/* Layered stacked album backing sheets that fan open softly on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 top-0 bottom-3 rounded-[20px] border border-[#0B3D2E]/15 bg-[#E6EFEA] transition-transform duration-500 ease-out group-hover:-translate-x-1.5 group-hover:-translate-y-1 group-hover:-rotate-[2.4deg]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 top-0.5 bottom-2 rounded-[20px] border border-[#9E1B28]/18 bg-[#F9EBEC] transition-transform duration-500 ease-out group-hover:translate-x-1.5 group-hover:-translate-y-0.5 group-hover:rotate-[2.2deg]"
      />

      {/* Crisp white foreground Album Card Sleeve */}
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        animate={{
          rotateX: tilt.active ? tilt.rx : 0,
          rotateY: tilt.active ? tilt.ry : 0,
          y: tilt.active ? -4 : 0,
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative z-10 flex h-full flex-col rounded-[20px] border border-[#D6E1DB] bg-white p-2 shadow-[0_14px_34px_-20px_rgba(11,61,46,0.28)] transition-all duration-300 group-hover:border-[#0B3D2E]/45 group-hover:shadow-[0_24px_48px_-20px_rgba(11,61,46,0.34)] sm:p-3"
      >
        {/* Framed Album Photograph Plate */}
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[13px] border border-[#E4ECE8] bg-[#EEF4F1]">
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="block h-full w-full cursor-pointer text-left"
            aria-label={`Inspect ${product.name}`}
          >
            <div
              className={`h-full w-full transition-transform duration-700 ease-out ${
                albumFrame === 1 ? 'scale-[1.32] origin-[center_28%]' : 'scale-100'
              }`}
            >
              <ProductVisual product={product} />
            </div>
          </button>

          {/* Subtle specular sheen on cursor hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: tilt.active ? 1 : 0,
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.28) 0%, transparent 56%)`,
            }}
          />

          {/* Top-left emerald/crimson album plate badge */}
          <div className="pointer-events-none absolute top-2 left-2 flex max-w-[calc(100%-46px)] items-center gap-1 overflow-hidden rounded-full bg-[#0B3D2E]/90 px-2 py-0.5 text-[8px] font-semibold tracking-[0.09em] text-white uppercase shadow-sm backdrop-blur-md sm:top-2.5 sm:left-2.5 sm:max-w-[calc(100%-52px)] sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[9.5px] sm:tracking-[0.12em]">
            <span
              className={`shrink-0 font-display text-[10.5px] italic leading-none text-[#F4B8BE] sm:text-[11px] ${
                product.badge || outOfStock ? 'hidden sm:inline' : 'inline'
              }`}
            >
              {displayIndex}
            </span>
            {(product.badge || outOfStock) && (
              <>
                <span aria-hidden="true" className="hidden shrink-0 text-white/35 sm:inline">·</span>
                <span className={`truncate ${outOfStock ? 'text-[#FCA5A5]' : 'text-white'}`}>
                  {outOfStock ? 'Sold Out' : product.badge}
                </span>
              </>
            )}
          </div>

          {/* Crisp white frosted wishlist heart */}
          <button
            type="button"
            aria-label={
              isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`
            }
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product.id);
            }}
            className={`absolute top-2.5 right-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-all duration-300 sm:h-9 sm:w-9 ${
              isWishlisted
                ? 'border-[#9E1B28] bg-[#9E1B28] text-white'
                : 'border-[#D6E1DB] bg-white/90 text-[#0B3D2E] hover:border-[#9E1B28] hover:text-[#9E1B28]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-current' : ''}`} strokeWidth={1.9} />
          </button>

          {/* Interactive Album Plate Dots (Full View / Detail Zoom) */}
          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/50 bg-[#0B3D2E]/65 px-2.5 py-1 backdrop-blur-md">
            <button
              type="button"
              aria-label={`View full photo of ${product.name}`}
              onClick={(e) => {
                e.stopPropagation();
                setAlbumFrame(0);
              }}
              className={`h-1.5 cursor-pointer rounded-full transition-all ${
                albumFrame === 0 ? 'w-4 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/75'
              }`}
            />
            <button
              type="button"
              aria-label={`View close-up detail of ${product.name}`}
              onClick={(e) => {
                e.stopPropagation();
                setAlbumFrame(1);
              }}
              className={`h-1.5 cursor-pointer rounded-full transition-all ${
                albumFrame === 1 ? 'w-4 bg-[#F4B8BE]' : 'w-1.5 bg-white/45 hover:bg-white/75'
              }`}
            />
          </div>
        </div>

        {/* Album Metadata & Always-Visible Order Button */}
        <div className="mt-3 flex flex-1 flex-col justify-between px-0.5">
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="cursor-pointer text-left"
          >
            <div className="flex items-center justify-between gap-1.5 text-[8.5px] font-semibold tracking-[0.06em] text-[#4B5D55] uppercase sm:gap-2 sm:text-[10.5px] sm:tracking-[0.12em]">
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full ring-1 ring-[#0B3D2E]/20"
                  style={{ backgroundColor: product.colorHex }}
                />
                <span className="truncate">{product.category}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 font-mono tabular-nums text-[#0B3D2E]">
                <Star className="h-2.5 w-2.5 fill-[#9E1B28] text-[#9E1B28]" strokeWidth={1.5} />
                {product.rating.toFixed(1)}
              </span>
            </div>

            <h3 className="mt-1 line-clamp-2 min-h-[2.25em] font-display text-[17px] font-semibold leading-[1.14] text-[#0B3D2E] transition-colors group-hover:text-[#9E1B28] sm:line-clamp-1 sm:min-h-0 sm:text-[20px]">
              {product.name}
            </h3>
          </button>

          {/* Price Strip */}
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 border-t border-dashed border-[#D6E1DB] pt-2 font-mono">
            <span className="text-[12.5px] font-semibold tabular-nums text-[#0B3D2E] sm:text-[13.5px]">
              {formatPKR(product.price)}
            </span>
            {discountPercent > 0 && product.compareAtPrice && (
              <>
                <span className="hidden text-[10px] tabular-nums text-[#4B5D55]/70 line-through sm:inline">
                  {formatPKR(product.compareAtPrice)}
                </span>
                <span className="rounded bg-[#FBF0F1] px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums text-[#9E1B28]">
                  -{discountPercent}%
                </span>
              </>
            )}
          </div>

          {/* Dedicated Album Order Button + Quick Add */}
          <div className="mt-2.5 flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onOrderNow(product)}
              className="btn-shimmer group/ord inline-flex min-h-[34px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#0B3D2E] px-2 text-[9px] font-semibold tracking-[0.08em] text-white uppercase shadow-[0_6px_16px_-8px_rgba(11,61,46,0.55)] transition-colors hover:bg-[#9E1B28] disabled:opacity-45 sm:min-h-[40px] sm:px-3 sm:text-[10.5px] sm:tracking-[0.11em]"
            >
              <ShoppingBag className="hidden h-3 w-3 sm:block" strokeWidth={2} />
              <span>{outOfStock ? 'Sold Out' : 'Order Now'}</span>
              {!outOfStock && (
                <ArrowRight
                  className="hidden h-3 w-3 transition-transform duration-300 group-hover/ord:translate-x-0.5 sm:block"
                  strokeWidth={2.2}
                />
              )}
            </button>

            <button
              type="button"
              disabled={outOfStock}
              aria-label={`Quick add ${product.name} to bag`}
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdd(product, e.currentTarget);
              }}
              className="flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D6E1DB] bg-[#FAFBF9] text-[#0B3D2E] transition-colors hover:border-[#9E1B28] hover:bg-[#FBF0F1] hover:text-[#9E1B28] disabled:opacity-40 sm:h-10 sm:w-10"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.article>
  );
}
