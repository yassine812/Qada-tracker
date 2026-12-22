import React from 'react';
import { Sunrise, Sun, Sunset, Moon, Settings2 } from 'lucide-react';
import { FeatureHelp } from './guide/FeatureHelp';
import type { CalculatedPrayers, PrayerSettings } from '../utils/prayerTimes';
import './prayerClockHero.css';

const icons = { fajr: Sunrise, sunrise: Sunrise, dhuhr: Sun, asr: Sun, maghrib: Sunset, isha: Moon };

export function PrayerClockHero({ data, settings, locating, onLocation }: {
  data: CalculatedPrayers; settings: PrayerSettings; locating: boolean; onLocation: () => void;
}) {
  return <section className="prayer-clock" dir="rtl" aria-label="أوقات الصلاة">
    <div className="prayer-horizon" data-next={data.nextPrayer?.id}>
      <img className="prayer-horizon-art" src="/bento/masjid.webp" alt="" fetchPriority="high" />
      <header className="prayer-horizon-head">
        <span><Moon size={14} aria-hidden="true" />{data.hijriDate}</span>
        <FeatureHelp topic="prayerTimes" />
      </header>
      <div className="prayer-horizon-countdown">
        <p>{data.nextPrayer?.id === 'sunrise' ? 'الشروق القادم' : 'الصلاة القادمة'}</p>
        <h2>{data.nextPrayer?.name || 'أوقات الصلاة'} <bdi>{data.nextPrayer?.formattedTime}</bdi></h2>
        <p>{data.nextPrayer?.id === 'sunrise' ? 'متبقٍ على الشروق' : 'متبقٍ على الأذان'}</p>
        <div className="prayer-horizon-time" dir="ltr">{data.timeRemaining}</div>
      </div>
      <footer className="prayer-horizon-foot">
        <button type="button" onClick={onLocation} aria-label={`الموقع وأوقات الصلاة، ${settings.cityName}`}>
          <Settings2 size={15} />{locating ? 'تحديد الموقع…' : settings.useGps ? 'ضبط الموقع' : settings.cityName}
        </button>
      </footer>
    </div>
    <div className="prayer-times-strip" aria-label="مواقيت اليوم">
      {data.prayers.map(prayer => {
        const Icon = icons[prayer.id];
        return <div key={prayer.id} className={`prayer-time-item ${prayer.isNext ? 'is-next' : ''}`} aria-current={prayer.isNext ? 'time' : undefined}>
          <Icon size={23} className={`prayer-icon-${prayer.id}`} strokeWidth={1.6} />
          <span>{prayer.name}</span><bdi>{prayer.formattedTime}</bdi>
          {prayer.isNext && <span className="prayer-next-dot" aria-label="القادمة" />}
        </div>;
      })}
    </div>
  </section>;
}
