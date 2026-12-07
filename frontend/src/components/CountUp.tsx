import React, { useEffect, useRef, useState } from 'react';
import { getNumberLocale } from '../i18n';

const DURATION_MS = 1000;

const hiddenVisually: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
};

/** Counts from 0 to `value` once it scrolls into view; shows the final value straight away under reduced motion. */
export const CountUp: React.FC<{ value: number }> = ({ value }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);
  const [current, setCurrent] = useState(0);
  const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined';

  useEffect(() => {
    const node = ref.current;
    if (instant || !node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        observer.disconnect();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [instant]);

  useEffect(() => {
    if (instant || !inView) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / DURATION_MS, 1);
      setCurrent(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, inView, instant]);

  const shown = instant ? value : current;
  return (
    <span ref={ref}>
      <span aria-hidden="true">{shown.toLocaleString(getNumberLocale())}</span>
      <span style={hiddenVisually}>{value.toLocaleString(getNumberLocale())}</span>
    </span>
  );
};
