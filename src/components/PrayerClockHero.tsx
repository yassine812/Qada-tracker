import { Sunrise, Sun, Sunset, Moon, MoonStar, CloudSun, MapPin, CalendarDays } from 'lucide-react';
import { FeatureHelp } from './guide/FeatureHelp';
import type { CalculatedPrayers, PrayerSettings } from '../utils/prayerTimes';
import './prayerClockHero.css';

const icons = { fajr: MoonStar, sunrise: Sunrise, dhuhr: Sun, asr: CloudSun, maghrib: Sunset, isha: Moon };

export function PrayerClockHero({ data, settings, locating, onLocation }: {
  data: CalculatedPrayers; settings: PrayerSettings; locating: boolean; onLocation: () => void;
}) {
  const { nextPrayer, prayers } = data;
  const isSunrise = nextPrayer?.id === 'sunrise';
  const isTomorrow = nextPrayer?.id === 'fajr' && !prayers.some(prayer => prayer.isNext);
  return <section className="prayer-clock" dir="rtl" aria-label="أوقات الصلاة">
    <div className="prayer-horizon" data-next={nextPrayer?.id}>
      <img className="prayer-horizon-art" src="/bento/masjid.webp" alt="" fetchPriority="high" />
      <header className="prayer-horizon-head">
        <span><CalendarDays size={15} aria-hidden="true" />{data.hijriDate}</span>
        <FeatureHelp topic="prayerTimes" />
      </header>
      <div className="prayer-horizon-countdown">
        <p>{isSunrise ? 'الشروق القادم' : 'الصلاة القادمة'}{isTomorrow && ' · غدًا'}</p>
        <h2>{nextPrayer?.name || 'أوقات الصلاة'} {nextPrayer && <time dir="ltr">{nextPrayer.formattedTime}</time>}</h2>
        {nextPrayer && <>
          <p>{isSunrise ? 'متبقٍ على الشروق' : 'متبقٍ على الأذان'}</p>
          <div className="prayer-horizon-time" role="timer" dir="ltr">{data.timeRemaining}</div>
        </>}
      </div>
      <footer className="prayer-horizon-foot">
        <button type="button" onClick={onLocation} aria-label={`الموقع وأوقات الصلاة، ${settings.cityName}`}>
          <MapPin size={15} aria-hidden="true" />{locating ? 'تحديد الموقع…' : settings.useGps ? 'ضبط الموقع' : settings.cityName}
        </button>
      </footer>
    </div>
    <ol className="prayer-times-strip" aria-label="مواقيت اليوم بتوقيت جهازك">
      {prayers.map(prayer => {
        const Icon = icons[prayer.id];
        return <li key={prayer.id} className={`prayer-time-item ${prayer.isNext ? 'is-next' : ''}`} aria-current={prayer.isNext ? 'time' : undefined}>
          <Icon aria-hidden="true" size={23} className={`prayer-icon-${prayer.id}`} strokeWidth={1.6} />
          <span>{prayer.name}</span><time dir="ltr">{prayer.formattedTime}</time>
          {prayer.isNext && <span className="prayer-next-dot" aria-label="القادمة" />}
        </li>;
      })}
    </ol>
  </section>;
}
