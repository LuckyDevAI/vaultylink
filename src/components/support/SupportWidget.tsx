import { useState } from 'react';
import { CircleHelp } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import SupportPanel from './SupportPanel';
import { useAppStore } from '@/stores/appStore';
import { useTranslation } from '@/lib/i18n';

export default function SupportWidget() {
  const [open, setOpen] = useState(false);
  const { lang } = useAppStore();
  const { t } = useTranslation(lang);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t('support')} className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-50 flex size-12 items-center justify-center rounded-full border border-primary/40 bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105"><CircleHelp className="size-6" /></button>
      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[92dvh] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto border-border bg-background p-4 sm:p-6"><DialogTitle className="sr-only">{t('support')}</DialogTitle><SupportPanel /></DialogContent></Dialog>
    </>
  );
}
