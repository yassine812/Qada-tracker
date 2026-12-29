import { FeatureHelp } from '../components/guide/FeatureHelp';
import { PrayerDailyPlan, DailyPlanSummary } from '../components/PrayerDailyPlan';
import { normalizeQadaPlan } from '../utils/qadaPlan';
import { getTodayDateString } from '../utils/streak';
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { FASTING_CHANGED, loadFastingState, type FastingState, type FastingRecord } from '../storage/fastingState';
import { encourageProgress } from '../services/companionFeedback';
import { useStreak } from '../context/StreakContext';
import {
  Plus, Minus, Sunrise, Sun, SunMedium, Sunset, Moon,
  Check, Info, X, History, PencilLine, Calculator, BookOpen,
  Wallet, Coins, BriefcaseBusiness, ReceiptText,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import {
  PRAYERS_LIST,
  PrayerKey,
  DEFAULT_ZAKAT_CONFIG,
  DEFAULT_ZAKAT_ASSETS,
  ZakatAssets,
  ZakatSavedState,
} from '../types';
import { formatNumber, parseCurrencyInput, toWesternDigits } from '../utils/formatters';
import { getZakatState, saveZakatState } from '../storage/indexedDb';
import { PageTransition, AnimatedNumber, TactileButton } from '../components/ui/MotionPrimitives';

const prayerIcons: Record<PrayerKey, typeof Sunrise> = {
  fajr: Sunrise,
  dhuhr: Sun,
  asr: SunMedium,
  maghrib: Sunset,
  isha: Moon,
};

// ══════════════════════════════════════════════════════════════════
// 1. PRAYERS TRACKER (الصلوات الفائتة)
// ══════════════════════════════════════════════════════════════════
export const PrayerQadaList: React.FC = () => {
  const { counters, records, settings, updateQadaPlan, recordQuickPrayer, updatePrayerRemainingCount } = useApp();
  const [justCompletedPrayer, setJustCompletedPrayer] = useState<PrayerKey | null>(null);
  const [selectedPrayer, setSelectedPrayer] = useState<PrayerKey>('fajr');
  const correction = useRef<HTMLDialogElement>(null);
  const feedbackTimer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(feedbackTimer.current), []);
  const [today, setToday] = useState(getTodayDateString);
  useEffect(() => {
    const refresh = () => setToday(getTodayDateString());
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  const plans = normalizeQadaPlan(settings?.qadaPlan);
  const completedToday = useMemo(() => Object.fromEntries(PRAYERS_LIST.map(({ key }) => [key,
    records.filter(record => record.date === today).reduce((sum, record) => sum + (record[key] || 0), 0),
  ])) as Record<PrayerKey, number>, [records, today]);

  const handleQuickAdd = useCallback(async (key: PrayerKey) => {
    const ok = await recordQuickPrayer(key, 1);
    if (ok) {
      setJustCompletedPrayer(key);
      window.clearTimeout(feedbackTimer.current);
      feedbackTimer.current = window.setTimeout(() => setJustCompletedPrayer(null), 1000);
    }
  }, [recordQuickPrayer]);

  if (!counters) return null;

  const totalRemaining = PRAYERS_LIST.reduce((sum, { key }) => sum + counters[key].remaining, 0);
  const totalCompleted = PRAYERS_LIST.reduce((sum, { key }) => sum + counters[key].completed, 0);
  const { arabicName: name } = PRAYERS_LIST.find(({ key }) => key === selectedPrayer)!;
  const { remaining, completed } = counters[selectedPrayer];
  const justDone = justCompletedPrayer === selectedPrayer;

  return (
    <section className="qada-prayer-workspace" aria-label="قضاء الصلوات">
      <header className="prayer-balance">
        <div>
          <h1>إجمالي الصلوات المتبقية <FeatureHelp topic="prayers" /></h1>
          <AnimatedNumber className="prayer-balance-total" value={totalRemaining} />
          <p><Check size={16} aria-hidden="true" /> مجموع ما قضيته <b>{formatNumber(totalCompleted)}</b></p>
        </div>
        <img src="/bento/masjid.webp" alt="" />
      </header>

      <div className="qada-prayer-orbit" role="group" aria-label="اختر الصلاة">
        {PRAYERS_LIST.map(({ key, arabicName }) => {
          const Icon = prayerIcons[key];
          const item = counters[key];
          const total = item.completed + item.remaining;
          const percentage = total > 0 ? (item.completed / total) * 100 : 0;
          return (
            <button key={key} type="button" aria-pressed={selectedPrayer === key}
              className="qada-prayer-orbit-item" onClick={() => setSelectedPrayer(key)}>
              <span className="qada-prayer-orbit-ring" aria-hidden="true"
                style={{ '--done': `${percentage}%` } as React.CSSProperties}>
                <Icon strokeWidth={1.8} />
                {percentage === 100 && <Check className="prayer-finished" />}
              </span>
              {arabicName}
            </button>
          );
        })}
      </div>

      <div className="prayer-entry" data-guide="prayer-card" key={selectedPrayer}>
        <dl className="prayer-stats">
          <div><dt>المتبقي من {name}</dt><dd><AnimatedNumber value={remaining} /></dd></div>
          <div><dt>ما قضيته</dt><dd><AnimatedNumber value={completed} /></dd></div>
        </dl>
        <div className="prayer-actions">
          <TactileButton onClick={() => handleQuickAdd(selectedPrayer)} disabled={!remaining}
            className="prayer-log" ariaLabel={remaining ? `قضيت صلاة ${name}` : undefined}>
            {justDone || !remaining ? <Check size={20} /> : <Plus size={21} />}
            <span aria-live="polite">{justDone ? 'تم التسجيل' : remaining ? `قضيت صلاة ${name}` : completed ? 'اكتمل القضاء' : 'لا صلوات مسجّلة'}</span>
          </TactileButton>
          <button type="button" className="prayer-adjust" aria-label={`تعديل المتبقي من ${name}`}
            aria-haspopup="dialog" onClick={() => correction.current?.showModal()}>
            <PencilLine size={19} />
          </button>
        </div>
        <dialog ref={correction} className="prayer-dialog" aria-labelledby="correction-title">
          <div className="prayer-dialog-title">
            <h2 id="correction-title">تعديل المتبقي من {name}</h2>
            <button type="button" aria-label="إغلاق" onClick={() => correction.current?.close()}><X size={20} /></button>
          </div>
          <p>هل تريد زيادة المتبقي من {formatNumber(remaining)} إلى {formatNumber(remaining + 1)}؟</p>
          <button type="button" className="prayer-log" onClick={() => {
            correction.current?.close();
            void updatePrayerRemainingCount(selectedPrayer, remaining + 1);
          }}>إضافة صلاة إلى المتبقي</button>
        </dialog>
        <PrayerDailyPlan name={name} remaining={remaining}
          completed={completed} target={plans[selectedPrayer]} today={completedToday[selectedPrayer]}
          onChange={target => updateQadaPlan(selectedPrayer, target)}>
          <DailyPlanSummary plans={plans} />
        </PrayerDailyPlan>
      </div>
    </section>
  );
};

// ══════════════════════════════════════════════════════════════════
// 2. FASTING TRACKER (الصيام)
// ══════════════════════════════════════════════════════════════════

type FastingReasonType = 'QADA' | 'SPECIAL_CASE';

const FASTING_REASONS: { key: string; label: string; reasonType: FastingReasonType; femaleOnly?: boolean }[] = [
  { key: 'menstruation', label: 'الحيض', reasonType: 'QADA', femaleOnly: true },
  { key: 'postpartum', label: 'النفاس', reasonType: 'QADA', femaleOnly: true },
  { key: 'pregnancy', label: 'الحمل', reasonType: 'QADA', femaleOnly: true },
  { key: 'breastfeeding', label: 'الرضاعة', reasonType: 'QADA', femaleOnly: true },
  { key: 'illness', label: 'المرض المؤقت', reasonType: 'QADA' },
  { key: 'travel', label: 'السفر', reasonType: 'QADA' },
  { key: 'permanent', label: 'العجز الدائم / المرض المزمن', reasonType: 'SPECIAL_CASE' },
  { key: 'other', label: 'سبب آخر', reasonType: 'QADA' },
];

function WorshipDialog({ title, onClose, children }: {
  title: string; onClose: () => void; children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog className="prayer-dialog worship-dialog" ref={dialog} aria-label={title}
      onCancel={onClose} onClick={event => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
      }}>
      <div className="prayer-dialog-title">
        <h2>{title}</h2>
        <button type="button" aria-label="إغلاق" onClick={onClose}><X size={20} /></button>
      </div>
      {children}
    </dialog>
  );
}

function WorshipShortcut({ label, icon: Icon, onClick, filled }: {
  label: string; icon: typeof Moon; onClick: () => void; filled?: boolean;
}) {
  return <button type="button" aria-haspopup="dialog" className="qada-prayer-orbit-item" onClick={onClick}>
    <span className="qada-prayer-orbit-ring" aria-hidden="true">
      <Icon strokeWidth={1.8} />
      {filled && <Check className="prayer-finished" />}
    </span>
    {label}
  </button>;
}

const fastingTools = {
  add: 'إضافة أيام قضاء', edit: 'تعديل الأيام المتبقية', estimate: 'تقدير الأيام الفائتة',
  history: 'سجل الصيام', guide: 'دليل الصيام',
};

const dayDigits = (input: string) => toWesternDigits(input).replace(/\D/g, '').slice(0, 4);

const FastingTracker: React.FC = () => {
  const { recordDailyActivity } = useStreak();
  const { settings } = useApp();
  const [state, setState] = useState(loadFastingState);
  const [tool, setTool] = useState<keyof typeof fastingTools | null>(null);
  const [days, setDays] = useState('');
  const [reason, setReason] = useState('');
  const [years, setYears] = useState('1');
  const [ramadan, setRamadan] = useState('30');
  const [fasted, setFasted] = useState('');
  const [justRecorded, setJustRecorded] = useState(false);
  const feedbackTimer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(feedbackTimer.current), []);

  const { remainingDays, completedDays, records } = state;
  const total = remainingDays + completedDays;
  const availableReasons = FASTING_REASONS.filter(r => !r.femaleOnly || settings?.gender === 'female');
  const specialCase = availableReasons.find(r => r.key === reason)?.reasonType === 'SPECIAL_CASE';
  const estimate = Number(years) * (Number(ramadan) - Number(fasted));
  const estimateValid = years !== '' && fasted !== '' && estimate > 0 && remainingDays + estimate <= 9999;

  const open = (key: keyof typeof fastingTools) => {
    setDays(key === 'edit' ? String(remainingDays) : '');
    setReason('');
    setTool(key);
  };
  const save = (next: FastingState) => {
    localStorage.setItem('qada_fasting_state', JSON.stringify(next));
    setState(next);
    window.dispatchEvent(new Event(FASTING_CHANGED));
    setTool(null);
  };
  const recordFast = () => {
    if (remainingDays < 1 || justRecorded) return;
    const record: FastingRecord = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
      date: getTodayDateString(), days: 1, timestamp: Date.now(),
    };
    save({ remainingDays: remainingDays - 1, completedDays: completedDays + 1, records: [record, ...records] });
    void recordDailyActivity('fasting');
    setJustRecorded(true);
    feedbackTimer.current = window.setTimeout(() => setJustRecorded(false), 1400);
    if (remainingDays === 1) encourageProgress('ما شاء الله! أكملت أيام الصيام المسجّلة. تقبّل الله منك!', true);
  };
  const editing = tool === 'edit';
  const nextBalance = editing ? Number(days) : remainingDays + Number(days);
  const valid = days !== '' && (editing || Number(days) > 0) && nextBalance <= 9999;

  return (
    <section className="qada-prayer-workspace fasting-tracker" aria-label="قضاء الصيام">
      <header className="prayer-balance">
        <div>
          <h1>أيام الصيام المتبقية <FeatureHelp topic="fasting" /></h1>
          <AnimatedNumber className="prayer-balance-total" value={remainingDays} />
          <p><Check size={16} /> أيام صمتها <b>{formatNumber(completedDays)}</b></p>
        </div>
        <img src="/bento/moon.webp" alt="" />
      </header>

      <div className="qada-prayer-orbit worship-tools" role="group" aria-label="أدوات الصيام">
        <WorshipShortcut label="تعديل العدد" icon={PencilLine} onClick={() => open('edit')} />
        <WorshipShortcut label="تقدير" icon={Calculator} onClick={() => open('estimate')} />
        <WorshipShortcut label="السجل" icon={History} onClick={() => open('history')} />
        <WorshipShortcut label="الدليل" icon={BookOpen} onClick={() => open('guide')} />
      </div>

      <div className="prayer-entry" data-guide="fasting-card">
        {total > 0 ? <>
          <div className="fasting-progress">
            <span>{remainingDays ? 'تقدّمك في القضاء' : 'أتممت قضاء الصيام'}</span>
            <bdi dir="ltr">{formatNumber(completedDays)} / {formatNumber(total)}</bdi>
          </div>
          <progress aria-label="أيام القضاء المكتملة" max={total} value={completedDays} />
        </> : <p className="fasting-intro">ابدأ بإضافة الأيام التي فاتتك في رمضان.</p>}
        {remainingDays > 0 || justRecorded ? <>
          <TactileButton className="prayer-log" onClick={recordFast} disabled={justRecorded}>
            <Check size={20} /><span aria-live="polite">{justRecorded ? 'تم تسجيل الصيام' : 'تسجيل صيام اليوم'}</span>
          </TactileButton>
          <button className="worship-link" type="button" aria-haspopup="dialog" onClick={() => open('add')}>
            <Plus size={18} /> إضافة أيام قضاء
          </button>
        </> : <button className="prayer-log" type="button" aria-haspopup="dialog" onClick={() => open('add')}>
          <Plus size={20} /> إضافة أيام قضاء
        </button>}
      </div>

      {tool && <WorshipDialog title={fastingTools[tool]} onClose={() => setTool(null)}>
        {(tool === 'add' || editing) && <>
          {!editing && <label>سبب الفطر (اختياري)
            <select value={reason} onChange={e => setReason(e.target.value)}>
              <option value="">اختر السبب</option>
              {availableReasons.map(r => <option key={r.key} value={r.key}>{r.label}</option>)}
            </select>
          </label>}
          {specialCase ? <>
            <p>إذا كان العجز عن الصيام دائمًا فقد تكون الفدية هي الحكم في بعض الحالات. لم تُضف أي أيام تلقائيًا.</p>
            <p>لا تصم إذا كان الصيام يضرّ بصحتك أو يخالف توجيه طبيبك. استشر طبيبًا موثوقًا واسأل عالمًا مؤهّلًا عن حالتك.</p>
            <button className="prayer-log" type="button" onClick={() => setTool(null)}>فهمت</button>
          </> : <>
            <label htmlFor="fasting-days">{editing ? 'الأيام المتبقية' : 'عدد الأيام الفائتة'}</label>
            <div className="fasting-stepper">
              <button aria-label="إنقاص" type="button" onClick={() => setDays(String(Math.max(0, Number(days) - 1)))}><Minus size={18} /></button>
              <input id="fasting-days" inputMode="numeric" dir="ltr" value={days} placeholder="0" onChange={e => setDays(dayDigits(e.target.value))} />
              <button aria-label="زيادة" type="button" onClick={() => setDays(String(Math.min(9999, Number(days) + 1)))}><Plus size={18} /></button>
            </div>
            {editing && <p>تعديل العدد لا يغيّر سجل الصيام.</p>}
            {['pregnancy','breastfeeding'].includes(reason) && <p>قد تختلف الأحكام بحسب المذهب والحالة.</p>}
            {nextBalance > 9999 && <p role="alert">الحد الأقصى للرصيد 9999 يومًا.</p>}
            <button className="prayer-log" type="button" disabled={!valid} onClick={() => save({ ...state, remainingDays: nextBalance })}>
              {editing ? 'حفظ' : 'إضافة إلى المتبقي'}
            </button>
          </>}
        </>}
        {tool === 'estimate' && <>
          <label>عدد السنوات<input dir="ltr" inputMode="numeric" value={years} onChange={e => setYears(dayDigits(e.target.value))} /></label>
          <label>عدد أيام رمضان في السنة
            <select value={ramadan} onChange={e => setRamadan(e.target.value)}><option>29</option><option>30</option></select>
          </label>
          <label>الأيام التي صمتها في كل رمضان<input dir="ltr" inputMode="numeric" value={fasted} onChange={e => setFasted(dayDigits(e.target.value))} /></label>
          {Number(fasted) > Number(ramadan) ? <p role="alert">تحقّق من عدد الأيام التي صمتها.</p>
            : estimate + remainingDays > 9999 ? <p role="alert">الحد الأقصى للرصيد 9999 يومًا.</p>
            : years && fasted && <p>التقدير <bdi dir="ltr">{years} × ({ramadan} − {fasted}) = {estimate}</bdi></p>}
          <button type="button" className="prayer-log" disabled={!estimateValid} onClick={() => save({ ...state, remainingDays: remainingDays + estimate })}>
            إضافة التقدير إلى المتبقي
          </button>
        </>}
        {tool === 'history' && <div data-help="fastingHistory">
          {records.length ? <ul>{records.map(rec => <li key={rec.id} className="worship-line">
            <span><Check size={16} /> صيام قضاء {rec.days > 1 && formatNumber(rec.days)} {FASTING_REASONS.find(r => r.key === rec.reason)?.label}</span>
            <bdi dir="ltr">{rec.date}</bdi>
          </li>)}</ul> : <p>لم تسجّل أيّ يوم صيام بعد.</p>}
        </div>}
        {tool === 'guide' && <>
          <h3>القضاء والفدية</h3>
          <p>القضاء للأيام التي يمكنك صيامها لاحقًا، كما في السفر والمرض المؤقت. عند العجز الدائم قد تتعلّق بحالتك الفدية، ولا تُحتسب هنا تلقائيًا.</p>
          <h3>أيام الصيام المستحبة</h3>
          <p>الاثنين والخميس، والأيام البيض (13 و14 و15 من الشهر الهجري)، مع مراعاة الأيام التي يُنهى عن صيامها.</p>
          <p>هذه الأداة لتتبّع القضاء وليست فتوى. استشر عالمًا موثوقًا لمعرفة الحكم المناسب لحالتك.</p>
        </>}
      </WorshipDialog>}
    </section>
  );
};

