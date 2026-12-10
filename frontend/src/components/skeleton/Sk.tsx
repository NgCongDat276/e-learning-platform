import React from 'react';

interface SkProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  style?: React.CSSProperties;
}

/** One shimmering placeholder block. Build loading layouts from these so they match the real page. */
export const Sk: React.FC<SkProps> = ({ width = '100%', height = 14, radius = 6, style }) => (
  <span className="sk" style={{ width, height, borderRadius: radius, ...style }} />
);
