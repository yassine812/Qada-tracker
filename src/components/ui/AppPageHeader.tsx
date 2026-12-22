import React from 'react';
import { Sunrise, MoonStar, Leaf, SlidersHorizontal } from 'lucide-react';
import './appPageHeader.css';

export function AppPageHeader({ eyebrow, title, description, date, symbol = 'leaf', guide, artwork }: { eyebrow: string; title: React.ReactNode; description?: string; date?: string; symbol?: 'sunrise' | 'moon' | 'leaf' | 'settings'; guide?: string; artwork?: 'masjid' | 'moon' | 'coins' }) {
  const Icon = { sunrise: Sunrise, moon: MoonStar, leaf: Leaf, settings: SlidersHorizontal }[symbol];
  return <header className="qada-page-heading qada-page-banner" data-guide={guide}>
    <img className="bento-banner-art" src={`/bento/${artwork ?? (symbol === 'settings' ? 'lantern' : 'masjid')}.webp`} alt="" />
    <div className="qada-page-banner-content">
      <div className="qada-page-meta"><span className="qada-page-emblem" aria-hidden="true"><Icon size={19} strokeWidth={1.6} /></span><span className="qada-section-kicker">{eyebrow}</span>{date && <span className="qada-page-date">{date}</span>}</div>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  </header>;
}
