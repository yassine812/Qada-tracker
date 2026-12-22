import { useRef, useState } from 'react';
import { Check, ChevronLeft, Moon, Plus, Sun, SunMedium, Sunrise, Sunset } from 'lucide-react';
import { PRAYERS_LIST, type PrayerCounters, type PrayerKey } from '../types';
import { formatNumber } from '../utils/formatters';

const icons = { fajr: Sunrise, dhuhr: Sun, asr: SunMedium, maghrib: Sunset, isha: Moon };

interface Props {
  counters: PrayerCounters;
  today: number;
  needsEstimate: boolean;
  onOpen: () => void;
  onRecord: (key: PrayerKey, count: number) => Promise<boolean>;
}

export function QuickPrayerCard({ counters, today, needsEstimate, onOpen, onRecord }: Props) {
  const recording = useRef(false);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ key: PrayerKey; count: number } | null>(null);
  const hasRemaining = PRAYERS_LIST.some(({ key }) => counters[key]?.remaining > 0);

  async function record(key: PrayerKey) {
    if (recording.current || !(counters[key]?.remaining > 0)) return;
    recording.current = true;
    setBusy(true);
    try {
      if (await onRecord(key, 1)) {
        setReceipt(previous => ({ key, count: (previous?.count ?? 0) + 1 }));
      }
    } finally {
      recording.current = false;
      setBusy(false);
    }
  }

  return <section className="qada-section-panel quick-log" aria-labelledby="quick-log-title">
    <header className="quick-log-header">
      <div><h2 id="quick-log-title">تسجيل صلاة قضاء</h2>
        <p>{hasRemaining ? 'اضغط على الصلاة التي قضيتها لتسجيلها.' : needsEstimate ? 'قدّر الصلوات التي فاتتك لتبدأ التسجيل.' : 'أتممت قضاء كل الصلوات المسجّلة.'}</p>
      </div>
      <span className="quick-log-today"><Check size={15} aria-hidden="true" />اليوم <bdi>{formatNumber(today)}</bdi></span>
    </header>
    {hasRemaining && <div className="quick-log-prayers">
      {PRAYERS_LIST.map(({ key, arabicName }) => {
        const Icon = icons[key];
        const remaining = counters[key]?.remaining ?? 0;
        const updated = receipt?.key === key;
        return <button type="button" key={key} disabled={!remaining || busy}
          className="quick-log-prayer" aria-label={`تسجيل صلاة ${arabicName}، المتبقي ${formatNumber(remaining)}`}
          onClick={() => void record(key)}>
          <span key={updated ? receipt.count : 'idle'} className={`quick-log-icon${updated ? ' is-recorded' : ''}`}>
            <Icon size={21} aria-hidden="true" /><i>{remaining ? <Plus size={10} /> : <Check size={10} />}</i>
          </span>
          <strong>{arabicName}</strong><bdi>{formatNumber(remaining)}</bdi>
        </button>;
      })}
    </div>}
    <button type="button" className="quick-log-link" onClick={onOpen}>
      {needsEstimate && !hasRemaining ? 'احسب صلواتي الفائتة' : 'فتح سجلّ الصلوات'}<ChevronLeft size={16} aria-hidden="true" />
    </button>
  </section>;
}
