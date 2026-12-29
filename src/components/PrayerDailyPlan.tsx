import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CalendarDays, Check, ChevronLeft, X, Minus, Plus, Target } from 'lucide-react';
import { PRAYERS_LIST, type QadaPlan } from '../types';
import { calculateEstimatedDays, calculateEstimatedMonths, calculateMonthlyQada, calculateTotalDailyPlan, calculateTotalMonthlyPlan, isValidDailyTarget, MAX_DAILY_QADA } from '../utils/qadaPlan';
import { toWesternDigits } from '../utils/formatters';
import './prayerDailyPlan.css';

const number = (value: number) => value.toLocaleString('en-US');
const presets = [1, 2, 3, 5, 10];

export function PrayerDailyPlan({ name, remaining, completed, today, target, onChange, children }: {
  name: string; remaining: number; completed: number; today: number;
  children: ReactNode; target?: number; onChange: (target: number) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState(String(target ?? ''));
  const [error, setError] = useState('');
  useEffect(() => { setDraft(String(target ?? '')); }, [target]);
  const valid = isValidDailyTarget(target);
  const days = calculateEstimatedDays(remaining, target);
  const months = calculateEstimatedMonths(remaining, target);
  const choose = (value: number) => {
    if (!isValidDailyTarget(value)) {
      setError('أدخل عددًا صحيحًا موجبًا ضمن الحد المسموح.');
      return;
    }
    setError('');
    setDraft(String(value));
    void onChange(value).catch(() => setError('تعذّر حفظ الخطة. حاول مجددًا.'));
  };

  const adjustable = remaining > 0;
  return <div className="qada-daily-plan">
    <button className="qada-plan-toggle" type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
      <span className="qada-plan-label"><Target size={18} /> {adjustable ? 'هدف اليوم' : 'خطتي اليومية'}</span>
      <span className="qada-plan-rate">
        {adjustable && (valid ? <><bdi dir="ltr">{number(today)} / {number(target)}</bdi>{today >= target && <Check size={15} />}</> : 'تحديد هدف')}
        <ChevronLeft size={16} />
      </span>
    </button>
    <dialog ref={dialog} className="prayer-dialog" aria-labelledby="plan-title" onClose={() => {
      setDraft(String(target ?? ''));
      setCustom(false);
      setError('');
    }}>
      <div className="prayer-dialog-title">
        <h2 id="plan-title">خطة قضاء {name}</h2>
        <button type="button" aria-label="إغلاق" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </div>
      {!adjustable ? <div className="qada-plan-empty">
        {completed > 0 ? <><Check size={15} /> تم إكمال قضاء هذه الصلاة</> : <a href="/profile?recalculate=1">أعدّ حساب الصلوات لبدء خطتك ←</a>}
      </div> : <>
        {valid && <div className="qada-plan-facts">
          <span><CalendarDays size={14} /> <b>{number(calculateMonthlyQada(target))}</b> شهريًا</span>
          <span className="qada-plan-today"><bdi dir="ltr">{number(today)} / {number(target)}</bdi> اليوم{today >= target && <Check size={13} />}</span>
        </div>}
        {valid && <div className="qada-plan-estimate" aria-live="polite">
          المدة المتوقعة لقضاء {name}: <strong>{days < 30 ? `${number(days)} يومًا` : `حوالي ${number(months)} ${months >= 3 && months <= 10 ? 'أشهر' : 'شهرًا'}`}</strong>
          {days >= 30 && <span> · {number(days)} يومًا</span>}
        </div>}
        <div className="qada-plan-editor">
          <p>اختر المعدل الذي يناسبك.</p>
          <div className="qada-plan-presets" role="group" aria-label={`المعدل اليومي لصلاة ${name}`}>
            {presets.map(value => <button type="button" key={value} aria-pressed={target === value && !custom} onClick={() => { setCustom(false); choose(value); }}>{value}</button>)}
            <button type="button" aria-pressed={custom} onClick={() => setCustom(true)}>مخصص</button>
          </div>
          {(custom || (valid && !presets.includes(target))) && <div className="qada-plan-custom">
            <button type="button" disabled={!valid || target <= 1} aria-label={`تقليل خطة ${name}`} onClick={() => choose(target - 1)}><Minus size={16} /></button>
            <label><span className="sr-only">الهدف اليومي لصلاة {name}</span><input inputMode="numeric" value={draft} dir="ltr" aria-invalid={!!error} onChange={event => { setDraft(toWesternDigits(event.target.value)); setError(''); }} onKeyDown={event => { if (event.key === 'Enter') choose(Number(draft)); }} /></label>
            <button type="button" disabled={target >= MAX_DAILY_QADA} aria-label={`زيادة خطة ${name}`} onClick={() => choose((target ?? 0) + 1)}><Plus size={16} /></button>
            <button type="button" className="qada-plan-save" onClick={() => choose(Number(draft))}>حفظ</button>
          </div>}
          {error && <p role="alert" className="qada-plan-error">{error}</p>}
          <p className="qada-plan-note">الشهر التخطيطي 30 يومًا. المدة تقريبية؛ يمكنك تجاوز هدف اليوم.</p>
        </div>
      </>}
      {children}
    </dialog>
  </div>;
}

export function DailyPlanSummary({ plans }: { plans: QadaPlan }) {
  const total = calculateTotalDailyPlan(plans);
  return <details className="qada-plan-summary">
    <summary className="qada-plan-summary-heading">
      <span>إجمالي الخطة اليومية</span>
      <span className="qada-plan-rate">{number(total)} <ChevronLeft size={16} /></span>
    </summary>
    <div className="qada-plan-breakdown">{PRAYERS_LIST.map(({ key, arabicName }) => <div key={key}><span>{arabicName}</span><b>{isValidDailyTarget(plans[key]) ? number(plans[key]) : 'لم تُحدّد'}</b></div>)}</div>
    <p className="qada-plan-summary-month"><CalendarDays size={16} /> حوالي <b>{number(calculateTotalMonthlyPlan(plans))}</b> صلاة قضاء شهريًا <span>· 30 يومًا</span></p>
  </details>;
}
