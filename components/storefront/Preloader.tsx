'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface PreloaderProps {
  onComplete: () => void;
  skip?: boolean;
}

const BRAND_LETTERS = 'SB Outfit'.split('');

export function Preloader({ onComplete, skip = false }: PreloaderProps) {
  const [visible, setVisible] = useState(!skip);
  const [progress, setProgress] = useState(skip ? 100 : 0);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    if (skip) {
      onComplete();
      return;
    }

    const totalMs = 2250;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / totalMs);
      const eased = 1 - Math.pow(1 - ratio, 2.4);
      setProgress(Math.round(eased * 100));
      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    const openTimer = setTimeout(() => {
      setOpening(true);
    }, 2350);

    const doneTimer = setTimeout(() => {
      setVisible(false);
      onComplete();
    }, 3250);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(openTimer);
      clearTimeout(doneTimer);
    };
  }, [skip, onComplete]);

  if (skip) return null;

  return (
    <AnimatePresence>
      {visible && (
        <div
          aria-label="Loading SBOutfit Hasilpur"
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden"
        >
          {/* Upper & lower deep emerald velvet curtains parting with crisp crimson-white trim */}
          <motion.div
            initial={{ y: '0%' }}
            animate={opening ? { y: '-102%' } : { y: '0%' }}
            transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
            className={`absolute inset-x-0 top-0 h-[50.5%] border-b-2 bg-[#0B3D2E] transition-colors duration-300 ${
              opening ? 'border-[#C22635]' : 'border-transparent'
            }`}
          />
          <motion.div
            initial={{ y: '0%' }}
            animate={opening ? { y: '102%' } : { y: '0%' }}
            transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
            className={`absolute inset-x-0 bottom-0 h-[50.5%] border-t-2 bg-[#0B3D2E] transition-colors duration-300 ${
              opening ? 'border-white' : 'border-transparent'
            }`}
          />

          {/* Soft white-crimson radial glow when curtains split */}
          <motion.div
            initial={{ opacity: 0.14, scale: 1 }}
            animate={
              opening
                ? { opacity: [0.14, 0.48, 0], scale: [1, 1.4, 1.75] }
                : { opacity: 0.18, scale: 1 }
            }
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.45)_0%,rgba(194,38,53,0.22)_42%,transparent_72%)]"
          />

          {/* Center Couture Monogram Stage */}
          <motion.div
            initial={{ opacity: 1, scale: 1 }}
            animate={opening ? { opacity: 0, scale: 1.08, y: -12 } : { opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center px-6 text-center"
          >
            {/* Rotating white & crimson atelier compass seal */}
            <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
              <div
                className="animate-couture-spin absolute inset-0 rounded-full opacity-95"
                style={{
                  background:
                    'conic-gradient(from 0deg, rgba(255,255,255,0.2) 0deg, rgba(255,255,255,1) 85deg, rgba(194,38,53,0.95) 180deg, rgba(255,255,255,0.25) 280deg, rgba(255,255,255,0.2) 360deg)',
                  WebkitMask:
                    'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px))',
                  mask: 'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px))',
                }}
              />
              <motion.div
                initial={{ scale: 0.92, opacity: 1 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="flex h-[82px] w-[82px] items-center justify-center rounded-full border border-white/35 bg-[#082B20] shadow-[0_0_40px_rgba(255,255,255,0.16)] sm:h-24 sm:w-24"
              >
                <span className="font-display text-3xl font-medium italic tracking-tight text-white sm:text-4xl">
                  SB
                </span>
              </motion.div>
            </div>

            {/* Staggered serif wordmark */}
            <div className="mt-7 flex items-center justify-center py-1">
              {BRAND_LETTERS.map((char, idx) => (
                <motion.span
                  key={`${char}-${idx}`}
                  initial={{ y: 0, opacity: 1 }}
                  animate={{ y: [6, 0], opacity: [0.88, 1] }}
                  transition={{
                    duration: 0.7,
                    delay: idx * 0.04,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`font-display text-4xl font-light leading-none tracking-[0.06em] text-white sm:text-6xl ${
                    char === ' ' ? 'mx-2 sm:mx-3' : ''
                  }`}
                >
                  {char}
                </motion.span>
              ))}
            </div>

            {/* Tracking-in subtitle in crimson-accent pill line */}
            <motion.p
              initial={{ opacity: 0.92, letterSpacing: '0.52em' }}
              animate={{ opacity: 1, letterSpacing: '0.42em' }}
              transition={{ duration: 0.95, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mt-3 pl-[0.42em] font-sans text-[10px] font-semibold text-[#F4B8BE] uppercase sm:text-[11px]"
            >
              Hasilpur Atelier
            </motion.p>

            {/* Symmetric white/crimson hairline progress meter */}
            <div className="mt-8 flex w-56 flex-col items-center sm:w-72">
              <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-white/18">
                <div
                  className="mx-auto h-full origin-center bg-gradient-to-r from-[#C22635] via-white to-[#C22635] transition-[width] duration-75 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-3.5 flex w-full items-center justify-between font-mono text-[10px] tracking-[0.22em] text-white/75">
                <span>WINTER &apos;26</span>
                <span className="font-display text-base italic tracking-normal tabular-nums text-white">
                  {String(progress).padStart(2, '0')}%
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
