import React, { useMemo, useState, useEffect } from 'react';
import { Sunrise, Moon, ArrowUpLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PRAYERS_LIST, AdhkarCategory } from '../types';
import { getTodayDateString } from '../utils/streak';
import { ADHKAR_CATEGORY_LIST } from '../data/adhkar';
import { useAdhkar } from '../hooks/useAdhkar';
import { PageTransition } from '../components/ui/MotionPrimitives';
import { QuickPrayerCard } from '../components/QuickPrayerCard';
import { PrayerTimesSection } from '../components/PrayerTimesSection';
import { IstighfarProgressCard } from '../components/IstighfarProgressCard';
import { WorshipProgressCard } from '../components/WorshipProgressCard';
import { loadFastingState } from '../storage/fastingState';
import { getSavedMushafPage } from './QuranPage';
import { DashboardStreak } from '../components/streak/StreakFeatures';

function getTimeBasedAdhkarCategory(): AdhkarCategory {
  const h = new Date().getHours();
  if (h >= 4 && h < 12) return 'morning';
  if (h >= 12 && h < 20) return 'evening';
  return 'sleep';
}

export const DashboardPage: React.FC = () => {
  const {
    counters,
    records,
    settings,
    setActiveTab,
    setIbadatSubTab,
    setAdhkarFocus,
    todayIstighfarCount,
    incrementIstighfar,
    recordQuickPrayer,
    istighfarData,
  } = useApp();

  const adhkar = useAdhkar();
  const [fastingState, setFastingState] = useState(loadFastingState);
  useEffect(() => {
    const refreshFasting = (event: StorageEvent) => {
      if (event.key === 'qada_fasting_state' || event.key === null) setFastingState(loadFastingState());
    };
    window.addEventListener('storage', refreshFasting);
    return () => window.removeEventListener('storage', refreshFasting);
  }, []);
  const activeAdhkarCategory = getTimeBasedAdhkarCategory();
  const activeAdhkarMeta = ADHKAR_CATEGORY_LIST.find(category => category.category === activeAdhkarCategory)!;
  const activeAdhkarProgress = adhkar.getCategoryProgress(activeAdhkarCategory);


  // A zero counter without the calculation inputs means this person has not
  // set up their prayer estimate yet. Send them to the profile calculator,
  // rather than opening an empty prayer tracker.
  const needsPrayerCalculation = useMemo(() => {
    if (!settings?.calculationMethod) return true;
    if (settings.calculationMethod === 'exact_period') {
      const period = settings.exactPeriod;
      return !period || (period.mode === 'dates'
        ? !period.startDate || !period.endDate
        : !(Number(period.amount) > 0));
    }
    return !(Number(settings.pubertyAge) > 0 && Number(settings.currentAge) > Number(settings.pubertyAge));
  }, [settings]);

  // Today's reading page in Mushaf
  const [lastReadPage, setLastReadPage] = useState(() => getSavedMushafPage());
  useEffect(() => {
    setLastReadPage(getSavedMushafPage());
  }, []);

  const today = getTodayDateString();
  const todayPrayersCount = useMemo(() => records.reduce(
    (sum, record) => record.date === today ? sum + record.total : sum, 0
  ), [records, today]);

  if (!counters) return null;

  const prayerKeys = PRAYERS_LIST.map(prayer => prayer.key);
  const totalRemaining = prayerKeys.reduce(
    (sum, key) => sum + (counters[key]?.remaining || 0),
    0
  );
  const totalCompleted = prayerKeys.reduce(
    (sum, key) => sum + (counters[key]?.completed || 0),
    0
  );
  const istighfarDailyGoal = istighfarData?.dailyTarget || 70;

  const needsEstimate = needsPrayerCalculation && totalCompleted + totalRemaining === 0;
  const openPrayerProgress = () => {
    if (needsEstimate) {
      window.location.assign('/profile?recalculate=1');
      return;
    }
    setIbadatSubTab('prayers');
    setActiveTab('ibadat');
  };

  return <PageTransition className="qada-dashboard qada-unified-dashboard">
    <DashboardStreak />
    <div className="bento-today">
      <div className="qada-day-opening">
        <div className="qada-guide-prayer-times" data-guide="prayer-times"><PrayerTimesSection /></div>
      </div>
      <section className="bento-shortcuts" aria-label="وردك اليوم">
        <button type="button" className="bento-link bento-book" onClick={() => setActiveTab('quran')} aria-label="متابعة ورد القرآن" data-companion-action="متابعة ورد القرآن">
          <img src="/bento/book.webp" alt="" />
          <strong>ورد القرآن</strong><span>متابعة من صفحة <bdi>{lastReadPage}</bdi></span>
          <ArrowUpLeft aria-hidden="true" />
        </button>
        <button type="button" className="bento-link bento-beads" onClick={() => { setAdhkarFocus(activeAdhkarCategory); setActiveTab('dhikr'); }} aria-label={`ابدأ ${activeAdhkarMeta.title}`}>
          <img src="/bento/beads.webp" alt="" />
          <strong>{activeAdhkarMeta.title}</strong><span>أنجزت <bdi>{activeAdhkarProgress.completed} / {activeAdhkarProgress.total}</bdi></span>
          <ArrowUpLeft aria-hidden="true" />
        </button>
        <button type="button" className="bento-link bento-dua" onClick={() => { setAdhkarFocus(null); setActiveTab('dhikr'); }}>
          <img src="/bento/lantern.webp" alt="" />
          <strong>أدعية النبي ﷺ</strong><span>افتح الأدعية</span>
        </button>
        <button type="button" className="bento-link bento-fast" onClick={() => { setIbadatSubTab('fasting'); setActiveTab('ibadat'); }}>
          <img src="/bento/moon.webp" alt="" />
          <strong>الصيام</strong><span>المتبقي <bdi>{fastingState.remainingDays}</bdi> يوم</span>
        </button>
      </section>
    </div>
    <QuickPrayerCard counters={counters} today={todayPrayersCount} needsEstimate={needsEstimate}
      onRecord={recordQuickPrayer} onOpen={openPrayerProgress} />
    <section className="qada-guide-progress qada-section-panel" data-guide="progress" aria-labelledby="worship-progress-heading">
      <div className="qada-section-heading"><h2 id="worship-progress-heading">رحلتك في العبادة</h2></div>
      <div className="qada-progress-overview">
        <WorshipProgressCard title="الصلوات" unit="صلاة" completed={totalCompleted} remaining={totalRemaining} icon={<Sunrise size={21} />} isSetupRequired={needsEstimate} onOpen={openPrayerProgress} />
        <WorshipProgressCard title="الصيام" unit="يوم" completed={fastingState.completedDays} remaining={fastingState.remainingDays} icon={<Moon size={21} />} onOpen={() => { setIbadatSubTab('fasting'); setActiveTab('ibadat'); }} />
        <IstighfarProgressCard count={todayIstighfarCount} dailyGoal={istighfarDailyGoal} personalTarget={istighfarData?.hasCompletedSetup ? istighfarData.historicalTotalTarget : undefined} remaining={istighfarData?.hasCompletedSetup ? istighfarData.historicalRemaining : undefined} onIncrement={() => incrementIstighfar()} />
      </div>
    </section>
    <p className="qada-wird-footnote">«وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ»</p>
  </PageTransition>;
};
