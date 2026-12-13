import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import SupportPanel from '@/components/support/SupportPanel';
import Seo from '@/components/Seo';

export default function SupportPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Seo title="Supporto clienti · Vaulty Link" description="Assistente, FAQ e ticket di supporto Vaulty Link." path="/support" />
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8"><SupportPanel /></main>
      <SiteFooter />
    </div>
  );
}
