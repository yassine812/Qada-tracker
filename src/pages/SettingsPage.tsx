import { FeatureHelp } from '../components/guide/FeatureHelp';
import React, { useRef, useState } from 'react';
import { Moon, Sun, Download, Upload, Trash2, Bell, Award, Compass, Database, Calculator, Edit3 } from 'lucide-react';
import { CompactDialog } from '../components/ui/CompactDialog';
import { ModalPortal } from '../components/ui/ModalPortal';
import { useApp } from '../context/AppContext';
import { EditCountersModal } from '../components/EditCountersModal';
import { RecalculateModal } from '../components/RecalculateModal';
import { PageTransition } from '../components/ui/MotionPrimitives';
import { NotificationSettings } from '../components/NotificationSettings';
import { REPLAY_GUIDE } from '../services/companionFeedback';
import { StreakCard } from '../components/streak/StreakFeatures';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, exportBackup, importBackup, resetAll } = useApp();

  const [isEditCountersOpen, setIsEditCountersOpen] = useState(false);
  const [isRecalculateOpen, setIsRecalculateOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await importBackup(file);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetConfirm = async () => {
    await resetAll();
    setIsResetConfirmOpen(false);
  };

  const currentTheme = settings?.theme === 'dark' ? 'dark' : 'light';

  const [panel, setPanel] = useState<'alerts' | 'streak' | 'data' | null>(null);
  const tools = [
    { label: 'الإشعارات', icon: Bell, run: () => setPanel('alerts') },
    { label: 'استمراريتي', icon: Award, run: () => setPanel('streak') },
    { label: 'تعديل الأرقام', icon: Edit3, run: () => setIsEditCountersOpen(true) },
    { label: 'إعادة الحساب', icon: Calculator, run: () => setIsRecalculateOpen(true) },
    { label: 'إدارة البيانات', icon: Database, run: () => setPanel('data') },
    { label: 'إعادة الجولة', icon: Compass, run: () => window.dispatchEvent(new Event(REPLAY_GUIDE)) },
  ];
  const setTheme = (theme: 'light' | 'dark') => {
    updateSettings({ theme });
    document.documentElement.classList.toggle('dark', theme === 'dark');
  };

  return (
    <PageTransition className="qada-app-page qada-guide-settings compact-page settings-home">
      <header className="compact-title">
        <h1>الإعدادات</h1>
        <img src="/bento/lantern.webp" alt="" />
      </header>
      <section data-guide="settings" className="theme-line">
        <h2>المظهر <FeatureHelp topic="theme" /></h2>
        <button type="button" aria-pressed={currentTheme === 'light'} onClick={() => setTheme('light')}><Sun size={17} /> فاتح</button>
        <button type="button" aria-pressed={currentTheme === 'dark'} onClick={() => setTheme('dark')}><Moon size={17} /> داكن</button>
      </section>
      <div className="settings-grid">
        {tools.map(({ label, icon: Icon, run }) => (
          <button key={label} type="button" onClick={run}>
            <span><Icon size={24} strokeWidth={1.8} /></span>{label}
          </button>
        ))}
      </div>
      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json,application/json" hidden />

      {panel === 'alerts' && <CompactDialog title="الإشعارات" onClose={() => setPanel(null)}>
        <div className="settings-alerts"><NotificationSettings /></div>
      </CompactDialog>}
      {panel === 'streak' && <CompactDialog title="استمراريتي" onClose={() => setPanel(null)}>
        <StreakCard profile />
      </CompactDialog>}
      {panel === 'data' && <CompactDialog title="إدارة البيانات" onClose={() => setPanel(null)}>
        <div className="data-actions" data-help="data">
          <div><button onClick={exportBackup}><Download size={19} /> تصدير نسخة احتياطية</button><FeatureHelp topic="backup" /></div>
          <div><button onClick={() => fileInputRef.current?.click()}><Upload size={19} /> استعادة نسخة احتياطية</button><FeatureHelp topic="restore" /></div>
          <div><button className="data-danger" onClick={() => setIsResetConfirmOpen(true)}><Trash2 size={19} /> حذف وتصفير البيانات</button><FeatureHelp topic="reset" /></div>
        </div>
        <p>سجلاتك محفوظة على جهازك. يمكنك تتبّع عباداتك وقراءة القرآن دون اتصال بعد التجهيز الأول. الصوت والتفسير الجديد يحتاجان إلى الإنترنت.</p>
      </CompactDialog>}
      {isResetConfirmOpen && <CompactDialog title="تأكيد حذف البيانات" onClose={() => setIsResetConfirmOpen(false)}>
        <p>هل أنت متأكد من رغبتك في مسح كافة السجلات؟ هذا الإجراء محلي ولا يمكن التراجع عنه إلا بوجود نسخة احتياطية.</p>
        <div className="prayer-actions">
          <button className="prayer-log" onClick={() => setIsResetConfirmOpen(false)}>إلغاء</button>
          <button className="prayer-log data-danger" onClick={handleResetConfirm}>تأكيد الحذف</button>
        </div>
      </CompactDialog>}

      <ModalPortal active={isEditCountersOpen || isRecalculateOpen}>
        <EditCountersModal isOpen={isEditCountersOpen} onClose={() => setIsEditCountersOpen(false)} />
        <RecalculateModal isOpen={isRecalculateOpen} onClose={() => setIsRecalculateOpen(false)} />
      </ModalPortal>
    </PageTransition>
  );
};
