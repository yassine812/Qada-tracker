import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Heart, ChevronLeft } from 'lucide-react';
import { AdhkarCategory, AdhkarItem } from '../../types';
import { ADHKAR_CATEGORY_LIST, getAdhkarItemById } from '../../data/adhkar';
import { UseAdhkarResult } from '../../hooks/useAdhkar';
import { TactileButton } from '../ui/MotionPrimitives';
import { CompactDialog } from '../ui/CompactDialog';

interface AdhkarHomeProps {
  adhkar: UseAdhkarResult;
  onOpenCategory: (category: AdhkarCategory, opts?: { initialItemId?: string }) => void;
}

const CATEGORY_META = ADHKAR_CATEGORY_LIST;
const categoryArt = { morning: 'sun', evening: 'lantern', sleep: 'moon' };

export const AdhkarHome: React.FC<AdhkarHomeProps> = ({
  adhkar,
  onOpenCategory,
}) => {
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const favoriteItems = useMemo(
    () =>
      adhkar.favorites
        .map((id) => getAdhkarItemById(id))
        .filter((item): item is AdhkarItem => Boolean(item)),
    [adhkar.favorites]
  );

  const completedWirds = CATEGORY_META.filter(
    (c) => adhkar.getCategoryProgress(c.category).completed === adhkar.getCategoryProgress(c.category).total
  ).length;

  return (
    <div className="qada-adhkar-home" dir="rtl">
      <header className="compact-title">
        <div><h1>أذكار اليوم</h1><p>أتممت {completedWirds} من {CATEGORY_META.length} أوراد</p></div>
        <img src="/bento/beads.webp" alt="" />
      </header>

      {/* ═══════ CATEGORY CARDS ═══════ */}
      <div className="qada-adhkar-library qada-adhkar-category-grid">
        {CATEGORY_META.map((cat) => {
          const progress = adhkar.getCategoryProgress(cat.category);
          const isComplete = progress.completed === progress.total && progress.total > 0;
          return (
            <TactileButton
              key={cat.category}
              onClick={() => onOpenCategory(cat.category)}
              ariaLabel={`ورد ${cat.title}`}
              className="qada-surface-card qada-adhkar-category-tile w-full bg-white dark:bg-[#1F2E24] border border-[#C6A15B]/20 shadow-sm hover:border-[#C6A15B]/50 transition-all group cursor-pointer"
            >
              <motion.div
                initial={{ rotate: -8 }}
                whileHover={{ rotate: 6, scale: 1.04 }}
                transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                className="qada-adhkar-category-icon"
              >
                <img src={`/bento/${categoryArt[cat.category]}.webp`} alt="" />
              </motion.div>
              <h3 className="text-sm font-bold font-landing-display text-[#1D211E] dark:text-[#F6F1E7]">{cat.title}</h3>
              <span className="qada-adhkar-category-description">{cat.description}</span>
              <span className={`qada-adhkar-category-count${isComplete ? ' is-complete' : ''}`}>
                {isComplete ? <Check className="w-3 h-3" /> : null}
                {progress.completed} / {progress.total}
              </span>
            </TactileButton>
          );
        })}

      </div>

      <button className="adhkar-favorites" type="button" onClick={() => setFavoritesOpen(true)}>
        <Heart size={19} /> أذكاري المفضّلة <b>{favoriteItems.length}</b><ChevronLeft size={16} />
      </button>
      {favoritesOpen && <CompactDialog title="أذكاري المفضّلة" onClose={() => setFavoritesOpen(false)}>
        {favoriteItems.length === 0 && <p>اضغط على القلب أثناء القراءة لحفظ الذكر هنا.</p>}
        {favoriteItems.map(item => (
          <button className="worship-line w-full" key={item.id} type="button"
            onClick={() => { setFavoritesOpen(false); onOpenCategory(item.category, { initialItemId: item.id }); }}>
            {item.title} <ChevronLeft size={16} />
          </button>
        ))}
      </CompactDialog>}
    </div>
  );
};
