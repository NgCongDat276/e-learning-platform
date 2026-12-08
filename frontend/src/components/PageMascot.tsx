import React from 'react';

interface PageMascotProps {
  /** wave = default, happy = celebrating */
  mood?: 'wave' | 'happy';
  /** inside = beside the title of a banner, peek = leaning over the top edge of a card */
  placement?: 'inside' | 'peek';
}

const SRC = { wave: '/home-art/mascot.webp', happy: '/home-art/mascotHappy.webp' };

/** The fox from the home page, a small sticker in the corner of a page header. Decorative only. */
export const PageMascot: React.FC<PageMascotProps> = ({ mood = 'wave', placement = 'inside' }) => (
  <img className={`page-mascot page-mascot-${placement}`} src={SRC[mood]} alt="" width={92} height={92} />
);
