import React from 'react';

export type IconTileTone = 'neutral' | 'lime' | 'success' | 'info' | 'warning' | 'purple' | 'danger';

interface IconTileProps {
  icon: React.ReactNode;
  tone?: IconTileTone;
  size?: number;
}

const TONES: Record<IconTileTone, { bg: string; border: string; color: string }> = {
  neutral: { bg: 'var(--c-surface-sunken)', border: 'var(--c-border)', color: 'var(--c-text-muted)' },
  lime: { bg: 'var(--c-lime)', border: 'var(--c-ink-fixed)', color: 'var(--c-ink-fixed)' },
  success: { bg: 'var(--c-success-bg)', border: 'var(--c-success-border)', color: 'var(--c-success-text)' },
  info: { bg: 'var(--c-info-bg)', border: 'var(--c-info-border)', color: 'var(--c-info-text)' },
  warning: { bg: 'var(--c-warning-bg)', border: 'var(--c-warning-border)', color: 'var(--c-warning-text)' },
  purple: { bg: 'var(--c-purple-bg)', border: 'var(--c-purple-border)', color: 'var(--c-purple-text)' },
  danger: { bg: 'var(--c-danger-bg)', border: 'var(--c-danger-border)', color: 'var(--c-danger-text)' },
};

/** Rounded square that holds an icon, colored by tone. */
export const IconTile: React.FC<IconTileProps> = ({ icon, tone = 'neutral', size = 40 }) => {
  const { bg, border, color } = TONES[tone];
  return (
    <span
      aria-hidden
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        width: size,
        height: size,
        fontSize: Math.round(size * 0.5),
        borderRadius: 8,
        backgroundColor: bg,
        border: `1px solid ${border}`,
        color,
      }}
    >
      {icon}
    </span>
  );
};