// ══════════════════════════════════════════════════════════════════
// 3. ZAKAT CALCULATOR (الزكاة) — Tunisia 🇹🇳
// Real interactive calculator: controlled inputs, live calculation,
// hawl toggle, nisab status, persistence, validation.
// ══════════════════════════════════════════════════════════════════
type ZakatField = keyof ZakatAssets;

function loadZakatState(): ZakatSavedState {
  try {
    const raw = localStorage.getItem('qada_zakat_state');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        parsed.assets &&
        typeof parsed.assets === 'object'
      ) {
        return {
          assets: { ...DEFAULT_ZAKAT_ASSETS, ...parsed.assets },
          hawlSatisfied: parsed.hawlSatisfied !== false,
        };
      }
    }
  } catch {
    // ignore corrupt state
  }
  return { assets: { ...DEFAULT_ZAKAT_ASSETS }, hawlSatisfied: true };
}

function numberToRaw(value: number): string {
  return value === 0 ? '' : String(value);
}

function toRawValues(assets: ZakatAssets): Record<ZakatField, string> {
  const out = {} as Record<ZakatField, string>;
  (Object.keys(DEFAULT_ZAKAT_ASSETS) as ZakatField[]).forEach((k) => {
    out[k] = numberToRaw(assets[k]);
  });
  return out;
}

