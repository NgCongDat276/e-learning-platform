import { useCallback, useSyncExternalStore } from 'react';

const PHONE_MAX_WIDTH = 767;

/** True when the screen is at most `maxWidth` wide (phone-sized by default); reads the real width on first render, so there is no layout flash. */
export const useIsMobile = (maxWidth: number = PHONE_MAX_WIDTH): boolean => {
  const query = `(max-width: ${maxWidth}px)`;

  const subscribe = useCallback(
    (onChange: () => void) => {
      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener('change', onChange);
      return () => mediaQuery.removeEventListener('change', onChange);
    },
    [query],
  );
  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
};
