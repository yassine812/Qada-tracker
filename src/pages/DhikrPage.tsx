import { FeatureHelp } from '../components/guide/FeatureHelp';
import React, { useState, useEffect, useCallback } from 'react';
import { Check, BookOpen, Minus, Info, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { playSoftClickSound, triggerHaptic } from '../utils/streak';
import { PageTransition, AnimatedNumber } from '../components/ui/MotionPrimitives';
import { AdhkarFeature } from '../components/adhkar/AdhkarFeature';
import { PropheticDuaExperience } from '../components/adhkar/PropheticDuaExperience';
import { formatArabicNumber } from '../utils/calculator';
import { ModalPortal } from '../components/ui/ModalPortal';

// ══════════════════════════════════════════════════════════════════
// 1. ISTIGHFAR COUNTER - inspired by Sahih al-Bukhari 6307
//    (Prophet ﷺ sought forgiveness 70+ times daily)
//    Presented as a personal daily target, NOT religiously obligatory Qada.
// ══════════════════════════════════════════════════════════════════
const IstighfarCounter: React.FC = () => {
  const {
    todayIstighfarCount, incrementIstighfar, decrementIstighfar,
    recordIstighfarBatch,
    istighfarData,
    settings,
  } = useApp();

  const [showInfoSheet, setShowInfoSheet] = useState(false);
  const [showBatchSheet, setShowBatchSheet] = useState(false);
  const [batchAmount, setBatchAmount] = useState('');
  const [batchSuccess, setBatchSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!showInfoSheet && !showBatchSheet) return;
    const app = document.querySelector<HTMLElement>('.qada-experience');
    const wasInert = app?.inert ?? false;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (app) app.inert = true;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowInfoSheet(false);
        setShowBatchSheet(false);
      }
      if (event.key !== 'Tab') return;
      const controls = document.querySelectorAll<HTMLElement>('.qada-istighfar-dialog button:not(:disabled), .qada-istighfar-dialog input');
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = overflow;
      if (app) app.inert = wasInert;
      document.removeEventListener('keydown', handleKey);
    };
  }, [showInfoSheet, showBatchSheet]);

  // Today's counter is always the fixed 70-count practice; the personal
  // historical goal is tracked separately below.
  const DAILY_TARGET = 70;
  const progressPct = Math.min(100, Math.round((todayIstighfarCount / DAILY_TARGET) * 100));
  const isGoalReached = todayIstighfarCount >= DAILY_TARGET;

  const handleTapOrb = useCallback(() => {
    if (settings?.soundEnabled) playSoftClickSound();
    if (settings?.hapticsEnabled) triggerHaptic();
    incrementIstighfar();
  }, [incrementIstighfar, settings]);

  return (
    <div className="compact-counter" data-help="istighfar">
      <motion.button className="count-orb" type="button" aria-label="استغفر الله، إضافة واحدة"
        style={{ '--done': `${progressPct}%` } as React.CSSProperties}
        whileTap={{ scale: .96 }} onClick={handleTapOrb}>
        <span>أَسْتَغْفِرُ اللَّهَ</span>
        <AnimatedNumber value={todayIstighfarCount} />
        <small>{isGoalReached ? 'اكتمل هدف اليوم' : `من ${DAILY_TARGET} اليوم`}</small>
      </motion.button>
      <div className="reader-actions">
        <button type="button" onClick={() => decrementIstighfar()} disabled={todayIstighfarCount <= 0} aria-label="خصم استغفار"><Minus size={20} /></button>
        <button type="button" className="reader-primary" onClick={() => setShowBatchSheet(true)}><Plus size={19} />{batchSuccess || 'إضافة عدد'}</button>
        <button type="button" onClick={() => setShowInfoSheet(true)} aria-label="عن هدف الاستغفار"><Info size={19} /></button>
      </div>
      {istighfarData?.hasCompletedSetup && <button type="button" className="personal-count" onClick={() => setShowInfoSheet(true)}>
        المتبقي من الهدف الشخصي <b>{formatArabicNumber(istighfarData.historicalRemaining)}</b>
      </button>}

      {/* Hadith Info Bottom Sheet */}
      <ModalPortal active={showInfoSheet || showBatchSheet}>
      <AnimatePresence>
        {showInfoSheet && (
          <div className="qada-istighfar-dialog fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" onClick={() => setShowInfoSheet(false)}>
            <div className="qada-modal-viewport fixed flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="qada-modal-panel w-full max-w-sm rounded-3xl bg-[#FAF7F2] dark:bg-[#252622] border border-[#C6A15B]/30 shadow-2xl p-5 text-right"
              role="dialog" aria-modal="true" aria-label="عن مصدر الهدف اليومي"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-bold text-sm text-[#1D211E] dark:text-[#F6F1E7]">
                  عن مصدر الهدف اليومي
                </h4>
                <button
                  type="button"
                  onClick={() => setShowInfoSheet(false)}
                  className="p-1 rounded-lg text-[#7E8C7F] hover:text-[#1D211E] dark:hover:text-[#F6F1E7]"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 p-4 rounded-2xl bg-white/60 dark:bg-black/20 border border-[#C6A15B]/20">
                {istighfarData?.hasCompletedSetup && <p className="worship-line">
                <span>الهدف الشخصي</span>
                <bdi dir="ltr">{formatArabicNumber(istighfarData.historicalCompleted)} / {formatArabicNumber(istighfarData.historicalTotalTarget)}</bdi>
              </p>}
              <p className="font-spiritual-serif text-sm leading-relaxed text-[#1D211E] dark:text-[#F6F1E7]">
                  ورد في صحيح البخاري عن أبي هريرة رضي الله عنه أن النبي ﷺ قال:
                </p>
                <p className="font-spiritual-serif text-base leading-relaxed text-[#C6A15B] font-bold italic">
                  «والله إني لأستغفر الله وأتوب إليه في اليوم أكثر من سبعين مرة».
                </p>
              </div>

              <div className="space-y-2 text-xs text-[#7E8C7F] dark:text-[#A9B7A3] leading-relaxed">
                <p>
                  المقدار 70 مرة في التطبيق هو{' '}
                  <strong className="text-[#1D211E] dark:text-[#F6F1E7]">هدف يومي مستوحى من هذا الحديث</strong>،
                  أما العدد التاريخي فهو{' '}
                  <strong className="text-[#1D211E] dark:text-[#F6F1E7]">هدف شخصي للمتابعة وليس قضاءً شرعيًا واجبًا</strong>.
                </p>
                <p className="pt-2 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>المصدر: صحيح البخاري، حديث 6307</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowInfoSheet(false)}
                className="w-full mt-4 py-2.5 rounded-xl bg-[#26352A] dark:bg-[#C6A15B] text-[#F6F1E7] dark:text-[#18231C] text-xs font-bold"
              >
                فهمت
              </button>
            </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Manual batch bottom sheet */}
      <AnimatePresence>
        {showBatchSheet && (
          <div
            className="qada-istighfar-dialog fixed inset-0 z-50 bg-black/50 backdrop-blur-xs"
            onClick={() => setShowBatchSheet(false)}
          >
            <div className="qada-modal-viewport fixed flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="qada-modal-panel w-full max-w-sm rounded-3xl bg-[#FAF7F2] dark:bg-[#252622] border border-[#C6A15B]/30 shadow-2xl p-5 text-right"
              role="dialog" aria-modal="true" aria-labelledby="istighfar-batch-title"
              onClick={(e) => e.stopPropagation()}
              dir="rtl"
            >
              <div className="flex items-center justify-between mb-5">
                <h4 id="istighfar-batch-title" className="font-bold text-lg text-[#1D211E] dark:text-[#F6F1E7]">إضافة استغفار</h4>
                <button
                  type="button"
                  onClick={() => setShowBatchSheet(false)}
                  className="p-1.5 rounded-lg text-[#7E8C7F] hover:text-[#1D211E] dark:hover:text-[#F6F1E7]"
                  aria-label="إغلاق"
                >
                  <span className="text-xl leading-none">×</span>
                </button>
              </div>
              <p className="text-sm text-[#4A584C] dark:text-[#A9B7A3] mb-3">كم مرة استغفرت؟</p>
              <input
                autoFocus
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={batchAmount}
                onChange={(e) => setBatchAmount(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void (async () => {
                      if (!batchAmount.trim()) return;
                      const didSave = await recordIstighfarBatch(batchAmount);
                      if (didSave) {
                        setBatchSuccess(batchAmount.trim());
                        setBatchAmount('');
                        setShowBatchSheet(false);
                        setTimeout(() => setBatchSuccess(null), 1800);
                      }
                    })();
                  }
                }}
                placeholder="50"
                className="w-full rounded-2xl border border-[#C6A15B]/40 bg-white/80 dark:bg-[#1F2E24] px-4 py-3 text-center text-2xl font-bold text-[#1D211E] dark:text-[#F6F1E7] outline-none focus:ring-2 focus:ring-[#C6A15B]/40"
                aria-label="عدد الاستغفار"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!batchAmount.trim()) return;
                  const didSave = await recordIstighfarBatch(batchAmount);
                  if (didSave) {
                    setBatchSuccess(batchAmount.trim());
                    setBatchAmount('');
                    setShowBatchSheet(false);
                    setTimeout(() => setBatchSuccess(null), 1800);
                  }
                }}
                disabled={!batchAmount.trim()}
                className="w-full mt-4 py-3 rounded-2xl bg-[#C6A15B] text-[#18231C] font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
              >
                إضافة
              </button>
              <p className="text-[11px] text-[#7E8C7F] dark:text-[#A9B7A3] text-center mt-3">
                هذا العدد يُضاف إلى الهدف الشخصي فقط، ولا يغيّر عدّاد استغفار اليوم (70).
              </p>
            </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
      </ModalPortal>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════
// MAIN DHIKR PAGE WITH ANIMATED PILL SWITCHER
// ══════════════════════════════════════════════════════════════════
export const DhikrPage: React.FC = () => {
  const { adhkarFocus } = useApp();
  const [activeTab, setActiveTab] = useState<'adhkar' | 'istighfar' | 'dua'>(() => adhkarFocus || window.location.pathname === '/app/adhkar' ? 'adhkar' : window.location.pathname === '/app/istighfar' ? 'istighfar' : 'dua');

  const SUBTABS: Array<{ key: 'adhkar' | 'istighfar' | 'dua'; label: string }> = [
    { key: 'dua', label: 'الدعاء' },
    { key: 'adhkar', label: 'الأذكار' },
    { key: 'istighfar', label: 'الاستغفار' },
  ];

  return (
    <PageTransition className="qada-app-page qada-guide-dhikr compact-page text-right select-none" data-guide-page="dhikr">
      {/* Tab Switcher */}
      <div className="qada-segmented-control flex items-center gap-2 p-1 rounded-2xl bg-white/70 dark:bg-[#1F2E24] border border-[#C6A15B]/20 backdrop-blur-md" data-guide="dhikr">
        <div className="flex flex-1">
        {SUBTABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            aria-pressed={activeTab === tab.key}
            className="relative flex-1 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer select-none"
            style={{
              color: activeTab === tab.key ? 'var(--qada-primary)' : 'var(--qada-text-muted)',
            }}
          >
            {activeTab === tab.key && (
              <motion.div
                layoutId="dhikr-subtab-pill"
                className="absolute inset-0 rounded-xl bg-[#26352A]/10 dark:bg-[#C6A15B]/20 border border-[#C6A15B]/30"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        ))}
        </div>
        <FeatureHelp topic={activeTab === 'adhkar' ? 'adhkar' : activeTab === 'istighfar' ? 'istighfar' : 'dua'} />
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          className="dhikr-content"
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {activeTab === 'adhkar' && <AdhkarFeature />}
          {activeTab === 'istighfar' && <IstighfarCounter />}
          {activeTab === 'dua' && <PropheticDuaExperience />}
        </motion.div>
      </AnimatePresence>
    </PageTransition>
  );
};