const ZAKAT_INFO_SHEETS: Record<string, { title: string; text: string }> = {
  nisab: {
    title: 'ما هو النصاب؟',
    text: 'النصاب هو الحد الأدنى من المال الزكوي الذي إذا بلغه المال، وتحققت بقية الشروط الشرعية، وجبت الزكاة.\n\nالنصاب المعتمد في هذه الحاسبة:\n34 369.356 د.ت\n\nلسنة: 1448 هـ\n\nالمعدل المستخدم في الحساب: 2.5%',
  },
  hawl: {
    title: 'ما المقصود بحولان الحول؟',
    text: 'هو مرور حول هجري كامل على المال مع تحقق الشروط المتعلقة بالزكاة.\n\nفي هذه الحاسبة، يمكنك تحديد ما إذا كان الحول قد اكتمل.\n\nملاحظة: قد تختلف بعض التفاصيل الفقهية باختلاف نوع المال والمذهب والحالة الشخصية.',
  },
  assets: {
    title: 'الأموال الخاضعة للزكاة',
    text: 'يشمل المال الخاضع لزكاة المال: النقد والسيولة، الحسابات البنكية والادخار، الذهب والفضة، الاستثمارات، الديون المستحقة لك، ومخزون التجارة.\n\nيُخصم من ذلك الديون والالتزامات القابلة للخصم المستحقة عليك.\n\nقد تختلف بعض الأحكام بحسب نوع المال والمذهب والحالة الشخصية.',
  },
  investments: {
    title: 'الاستثمارات',
    text: 'يختلف حكم زكاة الاستثمارات بحسب نوعها:\n\n• الأسهم التي تُدار وتُتاجر بها: تجب زكاتها كعروض التجارة.\n• الصناديق الاستثمارية: يختلف الحكم بحسب محتواها.\n• العقارات المؤجرة: يختلف الحكم بحسب المذهب.\n\nهذا الحساب إرشادي، ويُنصح بمراجعة جهة علمية موثوقة لحالة استثمارية خاصة.',
  },
  gold: {
    title: 'الذهب والفضة',
    text: 'أدخل القيمة النقدية الحالية للذهب أو الفضة التي تريد إدخالها في حساب الزكاة.\n\nقد تختلف الأحكام المتعلقة بالحلي والاستعمال الشخصي والاستثمار حسب الحالة والمذهب.',
  },
  silver: {
    title: 'قيمة الفضة',
    text: 'أدخل القيمة النقدية الحالية للفضة بالدينار التونسي بحسب السعر الحالي في السوق.\n\nيختلف حكم الزكاة في الفضة بحسب المذهب والحالة الشخصية.',
  },
  cash: {
    title: 'النقد والسيولة',
    text: 'أدخل الأموال النقدية التي تملكها بالدينار التونسي.\n\nمثال:\n40 000 د.ت',
  },
  bankAccounts: {
    title: 'الحسابات البنكية والادخار',
    text: 'أدخل الأموال والمدخرات الموجودة في حساباتك البنكية بالدينار التونسي.',
  },
  liabilities: {
    title: 'الديون والالتزامات',
    text: 'هذا الحقل مخصص للالتزامات التي تدخل ضمن الديون القابلة للخصم وفق طريقة الحساب المعتمدة.\n\nقد تختلف أحكام خصم الديون باختلاف الحالة والمذهب.',
  },
  moneyOwed: {
    title: 'ديون لك / أموال مستحقة لك',
    text: 'أموال مستحقة لك من أشخاص آخرين أو جهات أخرى. هذه تُضاف إلى إجمالي الأموال الخاضعة للزكاة كأصول.\n\nملاحظة: لا تخلط بين هذا وبين الديون القابلة للخصم (الالتزامات عليك).',
  },
  businessInventory: {
    title: 'مخزون التجارة',
    text: 'البضائع المُخزّنة للبيع في النشاط التجاري أو الحرفي. تُحسب زكاتها كعروض التجارة عند بلغها النصاب وتحقق شرط الحول.',
  },
};

