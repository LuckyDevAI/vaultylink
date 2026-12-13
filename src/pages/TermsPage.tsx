import { useAppStore } from '@/stores/appStore';
import { useTranslation } from '@/lib/i18n';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import Seo from '@/components/Seo';
import { NO_REFUND_EN, NO_REFUND_IT, TERMS_VERSION } from '@/lib/omni';

const COPY = {
  it: [
    ['1. Accettazione','Usando Vaulty Link accetti questi Termini e la Privacy Policy. Il primo accesso richiede un consenso esplicito e registrato con data e versione.'],
    ['2. Servizio e piani','Solo Locale Lifetime costa €49,90 una tantum, senza cloud né rinnovi. Cloud Sync offre 10 giorni gratuiti, poi €9,90/anno con rinnovo automatico salvo disdetta; è richiesto un metodo di pagamento.'],
    ['3. Responsabilità e backup','Custodisci PIN, password e backup cifrati. Il PIN non è recuperabile. La perdita delle credenziali locali può rendere impossibile accedere ai dati.'],
    ['4. Disdetta ed eliminazione','Disattivare il rinnovo è diverso dall’eliminare l’account. L’eliminazione è self-service in Account, irreversibile e soggetta alla protezione dell’ultimo amministratore. Le sottoscrizioni attive vengono verificate e cancellate prima della rimozione quando il provider lo consente.'],
    ['5. Disponibilità e modifiche','Il servizio è fornito come disponibile; non è garantita disponibilità ininterrotta. Aggiornamenti rilevanti dei termini richiedono una nuova accettazione della versione vigente.'],
  ],
  en: [
    ['1. Acceptance','By using Vaulty Link you accept these Terms and the Privacy Policy. First access requires explicit consent recorded with date and version.'],
    ['2. Service and plans','Solo Locale Lifetime costs €49.90 once, with no cloud or renewals. Cloud Sync offers 10 free days, then €9.90/year with automatic renewal unless cancelled; a payment method is required.'],
    ['3. Responsibility and backups','Protect your PIN, passwords and encrypted backups. The PIN cannot be recovered. Losing local credentials may make your data inaccessible.'],
    ['4. Cancellation and deletion','Disabling renewal is different from deleting your account. Deletion is self-service in Account, irreversible and subject to last-administrator protection. Active subscriptions are checked and cancelled before removal when the provider permits it.'],
    ['5. Availability and changes','The service is provided as available; uninterrupted availability is not guaranteed. Material term updates require acceptance of the current version.'],
  ],
} as const;

export default function TermsPage() {
  const { lang, setView } = useAppStore();
  const { t } = useTranslation(lang);
  const sections = lang === 'it' ? COPY.it : COPY.en;
  return <div className="flex min-h-screen flex-col bg-background"><Seo title="Termini di servizio · Vaulty Link" description="Terms for Vaulty Link plans, renewal and account deletion." path="/terms" /><SiteHeader showBack onBack={() => setView('landing')} /><main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12"><h1 className="text-3xl font-bold text-foreground">{t('termsTitle')}</h1><p className="mt-2 text-xs text-muted-foreground">{t('termsLastUpdate')}: 2026-12-13 · {t('version')} {TERMS_VERSION}</p><p className="mt-2 text-xs text-muted-foreground">{t('legalNotice')}</p><div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">{sections.map(([title,text]) => <section key={title}><h2 className="mb-2 text-lg font-semibold text-foreground">{title}</h2><p>{text}</p></section>)}<section className="rounded-lg border border-border bg-card p-4"><h2 className="mb-2 text-lg font-semibold text-foreground">6. No refund / Nessun rimborso</h2><p lang="it">{NO_REFUND_IT}</p><p lang="en" className="mt-3">{NO_REFUND_EN}</p></section></div></main><SiteFooter /></div>;
}
