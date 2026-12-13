import { useState } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { useTranslation } from '@/lib/i18n';

export default function SupportTicketForm() {
  const { lang } = useAppStore();
  const { t } = useTranslation(lang);
  const [form, setForm] = useState({ sender_name: '', reply_contact: '', category: 'general', subject: '', message: '', trap: '' });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<'sent' | 'saved' | 'error' | null>(null);
  const update = (key: keyof typeof form, value: string) => setForm(previous => ({ ...previous, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('submit-support-ticket', { body: { ...form, platform: navigator.userAgent.slice(0, 80) } });
      if (error) throw error;
      setResult(data?.notificationSent ? 'sent' : 'saved');
      setForm({ sender_name: '', reply_contact: '', category: 'general', subject: '', message: '', trap: '' });
    } catch { setResult('error'); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-card/60 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2"><Label htmlFor="ticket-name">{t('supportTicketName')}</Label><Input id="ticket-name" required maxLength={120} value={form.sender_name} onChange={event => update('sender_name', event.target.value)} /></div>
        <div className="space-y-2"><Label htmlFor="ticket-contact">{t('supportTicketContact')}</Label><Input id="ticket-contact" maxLength={200} value={form.reply_contact} onChange={event => update('reply_contact', event.target.value)} /></div>
      </div>
      <div className="space-y-2"><Label>{t('supportTicketCategory')}</Label><Select value={form.category} onValueChange={value => update('category', value)}><SelectTrigger aria-label={t('supportTicketCategory')}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="general">{t('categoryGeneral')}</SelectItem><SelectItem value="account">{t('categoryAccount')}</SelectItem><SelectItem value="subscription">{t('categorySubscription')}</SelectItem><SelectItem value="privacy">{t('categoryPrivacy')}</SelectItem><SelectItem value="technical">{t('categoryTechnical')}</SelectItem></SelectContent></Select></div>
      <div className="space-y-2"><Label htmlFor="ticket-subject">{t('supportTicketSubject')}</Label><Input id="ticket-subject" required maxLength={200} value={form.subject} onChange={event => update('subject', event.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="ticket-message">{t('supportTicketMessage')}</Label><Textarea id="ticket-message" required maxLength={5000} rows={5} value={form.message} onChange={event => update('message', event.target.value)} /></div>
      <input aria-hidden="true" tabIndex={-1} autoComplete="off" className="hidden" value={form.trap} onChange={event => update('trap', event.target.value)} />
      <Button type="submit" disabled={busy} className="min-h-11 w-full"><Send />{busy ? '…' : t('supportTicketSubmit')}</Button>
      <div aria-live="polite">
        {result === 'sent' && <p className="text-sm text-primary">{t('supportTicketSuccess')}</p>}
        {result === 'saved' && <p className="text-sm text-primary">{t('supportTicketSaved')} / Owner email not confirmed.</p>}
        {result === 'error' && <p className="text-sm text-destructive">{t('supportError')}</p>}
      </div>
    </form>
  );
}
