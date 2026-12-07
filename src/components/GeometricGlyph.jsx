import React from 'react';

/**
 * Minimal dot-matrix geometric glyphs inspired by architectural grid iconography.
 */
export function GeometricGlyph({ variant = 'grid', className = 'w-9 h-9 text-[#181615]' }) {
  if (variant === 'radial') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <line x1="18" y1="5" x2="18" y2="31" stroke="currentColor" strokeWidth="1.3" />
        <line x1="5" y1="18" x2="31" y2="18" stroke="currentColor" strokeWidth="1.3" />
        <line x1="8" y1="8" x2="28" y2="28" stroke="currentColor" strokeWidth="1.3" />
        <line x1="28" y1="8" x2="8" y2="28" stroke="currentColor" strokeWidth="1.3" />
        {[
          [18, 5], [18, 31], [5, 18], [31, 18],
          [8, 8], [28, 28], [28, 8], [8, 28], [18, 18],
        ].map(([cx, cy], idx) => (
          <rect key={idx} x={cx - 2} y={cy - 2} width="4" height="4" rx="0.8" fill="currentColor" />
        ))}
      </svg>
    );
  }

  if (variant === 'serpentine') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <path
          d="M8 9 H28 V18 H8 V27 H28"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {[
          [8, 9], [18, 9], [28, 9],
          [8, 18], [18, 18], [28, 18],
          [8, 27], [18, 27], [28, 27],
        ].map(([cx, cy], idx) => (
          <rect key={idx} x={cx - 2} y={cy - 2} width="4" height="4" rx="0.8" fill="currentColor" />
        ))}
      </svg>
    );
  }

  if (variant === 'diamond') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <path
          d="M18 5 L31 18 L18 31 L5 18 Z M11.5 11.5 L24.5 24.5 M24.5 11.5 L11.5 24.5"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        {[
          [18, 5], [31, 18], [18, 31], [5, 18],
          [11.5, 11.5], [24.5, 11.5], [11.5, 24.5], [24.5, 24.5], [18, 18],
        ].map(([cx, cy], idx) => (
          <rect key={idx} x={cx - 1.9} y={cy - 1.9} width="3.8" height="3.8" rx="0.8" fill="currentColor" />
        ))}
      </svg>
    );
  }

  // Default: architectural step-grid
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 14 H28 M8 21 H28 M8 28 H20 M14 7 H28 M14 7 V28 M21 7 V28 M28 7 V21 M8 14 V28"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      {[
        [14, 7], [21, 7], [28, 7],
        [8, 14], [14, 14], [21, 14], [28, 14],
        [8, 21], [14, 21], [21, 21], [28, 21],
        [8, 28], [14, 28],
      ].map(([cx, cy], idx) => (
        <rect key={idx} x={cx - 1.8} y={cy - 1.8} width="3.6" height="3.6" rx="0.7" fill="currentColor" />
      ))}
    </svg>
  );
}
