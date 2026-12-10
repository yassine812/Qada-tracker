import { CalendarDays, ChevronDown, Clock3, CloudSun, MapPin, Moon, MoonStar, Sun, Sunrise, Sunset } from 'lucide-react';
import { FeatureHelp } from './guide/FeatureHelp';
import type { CalculatedPrayers, PrayerSettings } from '../utils/prayerTimes';
import './prayerClockHero.css';

const icons = { fajr: MoonStar, sunrise: Sunrise, dhuhr: Sun, asr: CloudSun, maghrib: Sunset, isha: Moon };

export function PrayerClockHero({ data, settings, locating, onLocation }: {
  data: CalculatedPrayers;
  settings: PrayerSettings;
  locating: boolean;
  onLocation: () => void;
}) {
  const { nextPrayer, prayers } = data;
  const isSunrise = nextPrayer?.id === 'sunrise';
  const isTomorrow = nextPrayer?.id === 'fajr' && !prayers.some(prayer => prayer.isNext);

  return (
    <section className="prayer-clock" dir="rtl" aria-label="مواقيت الصلاة">
      <div className="prayer-clock-layout">
        <div className="prayer-hero">
          <span className="prayer-hijri"><CalendarDays size={15} aria-hidden="true" />{data.hijriDate}</span>
          <div className="prayer-hero-details">
            <p className="prayer-upcoming">{isSunrise ? 'الشروق القادم' : 'الصلاة القادمة'}{isTomorrow && ' · غدًا'}</p>
            <div className="prayer-event">
              <h2>{nextPrayer?.name ?? 'مواقيت الصلاة'}</h2>
              {nextPrayer && <time dir="ltr">{nextPrayer.formattedTime}</time>}
            </div>
            {nextPrayer && (
              <p className="prayer-until">
                <Clock3 size={15} aria-hidden="true" />
                <span>{isSunrise ? 'باقٍ على الشروق' : 'باقٍ على الأذان'}</span>
                <span role="timer" dir="ltr">{data.timeRemaining}</span>
              </p>
            )}
          </div>
        </div>

        <div className="prayer-schedule">
          <div className="prayer-schedule-header">
            <div className="prayer-schedule-title">
              <div>
                <h3>مواقيت اليوم</h3>
                <p>بتوقيت جهازك</p>
              </div>
              <FeatureHelp topic="prayerTimes" />
            </div>
            <button type="button" className="prayer-city" onClick={onLocation}
              aria-label={`تغيير موقع أوقات الصلاة، ${settings.cityName}`}>
              <MapPin size={15} aria-hidden="true" />
              <span>{locating ? 'تحديد الموقع…' : settings.cityName}</span>
              <ChevronDown size={13} aria-hidden="true" />
            </button>
          </div>
          <ol className="prayer-schedule-times" aria-label="مواقيت اليوم">
            {prayers.map(prayer => {
              const Icon = icons[prayer.id];
              return (
                <li key={prayer.id} aria-current={prayer.isNext ? 'time' : undefined}>
                  <span className="prayer-marker"><Icon size={16} strokeWidth={1.65} aria-hidden="true" /></span>
                  <span className="prayer-name">{prayer.name}</span>
                  <time dir="ltr">{prayer.formattedTime}</time>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
