import React from 'react';

const INK = 'var(--c-text-muted)';
const LIME = 'var(--c-lime)';

type Kind = 'code' | 'braces' | 'pencil' | 'star' | 'squiggle' | 'ring' | 'plus' | 'bulb' | 'dots';

const SHAPES: Record<Kind, React.ReactNode> = {
  code: <path d="M20 14 6 32l14 18M44 14l14 18-14 18M37 10 27 54" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
  braces: <path d="M24 8c-8 0-8 6-8 12s0 10-8 12c8 2 8 6 8 12s0 12 8 12M40 8c8 0 8 6 8 12s0 10 8 12c-8 2-8 6-8 12s0 12-8 12" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
  pencil: (
    <g strokeWidth="3.5" strokeLinejoin="round" stroke={INK}>
      <path d="M12 52 14 40 42 12l10 10L24 50z" fill={LIME} />
      <path d="M38 16l10 10M12 52l12-2-10-10z" fill="none" />
    </g>
  ),
  star: <path d="M32 6c3 14 8 20 22 26-14 6-19 12-22 26-3-14-8-20-22-26 14-6 19-12 22-26z" fill={LIME} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />,
  squiggle: <path d="M6 36c8-16 14-16 20 0s12 16 20 0 8-8 12-4" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />,
  ring: <circle cx="32" cy="32" r="18" fill="none" stroke={INK} strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />,
  plus: <path d="M32 12v40M12 32h40" stroke={INK} strokeWidth="5" strokeLinecap="round" />,
  bulb: (
    <g stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 40c-6-4-8-9-8-14a18 18 0 0 1 36 0c0 5-2 10-8 14v6H22z" fill={LIME} />
      <path d="M24 54h16M27 60h10" fill="none" />
    </g>
  ),
  dots: (
    <g fill={INK}>
      {[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={14 + c * 18} cy={14 + r * 18} r="3" />))}
    </g>
  ),
};

interface Doodle {
  kind: Kind;
  top: string;
  side: 'left' | 'right';
  offset: string;
  size: number;
  duration: number;
  delay: number;
  rotate: number;
  mobile?: boolean;
}

// Kept near the page edges so they never sit under the text
const DOODLES: Doodle[] = [
  { kind: 'code', top: '7%', side: 'left', offset: '2%', size: 64, duration: 14, delay: 0, rotate: -8 },
  { kind: 'star', top: '4%', side: 'right', offset: '3%', size: 52, duration: 18, delay: 1.5, rotate: 10 },
  { kind: 'squiggle', top: '34%', side: 'right', offset: '1%', size: 84, duration: 16, delay: 0.5, rotate: 6 },
  { kind: 'pencil', top: '30%', side: 'left', offset: '1%', size: 70, duration: 19, delay: 2, rotate: 14, mobile: true },
  { kind: 'ring', top: '48%', side: 'left', offset: '4%', size: 56, duration: 13, delay: 1, rotate: 0 },
  { kind: 'bulb', top: '56%', side: 'right', offset: '3%', size: 64, duration: 16, delay: 3, rotate: -6, mobile: true },
  { kind: 'braces', top: '70%', side: 'left', offset: '2%', size: 60, duration: 18, delay: 0.8, rotate: 8 },
  { kind: 'plus', top: '78%', side: 'right', offset: '6%', size: 36, duration: 11, delay: 2.4, rotate: 12 },
  { kind: 'dots', top: '88%', side: 'left', offset: '5%', size: 58, duration: 19, delay: 1.2, rotate: 0 },
  { kind: 'star', top: '92%', side: 'right', offset: '2%', size: 44, duration: 14, delay: 0.3, rotate: -12 },
];

/** Decorative, slowly drifting doodles behind the landing page. Purely visual. */
export const HomeBackdrop: React.FC = () => (
  <div className="home-backdrop" aria-hidden>
    <span className="blob blob-lime" />
    <span className="blob blob-peach" />
    <span className="blob blob-sky" />
    {DOODLES.map((d, i) => (
      <svg
        key={i}
        viewBox="0 0 64 64"
        className={d.mobile ? 'doodle' : 'doodle doodle-desktop'}
        style={
          {
            top: d.top,
            [d.side]: d.offset,
            width: d.size,
            height: d.size,
            '--dur': `${d.duration}s`,
            '--delay': `-${d.delay}s`,
            '--rot': `${d.rotate}deg`,
          } as React.CSSProperties
        }
      >
        {SHAPES[d.kind]}
      </svg>
    ))}
  </div>
);