const assetGroups: { label: string; title: string; icon: typeof Moon; fields: ZakatField[] }[] = [
  { label: 'النقود', title: 'النقد والمدّخرات', icon: Wallet, fields: ['cash', 'bankAccounts'] },
  { label: 'ذهب وفضة', title: 'الذهب والفضة', icon: Coins, fields: ['gold', 'silver'] },
  { label: 'أصول أخرى', title: 'أصول أخرى', icon: BriefcaseBusiness, fields: ['investments', 'moneyOwed', 'businessInventory'] },
  { label: 'الديون', title: 'الديون القابلة للخصم', icon: ReceiptText, fields: ['liabilities'] },
];

const assetLabels: Record<ZakatField, string> = {
  cash: 'النقد والسيولة', bankAccounts: 'الحسابات البنكية والادّخار',
  gold: 'قيمة الذهب الحالية', silver: 'قيمة الفضة الحالية',
  investments: 'الاستثمارات', moneyOwed: 'ديون مستحقّة لك',
  businessInventory: 'مخزون التجارة', liabilities: 'الديون والالتزامات القابلة للخصم',
};

const ZakatCalculator: React.FC = () => {
  const [initial] = useState(loadZakatState);
  const [assets, setAssets] = useState(initial.assets);
  const [rawValues, setRawValues] = useState<Record<ZakatField, string>>(() =>
    toRawValues(initial.assets)
  );
  const [hawlSatisfied, setHawlSatisfied] = useState(initial.hawlSatisfied);
  const [group, setGroup] = useState<typeof assetGroups[number] | null>(null);
  const [summary, setSummary] = useState(false);
  const [infoSheet, setInfoSheet] = useState<{ title: string; text: string } | null>(null);
  const [invalidField, setInvalidField] = useState<ZakatField | null>(null);
  const invalidTimer = useRef<number | null>(null);
  const hasUserInteracted = useRef(false);

  const config = DEFAULT_ZAKAT_CONFIG;

  // Load authoritative state from IndexedDB on mount (only if the user hasn't typed yet)
  useEffect(() => {
    let mounted = true;
    getZakatState()
      .then((saved) => {
        if (!mounted || !saved || hasUserInteracted.current) return;
        const mergedAssets = { ...DEFAULT_ZAKAT_ASSETS, ...saved.assets };
        setAssets(mergedAssets);
        setRawValues(toRawValues(mergedAssets));
        setHawlSatisfied(saved.hawlSatisfied);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Debounced persistence (local-first: IndexedDB + localStorage mirror)
  useEffect(() => {
    const t = setTimeout(() => {
      saveZakatState({ assets, hawlSatisfied }).catch(() => {});
    }, 300);
    return () => {
      clearTimeout(t);
      saveZakatState({ assets, hawlSatisfied }).catch(() => {});
    };
  }, [assets, hawlSatisfied]);

  useEffect(() => {
    return () => {
      if (invalidTimer.current) window.clearTimeout(invalidTimer.current);
    };
  }, []);

  // ── Calculation engine ──
  // eligibleAssets = cash + bankSavings + gold/silver + investments + moneyOwed + businessInventory
  const totalEligibleAssets = useMemo(() => {
    return (
      assets.cash +
      assets.bankAccounts +
      assets.gold +
      assets.silver +
      assets.investments +
      assets.moneyOwed +
      assets.businessInventory
    );
  }, [assets]);

  const liabilities = useMemo(() => Math.max(0, assets.liabilities), [assets.liabilities]);

  const netZakatableWealth = useMemo(() => {
    return Math.max(0, totalEligibleAssets - liabilities);
  }, [totalEligibleAssets, liabilities]);

  const aboveNisab = netZakatableWealth >= config.nisab;

  const zakatDue = useMemo(() => {
    if (!hawlSatisfied || !aboveNisab) return 0;
    return Math.round(netZakatableWealth * config.rate * 1000) / 1000;
  }, [hawlSatisfied, aboveNisab, netZakatableWealth, config.rate]);

  // ── Input handling with validation ──
  const handleInputChange = (field: ZakatField, raw: string) => {
    hasUserInteracted.current = true;
    // Allow digits, dots, commas, and spaces — parseCurrencyInput handles all conventions
    const cleaned = raw.replace(/[^\d.,\s]/g, '');
    if (cleaned !== raw) {
      setInvalidField(field);
      if (invalidTimer.current) window.clearTimeout(invalidTimer.current);
      invalidTimer.current = window.setTimeout(() => setInvalidField(null), 1600);
    } else {
      setInvalidField((prev) => (prev === field ? null : prev));
    }
    setRawValues((prev) => ({ ...prev, [field]: cleaned }));
    const num = parseCurrencyInput(cleaned);
    setAssets((prev) => ({
      ...prev,
      [field]: num,
    }));
  };

  const money = (value: number) => (
    <span className="zakat-money">
      <bdi dir="ltr">{formatNumber(value, { maximumFractionDigits: 3 }).replace(/,/g, ' ')}</bdi>
      {' '}<small>{config.currencySymbol}</small>
    </span>
  );
  const status = !hawlSatisfied ? 'لم يكتمل الحول' : aboveNisab ? 'بلغ المال النصاب' : 'لم يبلغ المال النصاب';
  const rows: [string, number][] = [
    ['إجمالي الأموال', totalEligibleAssets], ['الديون المخصومة', liabilities],
    ['صافي المال', netZakatableWealth], [`النصاب (${config.currentHijriYear} هـ)`, config.nisab],
    [`الزكاة المقدّرة (${config.rate * 100}%)`, zakatDue],
  ];

  return (
    <section className="qada-prayer-workspace zakat-tracker" aria-label="حاسبة الزكاة">
      <header className="prayer-balance">
        <div>
          <h1>الزكاة المقدّرة <FeatureHelp topic="zakat" /></h1>
          <div className="prayer-balance-total" aria-live="polite">{money(zakatDue)}</div>
          <p>{zakatDue > 0 && <Check size={16} />}{status}</p>
        </div>
        <img src="/bento/coins.webp" alt="" />
      </header>

      <div className="qada-prayer-orbit worship-tools" data-help="zakatAssets" role="group" aria-label="إدخال الأموال والديون">
        {assetGroups.map(group => (
          <React.Fragment key={group.label}>
            <WorshipShortcut label={group.label} icon={group.icon}
              filled={group.fields.some(field => assets[field] > 0)} onClick={() => setGroup(group)} />
          </React.Fragment>
        ))}
      </div>

      <div className="prayer-entry" data-guide="zakat-card">
        <dl className="prayer-stats">
          <div><dt>صافي المال</dt><dd>{money(netZakatableWealth)}</dd></div>
          <div><dt>النصاب</dt><dd>{money(config.nisab)}</dd></div>
        </dl>
        <div className="hawl-choice" role="group" aria-label="هل اكتمل الحول الهجري؟">
          <button type="button" aria-haspopup="dialog" onClick={() => setInfoSheet(ZAKAT_INFO_SHEETS.hawl)}>
            اكتمل الحول؟ <Info size={15} />
          </button>
          {[true, false].map(value => (
            <button type="button" key={String(value)} aria-pressed={hawlSatisfied === value}
              onClick={() => { hasUserInteracted.current = true; setHawlSatisfied(value); }}>
              {value ? 'نعم' : 'لا'}
            </button>
          ))}
        </div>
        <div className="prayer-actions">
          {totalEligibleAssets || liabilities ? (
            <button className="prayer-log" type="button" aria-haspopup="dialog" onClick={() => setSummary(true)}>
              <Calculator size={19} /> تفاصيل الحساب
            </button>
          ) : <>
            <button className="prayer-log" type="button" aria-haspopup="dialog" onClick={() => setGroup(assetGroups[0])}>
              <Plus size={20} /> إدخال الأموال
            </button>
            <button className="prayer-adjust" type="button" aria-haspopup="dialog" aria-label="كيف تُحسب الزكاة؟" onClick={() => setSummary(true)}>
              <Info size={19} />
            </button>
          </>}
        </div>
      </div>

      {group && <WorshipDialog title={group.title} onClose={() => setGroup(null)}>
        {group.fields.map(field => (
          <div key={field} className="zakat-field">
            <div>
              <label htmlFor={field}>{assetLabels[field]} ({config.currencySymbol})</label>
              <button type="button" aria-label={`شرح ${assetLabels[field]}`} aria-haspopup="dialog" onClick={() => setInfoSheet(ZAKAT_INFO_SHEETS[field])}>
                <Info size={17} />
              </button>
            </div>
            <input id={field} inputMode="decimal" autoComplete="off" dir="ltr" placeholder="0"
              value={rawValues[field]} onChange={event => handleInputChange(field, toWesternDigits(event.target.value))} />
            {invalidField === field && <p role="alert">أدخل أرقامًا فقط.</p>}
          </div>
        ))}
        <div className="worship-line" aria-live="polite"><span>الزكاة المقدّرة</span><b>{money(zakatDue)}</b></div>
        <button className="prayer-log" type="button" onClick={() => setGroup(null)}><Check size={20} /> تمّ</button>
      </WorshipDialog>}

      {summary && <WorshipDialog title="تفاصيل الحساب" onClose={() => setSummary(false)}>
        <dl data-help="zakatResult">
          {rows.map(([label, value]) => <div className="worship-line" key={label}>
            <dt>{label}</dt><dd>{money(value)}</dd>
          </div>)}
        </dl>
        <p>{status}{hawlSatisfied && ' · اكتمل الحول'}</p>
        <details>
          <summary>كيف تُحسب الزكاة؟</summary>
          <p>بعد خصم الالتزامات، يُقارن صافي المال بالنصاب. إذا بلغ النصاب واكتمل الحول الهجري ({config.hawlMonths} شهرًا قمريًا)، تحسب الأداة {config.rate * 100}% من صافي المال.</p>
          <p dir="ltr">40 000 × {config.rate * 100}% = 1 000 {config.currencySymbol}</p>
          <button className="worship-link" type="button" onClick={() => setInfoSheet(ZAKAT_INFO_SHEETS.nisab)}>شرح النصاب</button>
          <button className="worship-link" type="button" onClick={() => setInfoSheet(ZAKAT_INFO_SHEETS.assets)}>الأموال الخاضعة للزكاة</button>
        </details>
        <p>هذا تقدير لزكاة المال وليس فتوى. قد تختلف أحكام بعض الأموال والديون والاستثمارات بحسب الحالة والمذهب.</p>
      </WorshipDialog>}

      {infoSheet && <WorshipDialog title={infoSheet.title} onClose={() => setInfoSheet(null)}>
        <p className="whitespace-pre-line">{infoSheet.text}</p>
      </WorshipDialog>}
    </section>
  );
};

// ══════════════════════════════════════════════════════════════════
// MAIN IBADAT PAGE WITH SUB-TABS
// ══════════════════════════════════════════════════════════════════
export const IbadatPage: React.FC = () => {
  const { ibadatSubTab, setIbadatSubTab } = useApp();

  const tabs = [
    { id: 'prayers' as const, label: 'الصلوات الفائتة' },
    { id: 'fasting' as const, label: 'الصيام' },
    { id: 'zakat' as const, label: 'الزكاة' },
  ];

  return (
    <PageTransition className="qada-app-page qada-guide-ibadat text-right select-none" data-guide-page="ibadat">
      {/* Sub-Tab Navigation Bar */}
      <div className="qada-segmented-control flex p-1 rounded-2xl bg-white/70 dark:bg-[#1F2E24] border border-[#C6A15B]/20 backdrop-blur-md" data-guide="ibadat">
        {tabs.map((tab) => {
          const isActive = ibadatSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setIbadatSubTab(tab.id)}
              aria-pressed={isActive}
              className="relative flex-1 py-2.5 lg:py-3 rounded-xl text-xs lg:text-sm font-bold transition-colors cursor-pointer select-none"
              style={{
                color: isActive ? 'var(--qada-primary)' : 'var(--qada-text-muted)',
              }}
            >
              {isActive && (
                <motion.div
                  layoutId="ibadat-subtab-pill"
                  className="absolute inset-0 rounded-xl bg-[#26352A]/10 dark:bg-[#C6A15B]/20 border border-[#C6A15B]/30"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={ibadatSubTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {ibadatSubTab === 'prayers' && <PrayerQadaList />}
          {ibadatSubTab === 'fasting' && <FastingTracker />}
          {ibadatSubTab === 'zakat' && <ZakatCalculator />}
        </motion.div>
      </AnimatePresence>
    </PageTransition>
  );
};
