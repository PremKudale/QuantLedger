import React, { useMemo } from 'react';

export const Sparkline = React.memo(function Sparkline({
  data = [],
  positive = true,
  width = 100,
  height = 32,
  className = '',
}) {
  const strokeColor = positive ? '#0F9D58' : '#E11D48';
  const gradId = useMemo(
    () => `spark-${positive ? 'up' : 'dn'}-${Math.random().toString(36).slice(2, 8)}`,
    [positive],
  );

  const { linePoints, areaPoints } = useMemo(() => {
    if (!data || data.length < 2) return { linePoints: '', areaPoints: '' };
    const values = data.map((d) => (typeof d === 'number' ? d : d.price ?? d.value ?? 0));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const padY = 3;
    const usableH = height - padY * 2;

    const coords = values.map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = padY + usableH - ((v - min) / range) * usableH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const line = coords.join(' ');
    const area = `0,${height} ${line} ${width},${height}`;
    return { linePoints: line, areaPoints: area };
  }, [data, width, height]);

  if (!linePoints) {
    return <div style={{ width, height }} className={className} />;
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`overflow-visible ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.18" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradId})`} />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={linePoints}
      />
    </svg>
  );
});
