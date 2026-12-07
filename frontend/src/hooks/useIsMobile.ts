import { useSyncExternalStore } from 'react';

const MOBILE_QUERY = '(max-width: 767px)';

const subscribe = (onChange: () => void) => {
  const mediaQuery = window.matchMedia(MOBILE_QUERY);
  mediaQuery.addEventListener('change', onChange);
  return () => mediaQuery.removeEventListener('change', onChange);
};

const getSnapshot = () => window.matchMedia(MOBILE_QUERY).matches;

/** True on phone-sized screens; reads the real width on first render, so there is no layout flash. */
export const useIsMobile = (): boolean => useSyncExternalStore(subscribe, getSnapshot, () => false);
