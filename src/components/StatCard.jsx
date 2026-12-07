import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { formatINR } from '../utils/format';
import { GeometricGlyph } from './GeometricGlyph';

const PASTEL_STYLES = {
  butter: 'bg-[#FFF6CC] border-[#F2E49D]',
  sky: 'bg-[#E0ECFF] border-[#C9DDFB]',
  peach: 'bg-[#FFE9DB] border-[#F8D2BA]',
  blush: 'bg-[#F7EBF3] border-[#EAD3E3]',
};

export function StatCard({
  title,
  value,
  subtitle,
  badge,
  glyph = 'grid',
  tone = 'butter',
  delay = 0,
}) {
  const [displayVal, setDisplayVal] = useState(value);
  const prevRef = useRef(0);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayVal(value);
      prevRef.current = value;
      hasMountedRef.current = true;
      return;
    }

    const startVal = hasMountedRef.current ? prevRef.current : 0;
    const duration = hasMountedRef.current ? 350 : 750;
    hasMountedRef.current = true;
    const startTime = performance.now();
    let frameId;

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayVal(startVal + (value - startVal) * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        prevRef.current = value;
      }
    }

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay, ease: 'easeOut' }}
      className={`rounded-3xl p-6 border transition-transform hover:-translate-y-0.5 ${
        PASTEL_STYLES[tone] ?? PASTEL_STYLES.butter
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <GeometricGlyph variant={glyph} className="w-8 h-8 text-[#181615]" />
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#181615]/65">
          {title}
        </span>
      </div>

      <div className="mt-5 font-display text-2xl sm:text-[28px] font-semibold tracking-tight text-[#181615] tabular-nums">
        {formatINR(displayVal)}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 min-h-[22px]">
        {badge ? <div>{badge}</div> : <span />}
        {subtitle && (
          <span className="text-xs text-[#181615]/65 tabular-nums">{subtitle}</span>
        )}
      </div>
    </motion.div>
  );
}
