'use client';

import { useState } from 'react';
import { sanitizeUrl } from '@/lib/commerce';
import type { Product } from '@/lib/types';

interface ProductVisualProps {
  product: Pick<Product, 'name' | 'image' | 'imageFilter' | 'visualType' | 'colorHex' | 'colorName'>;
  className?: string;
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (product.visualType === 'editorial-knit') {
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F4F8F6] to-[#E3ECE7] ${className}`}
      >
        <svg
          viewBox="0 0 260 280"
          className="h-[78%] w-[78%] -translate-y-2 drop-shadow-[0_20px_24px_rgba(11,61,46,0.18)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="knitBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#EBF1EE" />
              <stop offset="100%" stopColor="#CFDCD5" />
            </linearGradient>
          </defs>
          <path
            d="M84 44 C105 64 155 64 176 44 L218 72 L240 162 L206 172 L188 112 L188 232 L72 232 L72 112 L54 172 L20 162 L42 72 Z"
            fill="url(#knitBody)"
            stroke="rgba(11,61,46,0.14)"
            strokeWidth="1.5"
          />
          <path
            d="M92 46 C112 68 148 68 168 46"
            fill="none"
            stroke="rgba(11,61,46,0.22)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          {[96, 114, 132, 150, 168].map((x) => (
            <line
              key={x}
              x1={x}
              y1="72"
              x2={x}
              y2="220"
              stroke="rgba(11,61,46,0.1)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          ))}
          <rect x="72" y="216" width="116" height="16" rx="3" fill="#0B3D2E" />
        </svg>
        <span className="absolute bottom-3 left-3 max-w-[65%] truncate text-[8.5px] font-semibold tracking-[0.18em] text-[#0B3D2E]/80 uppercase sm:left-1/2 sm:max-w-none sm:-translate-x-1/2 sm:text-[9px] sm:tracking-[0.22em]">
          Merino Rib Knit
        </span>
      </div>
    );
  }

  if (product.visualType === 'editorial-beanie') {
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F4F8F6] to-[#E3ECE7] ${className}`}
      >
        <svg
          viewBox="0 0 240 240"
          className="h-[72%] w-[72%] -translate-y-2 drop-shadow-[0_22px_26px_rgba(11,61,46,0.26)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="beanieGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#135A44" />
              <stop offset="100%" stopColor="#07271D" />
            </linearGradient>
          </defs>
          <path d="M44 148 C44 64 196 64 196 148 Z" fill="url(#beanieGrad)" />
          {[70, 90, 110, 130, 150, 170].map((x) => (
            <path
              key={x}
              d={`M${x} 145 Q${x + (120 - x) * 0.16} 90 120 72`}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="2"
            />
          ))}
          <rect x="38" y="138" width="164" height="44" rx="14" fill="#0B3D2E" />
          {[56, 72, 88, 104, 120, 136, 152, 168, 184].map((x) => (
            <line
              key={x}
              x1={x}
              y1="142"
              x2={x}
              y2="178"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="1.8"
            />
          ))}
          <rect x="104" y="149" width="32" height="20" rx="4" fill="#9E1B28" />
          <text
            x="120"
            y="163"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="700"
            letterSpacing="1.2"
          >
            SB
          </text>
        </svg>
        <span className="absolute bottom-3 left-3 max-w-[65%] truncate text-[8.5px] font-semibold tracking-[0.18em] text-[#0B3D2E]/80 uppercase sm:left-1/2 sm:max-w-none sm:-translate-x-1/2 sm:text-[9px] sm:tracking-[0.22em]">
          Wool Blend Capsule
        </span>
      </div>
    );
  }

  const safeSrc = sanitizeUrl(product.image, '/images/product-cloud-puffer.jpg');

  if (imgError) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F4F8F6] to-[#E3ECE7] p-4 text-center ${className}`}
      >
        <div
          className="h-10 w-10 rounded-full border border-[#0B3D2E]/20"
          style={{ backgroundColor: product.colorHex || '#0B3D2E' }}
        />
        <span className="font-display text-lg font-medium text-[#0B3D2E]">{product.name}</span>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden bg-[#EEF4F1] ${className}`}>
      <img
        src={safeSrc}
        alt={`${product.name} in ${product.colorName}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        style={product.imageFilter ? { filter: product.imageFilter } : undefined}
        className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
      />
    </div>
  );
}
