import { useAppStore } from '@/stores/appStore';
import { useTranslation } from '@/lib/i18n';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import Seo from '@/components/Seo';
import securityContent from '@/content/security.json';

const COPY = {
  it: [
    ['1. Dati trattati','Solo Locale conserva link e preferiti sul dispositivo senza sincronizzarli online. Account, acquisti, assistenza e visite comportano trattamenti online. Cloud Sync invia una copia cifrata dell’archivio e metadati associati. La coda dell’estensione trasferisce URL, titolo e favicon prima dell’importazione.'],
    ['2. Memorie locali e analisi','Il browser conserva archivio, impostazioni, lingua e sessione in IndexedDB, localStorage e memorie equivalenti. Le analisi delle visite di Lovable registrano pagine, provenienza, paese, dispositivo, durata, prestazioni, errori e clic; non usano cookie e non conservano indirizzi IP. I dettagli restano 90 giorni e i riepiloghi un anno.'],
    ['3. Fornitori','Lovable Cloud gestisce account, sincronizzazione, funzioni ed email. Stripe gestisce i pagamenti. Google o Apple ricevono la richiesta quando usi il rispettivo accesso. Il testo inviato al chatbot è trattato dal servizio AI di Lovable e dal fornitore del modello. Non inviare password, PIN, chiavi o archivi personali.'],
    ['4. Crittografia e limiti','Il vault utilizza AES-256-GCM. Le garanzie e i limiti effettivi sono descritti nel documento Sicurezza; test automatici e cifratura non equivalgono a un audit o a una certificazione indipendente.'],
    ['5. Contatti e diritti','Per domande o richieste sui dati usa il modulo ticket nella pagina Supporto. Non includere segreti o archivi personali. Identità e recapiti completi del titolare, basi giuridiche, conservazione per categoria e procedure dei diritti devono essere verificati prima di dichiarare conclusa la valutazione privacy.'],
  ],
  en: [
    ['1. Data processing','Solo Locale keeps links and favorites on the device without online synchronization. Accounts, purchases, support and visits involve online processing. Cloud Sync sends an encrypted vault copy and associated metadata. The extension queue transfers URL, title and favicon before import.'],
    ['2. Local storage and analytics','The browser stores the vault, settings, language and session in IndexedDB, localStorage and equivalent stores. Lovable visit analytics record pages, referrer, country, device, duration, performance, errors and clicks; they use no cookies and retain no IP addresses. Details are kept for 90 days and daily summaries for one year.'],
    ['3. Providers','Lovable Cloud provides accounts, sync, functions and email. Stripe processes payments. Google or Apple receives the request when you use that sign-in method. Chat text is processed by Lovable AI and the model provider. Never submit passwords, PINs, keys or personal vaults.'],
    ['4. Encryption and limitations','The vault uses AES-256-GCM. Actual guarantees and limitations are described in the Security document; automated tests and encryption do not equal an independent audit or certification.'],
    ['5. Contact and rights','For data questions or requests, use the ticket form on the Support page. Do not include secrets or personal vaults. Controller identity and full contact details, legal bases, category-specific retention and rights procedures must be reviewed before privacy compliance is declared complete.'],
  ],
} as const;

export default function PrivacyPage() {
  const { lang, setView } = useAppStore();
  const { t } = useTranslation(lang);
  const sections = lang === 'it' ? COPY.it : COPY.en;
  return <div className="flex min-h-screen flex-col bg-background"><Seo title="Privacy Policy · Vaulty Link" description="Vaulty Link data processing, local storage, providers and privacy limitations." path="/privacy" /><SiteHeader showBack onBack={() => setView('landing')} /><main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12"><h1 className="text-3xl font-bold text-foreground">{t('privacyTitle')}</h1><p className="mt-2 text-xs text-muted-foreground">{t('privacyLastUpdate')}: 2026-12-13 · IT / EN</p><p className="mt-2 text-xs text-muted-foreground">{t('legalNotice')}</p><div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">{sections.map(([title,text]) => <section key={title}><h2 className="mb-2 text-lg font-semibold text-foreground">{title}</h2><p>{text}</p></section>)}<section id="infrastruttura" className="space-y-3 border-t border-border pt-6" lang="it"><h2 className="text-lg font-semibold text-foreground">6. Server e trasferimenti internazionali</h2><p className="font-medium text-primary">{securityContent.infrastructure.summary}</p><p>{securityContent.infrastructure.scope}</p><p>{securityContent.infrastructure.limits}</p><p>{securityContent.infrastructure.certification}</p></section></div></main><SiteFooter /></div>;
}
