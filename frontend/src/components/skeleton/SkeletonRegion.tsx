import React from 'react';
import { useTranslation } from 'react-i18next';

interface SkeletonRegionProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/** Wraps a loading layout so screen readers hear "Loading" instead of a pile of empty blocks. */
export const SkeletonRegion: React.FC<SkeletonRegionProps> = ({ children, style }) => {
  const { t } = useTranslation('common');
  return (
    <div role="status" aria-busy="true" aria-label={t('loading')} style={style}>
      {children}
    </div>
  );
};
