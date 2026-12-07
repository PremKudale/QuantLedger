const inrFormatter2 = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrFormatter0 = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const numFormatterIN = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

/**
 * Format a numeric value as Indian Rupees (₹) with en-IN grouping.
 */
export function formatINR(value, { decimals = 2, showSign = false } = {}) {
  const num = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(num);
  const formatted = decimals === 0 ? inrFormatter0.format(abs) : inrFormatter2.format(abs);

  if (num < 0) return `-${formatted}`;
  if (showSign && num > 0) return `+${formatted}`;
  return formatted;
}

/**
 * Format a percentage value with optional explicit sign.
 */
export function formatPercent(value, { decimals = 2, showSign = true } = {}) {
  const num = Number.isFinite(value) ? value : 0;
  const fixed = Math.abs(num).toFixed(decimals);
  if (num < 0) return `-${fixed}%`;
  if (showSign && num > 0) return `+${fixed}%`;
  return `${fixed}%`;
}

/**
 * Compact Indian-unit currency formatter (K, L for Lakh, Cr for Crore).
 */
export function formatCompact(value, { showSign = false } = {}) {
  const num = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : showSign && num > 0 ? '+' : '';

  if (abs >= 1e7) {
    return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  }
  if (abs >= 1e5) {
    return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  }
  if (abs >= 1e3) {
    return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
  }
  return `${sign}₹${abs.toFixed(0)}`;
}

export function formatNumberIN(value, decimals = 2) {
  const num = Number.isFinite(value) ? value : 0;
  if (decimals === 0) {
    return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(num);
  }
  return numFormatterIN.format(num);
}
