import React, { useState, useCallback, useRef, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RefreshCw,
  Copy,
  Check,
  Heart,
  BookOpen,
  Search,
  Share2,
  Calendar,
  X,
  Sparkles,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { usePropheticDuas } from '../../hooks/usePropheticDuas';
import { useApp } from '../../context/AppContext';
import { playSoftClickSound, triggerHaptic } from '../../utils/streak';
import { TactileButton } from '../ui/MotionPrimitives';
import { CompactDialog } from '../ui/CompactDialog';
import { ModalPortal } from '../ui/ModalPortal';
import { PROPHETIC_DUAS_BOOK_META } from '../../data/propheticDuas';
import { formatArabicNumber } from '../../utils/calculator';

export const PropheticDuaExperience: React.FC = () => {
  const { settings, showToast } = useApp();
  const {
    currentDua,
    dailyDua,
    shownCount,
    totalCount,
    cycleNumber,
    isFavorite,
    favorites,
    searchQuery,
    searchResults,
    setSearchQuery,
    nextDua,
    selectDuaById,
    toggleFavorite,
  } = usePropheticDuas();

  const [showSource, setShowSource] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showFavoritesModal, setShowFavoritesModal] = useState(false);
  const [showBookInfoModal, setShowBookInfoModal] = useState(false);
  const [currentRepetition, setCurrentRepetition] = useState(0);
  const duaStartRef = useRef<HTMLDivElement>(null);
  const focusAfterSelection = useRef(false);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const focusDuaStart = useCallback(() => {
    const node = duaStartRef.current;
    if (!node || node.dataset.duaId !== String(currentDua.id) || !focusAfterSelection.current) return;
    focusAfterSelection.current = false;
    node.focus({ preventScroll: true });
    node.scrollTop = 0;
  }, [currentDua.id]);

  const targetRepetition = currentDua.repetition || 1;

  // Handle next Dua with audio/haptic feedback
  const handleNext = useCallback(() => {
    if (settings?.soundEnabled) playSoftClickSound();
    if (settings?.hapticsEnabled) triggerHaptic();
    setCurrentRepetition(0);
    focusAfterSelection.current = true;
    nextDua();
  }, [nextDua, settings]);

  // Handle favorite toggle with feedback
  const handleToggleFavorite = useCallback(() => {
    if (settings?.soundEnabled) playSoftClickSound();
    if (settings?.hapticsEnabled) triggerHaptic();
    toggleFavorite();
    showToast(
      isFavorite ? 'تمت الإزالة من الأدعية المفضلة' : 'تمت الإضافة إلى الأدعية المفضلة ❤️',
      'info'
    );
  }, [isFavorite, settings, showToast, toggleFavorite]);

  // Handle copy with full attribution
  const handleCopy = useCallback(async () => {
    const textToCopy = `« ${currentDua.arabic} »\n\nالمصدر: ${currentDua.source} (${currentDua.hadithNumber})\nعن ${currentDua.narrator}\n[من كتاب ${PROPHETIC_DUAS_BOOK_META.sourceBook} للشيخ ${PROPHETIC_DUAS_BOOK_META.compiler}]`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      showToast('تم نسخ الدعاء ومصدره إلى الحافظة', 'success');
      setTimeout(() => setIsCopied(false), 2200);
    } catch {
      showToast('تعذر نسخ الدعاء', 'error');
    }
  }, [currentDua, showToast]);

  // Handle share (Web Share API)
  const handleShare = useCallback(async () => {
    const textToShare = `« ${currentDua.arabic} »\n\nالمصدر: ${currentDua.source} (${currentDua.hadithNumber})\nعن ${currentDua.narrator}\n[من أدعية النبي ﷺ — تطبيق قضاء]`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `دعاء نبوي: ${currentDua.title}`,
          text: textToShare,
        });
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          handleCopy();
        }
      }
    } else {
      handleCopy();
    }
  }, [currentDua, handleCopy]);

  // Jump to today's Prophetic Dua
  const handleJumpToDaily = useCallback(() => {
    if (settings?.soundEnabled) playSoftClickSound();
    if (settings?.hapticsEnabled) triggerHaptic();
    focusAfterSelection.current = true;
    selectDuaById(dailyDua.id);
    setCurrentRepetition(0);
    showToast(`دعاء اليوم: ${dailyDua.title}`, 'info');
  }, [dailyDua, selectDuaById, settings, showToast]);

  const isCurrentDailyDua = currentDua.id === dailyDua.id;

  return (
    <div className="short-reader dua-reading" dir="rtl">
      <div className="reader-actions">
        <strong>أدعية النبي ﷺ</strong>
        <button type="button" aria-label="دعاء اليوم" aria-pressed={isCurrentDailyDua} onClick={handleJumpToDaily}><Calendar size={18} /></button>
        <button type="button" aria-label="الأدعية المفضلة" onClick={() => setShowFavoritesModal(true)}><Heart size={18} /></button>
        <button type="button" aria-label="بحث في الأدعية" onClick={() => setShowSearchModal(true)}><Search size={18} /></button>
        <button type="button" aria-label="معلومات الكتاب" onClick={() => setShowBookInfoModal(true)}><Info size={18} /></button>
      </div>
      <motion.div className="reading-text" key={currentDua.id} ref={duaStartRef} data-dua-id={currentDua.id}
        tabIndex={0} initial={{opacity:.55}} animate={{opacity:1}} transition={{duration:.2}} onAnimationComplete={focusDuaStart}>
        <h3>{currentDua.title}</h3>
        <p className={`font-spiritual-serif${currentDua.arabic.length > 230 ? ' long-passage' : ''}`}>« {currentDua.arabic} »</p>
      </motion.div>
      <div className="reader-actions reader-attribution">
        <button type="button" onClick={() => setShowSource(true)}><BookOpen size={16} /> المصدر</button>
        {targetRepetition > 1 && <button type="button" aria-label="تكرار الدعاء" disabled={currentRepetition >= targetRepetition}
          onClick={() => {
            if (settings?.soundEnabled) playSoftClickSound();
            if (settings?.hapticsEnabled) triggerHaptic();
            setCurrentRepetition(n => n + 1);
            if (currentRepetition + 1 === targetRepetition) showToast('تقبل الله منك ورد هذا الدعاء المبارك 🌿', 'success');
          }}>
          {currentRepetition >= targetRepetition ? <CheckCircle2 size={16} /> : <Sparkles size={16} />}
          <bdi dir="ltr">{currentRepetition} / {targetRepetition}</bdi>
        </button>}
        <bdi dir="ltr">{shownCount} / {totalCount}</bdi>
      </div>
      <div className="reader-actions">
        <TactileButton onClick={handleNext} className="reader-primary"><RefreshCw size={17} /> دعاء آخر</TactileButton>
        <button type="button" aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'} aria-pressed={isFavorite} onClick={handleToggleFavorite}>
          <Heart size={19} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
        <button type="button" aria-label="نسخ الدعاء ومصدره" onClick={handleCopy}>{isCopied ? <Check size={18} /> : <Copy size={18} />}</button>
        <button type="button" aria-label="مشاركة الدعاء" onClick={handleShare}><Share2 size={18} /></button>
      </div>
      {showSource && <CompactDialog title="مصدر الدعاء" onClose={() => setShowSource(false)}>
        <h3>{currentDua.title}</h3>
        <p>{currentDua.source} · {currentDua.hadithNumber} · {currentDua.authenticity}</p>
        <p>عن {currentDua.narrator}</p>
        {currentDua.footnote && <p>{currentDua.footnote}</p>}
        <p>{currentDua.category} · الدعاء {currentDua.number} · الدورة {cycleNumber}</p>
      </CompactDialog>}
      <ModalPortal active={showSearchModal || showFavoritesModal || showBookInfoModal}>
      {/* ════════ SEARCH MODAL / SHEET ════════ */}
      <AnimatePresence>
        {showSearchModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl bg-white dark:bg-[#1F2E24] border border-[#C6A15B]/30 shadow-2xl overflow-hidden"
              dir="rtl"
            >
              {/* Header */}
              <div className="p-4 border-b border-black/5 dark:border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#C6A15B]" />
                  <h3 className="font-bold text-sm text-[#1D211E] dark:text-[#F6F1E7]">
                    البحث في الأدعية النبوية ({formatArabicNumber(totalCount)} دعاء)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSearchModal(false)}
                  className="p-1 rounded-lg text-[#7E8C7F] hover:text-[#1D211E] dark:hover:text-[#F6F1E7]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Input */}
              <div className="p-4 border-b border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02]">
                <div className="relative">
                  <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7E8C7F]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث بالنص، الراوي، البخاري، مسلم، الاستغفار..."
                    autoFocus
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-[#18231C] border border-[#C6A15B]/20 text-xs text-[#1D211E] dark:text-[#F6F1E7] placeholder:text-[#7E8C7F]/70 focus:outline-none focus:border-[#C6A15B]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#7E8C7F]"
                    >
                      مسح
                    </button>
                  )}
                </div>
              </div>

              {/* Results List */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2 qada-scroll-thin">
                {searchResults.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#7E8C7F]">
                    لم يتم العثور على نتائج مطابقة لـ «{searchQuery}»
                  </div>
                ) : (
                  searchResults.map((dua) => (
                    <button
                      key={dua.id}
                      type="button"
                      onClick={() => {
                        focusAfterSelection.current = true;
                        setCurrentRepetition(0);
                        selectDuaById(dua.id);
                        setShowSearchModal(false);
                      }}
                      className={`w-full text-right p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        dua.id === currentDua.id
                          ? 'bg-[#C6A15B]/15 border-[#C6A15B]'
                          : 'bg-black/[0.02] dark:bg-white/[0.02] border-black/5 dark:border-white/5 hover:border-[#C6A15B]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-bold text-[#C6A15B]">
                          دعاء #{formatArabicNumber(dua.number)} • {dua.title}
                        </span>
                        <span className="text-[9px] text-[#7E8C7F]">{dua.source}</span>
                      </div>
                      <p className="font-spiritual-serif text-xs leading-relaxed text-[#1D211E] dark:text-[#F6F1E7] line-clamp-2">
                        {dua.arabic}
                      </p>
                      <div className="mt-2 text-[9px] text-[#7E8C7F] flex items-center gap-2">
                        <span>عن {dua.narrator}</span>
                        <span>•</span>
                        <span>{dua.category}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ════════ FAVORITES MODAL / SHEET ════════ */}
      <AnimatePresence>
        {showFavoritesModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-3xl bg-white dark:bg-[#1F2E24] border border-[#C6A15B]/30 shadow-2xl overflow-hidden"
              dir="rtl"
            >
              {/* Header */}
              <div className="p-4 border-b border-black/5 dark:border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-500 fill-current" />
                  <h3 className="font-bold text-sm text-[#1D211E] dark:text-[#F6F1E7]">
                    الأدعية النبوية المفضلة ({favorites.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFavoritesModal(false)}
                  className="p-1 rounded-lg text-[#7E8C7F] hover:text-[#1D211E] dark:hover:text-[#F6F1E7]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Favorites List */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2 qada-scroll-thin">
                {favorites.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <Heart className="w-10 h-10 text-[#7E8C7F]/40 mx-auto" />
                    <p className="text-xs text-[#7E8C7F]">
                      لم تقم بحفظ أي أدعية نبوية في المفضلة بعد.
                    </p>
                    <p className="text-[11px] text-[#7E8C7F]/70">
                      اضغط على زر القلب لحفظ أي دعاء والرجوع إليه بسرعة.
                    </p>
                  </div>
                ) : (
                  favorites.map((dua) => (
                    <div
                      key={dua.id}
                      className="p-3.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 flex items-start justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          focusAfterSelection.current = true;
                          setCurrentRepetition(0);
                          selectDuaById(dua.id);
                          setShowFavoritesModal(false);
                        }}
                        className="flex-1 text-right cursor-pointer"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold text-[#C6A15B]">
                            دعاء #{formatArabicNumber(dua.number)} • {dua.title}
                          </span>
                        </div>
                        <p className="font-spiritual-serif text-xs leading-relaxed text-[#1D211E] dark:text-[#F6F1E7] line-clamp-2">
                          {dua.arabic}
                        </p>
                        <span className="text-[9px] text-[#7E8C7F] mt-1 block">
                          المصدر: {dua.source}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleFavorite(dua.id)}
                        title="إزالة من المفضلة"
                        className="p-2 text-rose-500 hover:text-rose-600 transition-colors"
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ════════ BOOK SOURCE INFO MODAL ════════ */}
      <AnimatePresence>
        {showBookInfoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md p-6 rounded-3xl bg-white dark:bg-[#1F2E24] border border-[#C6A15B]/30 shadow-2xl text-right space-y-4"
              dir="rtl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#C6A15B]" />
                  <h3 className="font-bold text-base text-[#1D211E] dark:text-[#F6F1E7]">
                    توثيق مصدر الأدعية
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBookInfoModal(false)}
                  className="p-1 text-[#7E8C7F] hover:text-[#1D211E] dark:hover:text-[#F6F1E7]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs text-[#7E8C7F] dark:text-[#A9B7A3] leading-relaxed">
                <p>
                  مأخوذة بكاملها وبنصها المحقق من كتاب:
                  <br />
                  <strong className="text-sm text-[#1D211E] dark:text-[#F6F1E7]">
                    «{PROPHETIC_DUAS_BOOK_META.sourceBook}»
                  </strong>
                </p>
                <p>
                  تأليف فضيلة الشيخ المحدّث العلامة:
                  <br />
                  <strong className="text-sm text-[#C6A15B]">
                    {PROPHETIC_DUAS_BOOK_META.compiler}
                  </strong>
                  <br />
                  <span className="text-[10px]">
                    المدرِّس بالمسجد النبوي الشريف ورئيس الجامعة الإسلامية بالمدينة المنورة سابقاً.
                  </span>
                </p>
                <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-[11px]">
                  ✓ تضم المجموعة <strong>29 دعاءً نبوياً صحيحاً ثابتاً</strong> من الصحيحين وكتب السنة المشرفة، محققة وموثقة بالرواة وأرقام الأحاديث الأصلية.
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowBookInfoModal(false)}
                className="w-full py-2.5 rounded-xl bg-[#26352A] dark:bg-[#C6A15B] text-[#F6F1E7] dark:text-[#18231C] text-xs font-bold"
              >
                إغلاق
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </ModalPortal>
    </div>
  );
};
