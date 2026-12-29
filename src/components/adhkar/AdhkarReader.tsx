import { FeatureHelp } from '../guide/FeatureHelp';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Heart, Info, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { AdhkarCategory, AdhkarItem } from '../../types';
import { ADHKAR_CATEGORY_LIST, getAdhkarItems } from '../../data/adhkar';
import { UseAdhkarResult } from '../../hooks/useAdhkar';
import { useApp } from '../../context/AppContext';
import { playSoftClickSound, triggerHaptic } from '../../utils/streak';
import { TactileButton } from '../ui/MotionPrimitives';

interface AdhkarReaderProps {
  category: AdhkarCategory;
  adhkar: UseAdhkarResult;
  onBack: () => void;
  onOpenSource: (item: AdhkarItem) => void;
  initialItemId?: string;
}

const CATEGORY_META = ADHKAR_CATEGORY_LIST;

export const AdhkarReader: React.FC<AdhkarReaderProps> = ({
  category,
  adhkar,
  onBack,
  onOpenSource,
  initialItemId,
}) => {
  const { settings, showToast } = useApp();
  const items = useMemo(() => getAdhkarItems(category), [category]);
  const meta = CATEGORY_META.find((c) => c.category === category)!;

  const [index, setIndex] = useState(0);

  const [celebrating, setCelebrating] = useState(false);

  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textScrollRef = useRef<HTMLDivElement>(null);

  const item = items[Math.min(index, items.length - 1)];
  const itemProgress = adhkar.getItemProgress(category, item.id);
  const catProgress = adhkar.getCategoryProgress(category);
  const isLast = index >= items.length - 1;
  const isNight =
    category === 'sleep' || new Date().getHours() >= 20 || new Date().getHours() < 4;

  const isLongText = item.arabicText.length > 240;
  useEffect(() => { textScrollRef.current?.scrollTo({ top: 0 }); }, [item.id]);

  // Reset when the category changes
  useEffect(() => {
    setCelebrating(false);
    if (initialItemId) {
      const target = items.findIndex((it) => it.id === initialItemId);
      setIndex(target >= 0 ? target : 0);
    } else {
      setIndex(0);
    }
  }, [category, initialItemId, items]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
    };
  }, []);

  const advance = useCallback(() => {
    setIndex((prev) => Math.min(prev + 1, items.length - 1));
  }, [items.length]);

  const goNext = useCallback(() => {
    if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
    if (isLast) return;
    setIndex((prev) => prev + 1);
  }, [isLast]);

  const goPrev = useCallback(() => {
    if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
    setIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleTap = useCallback(
    () => {
      if (celebrating) return;
      if (itemProgress.completed) return;
      if (settings?.soundEnabled) playSoftClickSound();
      if (settings?.hapticsEnabled) triggerHaptic();

      const result = adhkar.recordTap(category, item.id);
      if (!result) return;

      if (result.completed) {
        if (settings?.soundEnabled) playSoftClickSound();
        if (catProgress.completed + 1 === catProgress.total) {
          // All dhikr completed → celebration
          setCelebrating(true);
          try {
            confetti({
              particleCount: 60,
              spread: 75,
              origin: { y: 0.6 },
              colors: ['#C6A15B', '#A9B7A3', '#3C6E47', '#F6F1E7'],
            });
          } catch {}
          showToast('ما شاء الله، أتممت الأذكار اليوم 🌿', 'success');
        } else {
          // Auto-advance to the next dhikr
          autoAdvanceTimer.current = setTimeout(advance, 1600);
        }
      }
    },
    [advance, adhkar, category, catProgress.completed, catProgress.total, celebrating, item.id, itemProgress.completed, settings, showToast]
  );

  // ── Completion screen ──────────────────────────────────────────
  if (celebrating) {
    return (
      <div className="short-reader wird-complete">
        {isNight && <StarField />}
        <motion.div initial={{ opacity: 0, scale: .94 }} animate={{ opacity: 1, scale: 1 }}>
          <Sparkles size={32} className="mx-auto mb-3" />
          <h3>ما شاء الله، أتممت {meta.title}</h3>
          <p>أكملت {catProgress.completed} من {catProgress.total} أذكار</p>
          <div className="flex flex-col gap-2.5 max-w-[260px] mx-auto">
            <TactileButton
              onClick={() => {
                if (settings?.soundEnabled) playSoftClickSound();
                onBack();
              }}
              className="prayer-log"
            >
              العودة للأذكار
            </TactileButton>
            <TactileButton
              onClick={() => {
                if (settings?.soundEnabled) playSoftClickSound();
                setCelebrating(false);
                setIndex(0);
              }}
              className="w-full py-3 rounded-xl bg-black/5 dark:bg-white/5 text-xs font-bold text-[#1D211E] dark:text-[#F6F1E7]"
            >
              إعادة القراءة من البداية
            </TactileButton>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={`short-reader adhkar-reading${isNight ? ' night-wird' : ''}`}>
      {isNight && <StarField />}
      <div className="reader-actions">
        <button type="button" onClick={onBack} aria-label="عودة"><ArrowRight size={20} /></button>
        <strong>{meta.title}</strong>
        <button type="button" aria-label="حفظ الذكر" aria-pressed={adhkar.isFavorite(item.id)}
          onClick={() => adhkar.toggleFavorite(item.id)}><Heart size={18} fill={adhkar.isFavorite(item.id) ? 'currentColor' : 'none'} /></button>
        <button type="button" onClick={() => onOpenSource(item)} aria-label="مصدر الذكر"><Info size={18} /></button>
        <FeatureHelp topic="adhkarReader" />
      </div>
      <div ref={textScrollRef} className="reading-text" tabIndex={0}>
        <h3>{item.title} · {index + 1} من {items.length}</h3>
        <p className={`font-spiritual-serif${isLongText ? ' long-passage' : ''}`}>{item.arabicText}</p>
      </div>
      <div className="reader-actions">
        <button type="button" onClick={goPrev} disabled={index === 0} aria-label="الذكر السابق"><ChevronRight /></button>
        <TactileButton className="reader-primary" onClick={handleTap} disabled={itemProgress.completed} ariaLabel="اضغط للذكر">
          {itemProgress.completed ? <><Check size={18} /> تمّ</> : <>سجّل الذكر <bdi dir="ltr">{itemProgress.count} / {item.repetitions}</bdi></>}
        </TactileButton>
        <button type="button" onClick={goNext} disabled={isLast} aria-label="الذكر التالي"><ChevronLeft /></button>
      </div>
    </div>
  );
};

// ─── Subtle twinkling star field for the sleep/night collections ───
const STAR_POSITIONS: Array<{ top: string; left: string; delay: number; size: number }> = [
  { top: '8%', left: '12%', delay: 0.2, size: 2 },
  { top: '16%', left: '78%', delay: 0.9, size: 3 },
  { top: '30%', left: '6%', delay: 1.4, size: 2 },
  { top: '42%', left: '88%', delay: 0.5, size: 2 },
  { top: '58%', left: '8%', delay: 1.1, size: 3 },
  { top: '70%', left: '82%', delay: 0.3, size: 2 },
  { top: '85%', left: '16%', delay: 1.7, size: 2 },
  { top: '12%', left: '42%', delay: 2.1, size: 2 },
  { top: '66%', left: '55%', delay: 0.7, size: 2 },
  { top: '90%', left: '70%', delay: 1.3, size: 3 },
];

const StarField: React.FC = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {STAR_POSITIONS.map((star, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-[#E8DDD0]"
          style={{
            top: star.top,
            left: star.left,
            width: star.size,
            height: star.size,
            boxShadow: '0 0 6px rgba(232,221,208,0.8)',
          }}
          animate={{ opacity: [0.2, 0.9, 0.2], scale: [1, 1.25, 1] }}
          transition={{
            duration: 3.2,
            repeat: Infinity,
            delay: star.delay,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};
