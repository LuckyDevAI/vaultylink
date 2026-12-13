import { LifeBuoy } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import SupportChat from './SupportChat';
import SupportTicketForm from './SupportTicketForm';
import { useAppStore } from '@/stores/appStore';
import { useTranslation } from '@/lib/i18n';

export default function SupportPanel() {
  const { lang } = useAppStore();
  const { t } = useTranslation(lang);
  return (
    <section className="w-full space-y-5" aria-label={t('support')}>
      <div className="flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-lg bg-primary/15 text-primary"><LifeBuoy className="size-6" /></div>
        <div><h1 className="font-display text-2xl font-bold text-foreground">{t('support')}</h1><p className="text-sm text-muted-foreground">{t('supportSubtitle')}</p></div>
      </div>
      <Tabs defaultValue="chat">
        <TabsList className="grid h-auto min-h-11 w-full grid-cols-3"><TabsTrigger value="chat">{t('supportChat')}</TabsTrigger><TabsTrigger value="faq">FAQ</TabsTrigger><TabsTrigger value="contact">{t('supportContact')}</TabsTrigger></TabsList>
        <TabsContent value="chat" className="mt-4"><SupportChat /></TabsContent>
        <TabsContent value="contact" className="mt-4"><SupportTicketForm /></TabsContent>
        <TabsContent value="faq" className="mt-4">
          <Accordion type="single" collapsible className="rounded-xl border border-border bg-card/60 px-4">
            <AccordionItem value="delete"><AccordionTrigger>{t('faqDeleteQuestion')}</AccordionTrigger><AccordionContent className="space-y-3 leading-6 text-muted-foreground"><p>{t('faqDeleteAnswer')}</p><p lang="it">La cancellazione volontaria dell’account è immediata e irreversibile e NON dà diritto ad alcun rimborso, totale o parziale, dell’abbonamento in corso, fatti salvi i diritti inderogabili del consumatore e le regole dello store.</p><p lang="en">Voluntary account deletion is immediate and irreversible and does NOT entitle you to any full or partial refund of the current subscription, subject to mandatory consumer rights and store rules.</p></AccordionContent></AccordionItem>
            <AccordionItem value="plans"><AccordionTrigger>Solo Locale o Cloud Sync?</AccordionTrigger><AccordionContent className="text-muted-foreground">Solo Locale conserva i dati sul dispositivo. Cloud Sync salva online una copia cifrata per sincronizzare più dispositivi. / Solo Locale keeps data on your device. Cloud Sync stores an encrypted copy online across devices.</AccordionContent></AccordionItem>
            <AccordionItem value="pin"><AccordionTrigger>PIN dimenticato?</AccordionTrigger><AccordionContent className="text-muted-foreground">Il PIN non è recuperabile. Esporta regolarmente un backup cifrato e conserva il kit di emergenza. / The PIN cannot be recovered. Export encrypted backups and keep your recovery kit safe.</AccordionContent></AccordionItem>
          </Accordion>
        </TabsContent>
      </Tabs>
    </section>
  );
}
