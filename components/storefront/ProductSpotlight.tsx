'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Heart, ShoppingBag, Star, ThermometerSnowflake, X } from 'lucide-react';
import { formatPKR } from '@/lib/commerce';
import type { Product, ProductSize } from '@/lib/types';
import { MagneticButton } from './MagneticButton';
import { ProductVisual } from './ProductVisual';

interface ProductSpotlightProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToBag: (product: Product, size: ProductSize) => void;
  onOrderNow: (product: Product, size: ProductSize) => void;
  onToggleWishlist: (productId: string) => void;
}

function ProductSpotlightContent({
  product,
  isWishlisted,
  onClose,
  onAddToBag,
  onOrderNow,
  onToggleWishlist,
}: {
  product: Product;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToBag: (product: Product, size: ProductSize) => void;
  onOrderNow: (product: Product, size: ProductSize) => void;
  onToggleWishlist: (productId: string) => void;
}) {
  const [selectedSize, setSelectedSize] = useState<ProductSize>(
    product.sizes.includes('L') ? 'L' : product.sizes[0] ?? 'M'
  );
  const [addedFeedback, setAddedFeedback] = useState(false);

  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <motion.div
      key={product.id}
      initial={{ opacity: 0, y: 120, scale: 0.84 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 80, scale: 0.86 }}
      transition={{ type: 'spring', stiffness: 250, damping: 26, mass: 0.9 }}
      className="relative z-10 w-full max-w-4xl overflow-hidden rounded-[26px] border border-[#D6E1DB] bg-white text-[#0D1F18] shadow-[0_38px_90px_-24px_rgba(11,61,46,0.45)]"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close spotlight"
        className="absolute top-4 right-4 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D6E1DB] bg-white/90 text-[#0B3D2E] backdrop-blur-md transition-colors hover:border-[#9E1B28] hover:bg-[#9E1B28] hover:text-white"
      >
        <X className="h-4 w-4" strokeWidth={2} />
      </button>

      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Crisp framed studio plate on left */}
        <div className="relative aspect-[4/4] overflow-hidden bg-[#EEF4F1] p-3 md:col-span-6 md:aspect-auto md:min-h-[480px] md:p-4">
          <motion.div
            initial={{ scale: 1.07 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="h-full w-full overflow-hidden rounded-[18px] border border-[#D6E1DB]"
          >
            <ProductVisual product={product} />
          </motion.div>

          {product.badge && (
            <span className="absolute top-6 left-6 rounded-full bg-[#0B3D2E] px-3.5 py-1 text-[10px] font-semibold tracking-[0.18em] text-white uppercase shadow-sm">
              {product.badge}
            </span>
          )}
        </div>

        {/* Crisp white & emerald purchase module on right */}
        <div className="flex flex-col justify-between p-6 sm:p-8 md:col-span-6 md:p-10">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.16em] text-[#9E1B28] uppercase">
              <span>{product.category}</span>
              <span aria-hidden="true" className="text-[#D6E1DB]">·</span>
              <span className="text-[#4B5D55]">{product.colorName}</span>
            </div>

            <h2 className="mt-2 font-display text-3xl font-medium leading-[1.06] text-[#0B3D2E] sm:text-4xl">
              {product.name}
            </h2>

            <div className="mt-4 flex flex-wrap items-baseline gap-3 font-mono">
              <span className="text-2xl font-semibold tabular-nums text-[#0B3D2E]">
                {formatPKR(product.price)}
              </span>
              {discountPercent > 0 && product.compareAtPrice && (
                <>
                  <span className="text-sm tabular-nums text-[#4B5D55]/70 line-through">
                    {formatPKR(product.compareAtPrice)}
                  </span>
                  <span className="rounded-full bg-[#FBF0F1] px-2 py-0.5 text-xs font-semibold text-[#9E1B28]">
                    -{discountPercent}%
                  </span>
                </>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2.5 text-[11px] text-[#4B5D55]">
              <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#0B3D2E]">
                <Star className="h-3.5 w-3.5 fill-[#9E1B28] text-[#9E1B28]" strokeWidth={1.5} />
                {product.rating.toFixed(1)}
              </span>
              <span aria-hidden="true" className="text-[#D6E1DB]">·</span>
              <span>{product.reviewsCount} reviews</span>
              <span aria-hidden="true" className="text-[#D6E1DB]">·</span>
              <span className={product.stock > 0 ? 'font-semibold text-[#0B3D2E]' : 'font-semibold text-[#9E1B28]'}>
                {product.stock > 0 ? `${product.stock} available` : 'Out of stock'}
              </span>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#4B5D55]">
              {product.description}
            </p>

            {/* Hairline specification grid */}
            <div className="mt-5 grid grid-cols-2 gap-4 border-y border-dashed border-[#D6E1DB] py-4">
              <div className="flex items-start gap-2.5">
                <ThermometerSnowflake className="mt-0.5 h-4 w-4 shrink-0 text-[#0B3D2E]" strokeWidth={1.8} />
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.16em] text-[#4B5D55] uppercase">
                    Thermal Rating
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-[#0B3D2E]">
                    {product.warmthRating}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-[0.16em] text-[#4B5D55] uppercase">
                  Material
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#0B3D2E]">
                  {product.fabric}
                </p>
              </div>
            </div>

            {/* Size selector pills */}
            <div className="mt-5">
              <div className="mb-2.5 flex items-center justify-between text-[11px]">
                <span className="font-semibold tracking-[0.16em] text-[#4B5D55] uppercase">Select Size</span>
                <span className="font-mono font-semibold text-[#9E1B28]">{selectedSize}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const active = size === selectedSize;
                  return (
                    <motion.button
                      key={size}
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setSelectedSize(size)}
                      className={`min-h-[42px] min-w-[54px] cursor-pointer rounded-full border px-4 font-mono text-xs font-semibold transition-all ${
                        active
                          ? 'border-[#0B3D2E] bg-[#0B3D2E] text-white shadow-[0_6px_16px_-8px_rgba(11,61,46,0.65)]'
                          : 'border-[#D6E1DB] bg-[#FAFBF9] text-[#0B3D2E] hover:border-[#9E1B28]'
                      }`}
                    >
                      {size}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-7 flex flex-col gap-2.5">
            <div className="flex gap-2.5">
              <MagneticButton
                onClick={() => {
                  if (product.stock <= 0) return;
                  onAddToBag(product, selectedSize);
                  setAddedFeedback(true);
                  setTimeout(() => setAddedFeedback(false), 1600);
                }}
                className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#0B3D2E] bg-white px-6 text-xs font-semibold tracking-[0.12em] text-[#0B3D2E] uppercase transition-colors hover:bg-[#0B3D2E] hover:text-white"
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={1.8} />
                <span>
                  {product.stock <= 0
                    ? 'Out of Stock'
                    : addedFeedback
                      ? `Added (${selectedSize})`
                      : 'Add to Bag'}
                </span>
              </MagneticButton>

              <button
                type="button"
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                onClick={() => onToggleWishlist(product.id)}
                className={`flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                  isWishlisted
                    ? 'border-[#9E1B28] bg-[#9E1B28] text-white'
                    : 'border-[#D6E1DB] bg-white text-[#0B3D2E] hover:border-[#9E1B28] hover:text-[#9E1B28]'
                }`}
              >
                <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} strokeWidth={1.8} />
              </button>
            </div>

            <MagneticButton
              onClick={() => {
                if (product.stock <= 0) return;
                onOrderNow(product, selectedSize);
              }}
              className="btn-shimmer inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#9E1B28] px-6 text-xs font-semibold tracking-[0.14em] text-white uppercase shadow-[0_14px_30px_-12px_rgba(158,27,40,0.55)] transition-colors hover:bg-[#C22635]"
            >
              <span>Order Now</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </MagneticButton>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function ProductSpotlight({
  product,
  isWishlisted,
  onClose,
  onAddToBag,
  onOrderNow,
  onToggleWishlist,
}: ProductSpotlightProps) {
  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  return (
    <AnimatePresence>
      {product && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 pt-6 pb-10 sm:pt-12"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B3D2E]/58 backdrop-blur-md"
          />

          <ProductSpotlightContent
            key={product.id}
            product={product}
            isWishlisted={isWishlisted}
            onClose={onClose}
            onAddToBag={onAddToBag}
            onOrderNow={onOrderNow}
            onToggleWishlist={onToggleWishlist}
          />
        </div>
      )}
    </AnimatePresence>
  );
}
