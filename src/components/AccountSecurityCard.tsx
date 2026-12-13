import { useEffect, useState } from 'react';
import { KeyRound, RefreshCw, Trash2 } from 'lucide-react';
import { startRegistration } from '@simplewebauthn/browser';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { useTranslation } from '@/lib/i18n';
import { NO_REFUND_EN, NO_REFUND_IT } from '@/lib/omni';
import { useBiometric } from '@/hooks/useBiometric';
import { toast } from 'sonner';

export default function AccountSecurityCard({ onRefresh }: { onRefresh: () => Promise<void> }) {
  const { lang, setView } = useAppStore();
  const { t } = useTranslation(lang);
  const biometric = useBiometric();
  const [passkeyAvailable, setPasskeyAvailable] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) void window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(setPasskeyAvailable).catch(() => setPasskeyAvailable(false));
  }, []);

  const registerPasskey = async () => {
    setBusy(true);
    try {
      const { data: optionsData, error: optionsError } = await supabase.functions.invoke('passkey-register', { body: { action: 'options' } });
      if (optionsError) throw optionsError;
      const response = await startRegistration({ optionsJSON: optionsData.options });
      const { error } = await supabase.functions.invoke('passkey-register', { body: { action: 'verify', response, deviceName: navigator.userAgent.slice(0, 120) } });
      if (error) throw error;
      toast.success(t('passkeyRegistered'));
    } catch { toast.error(t('authError')); }
    finally { setBusy(false); }
  };

  const deleteAccount = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('delete-account', { body: {} });
      if (error || !data?.ok) throw error ?? new Error(data?.error);
      await biometric.disable();
      indexedDB.deleteDatabase('vaultlink');
      Object.keys(localStorage).filter(key => key.startsWith('vl_') || key.startsWith('vaultlink-')).forEach(key => localStorage.removeItem(key));
      sessionStorage.clear();
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      setView('landing');
    } catch { toast.error(t('deleteError')); }
    finally { setBusy(false); setConfirmOpen(false); }
  };

  return (
    <Card className="space-y-4 border-border bg-card p-6">
      <h2 className="text-lg font-semibold text-foreground">{t('settings')}</h2>
      {passkeyAvailable && <Button variant="outline" onClick={registerPasskey} disabled={busy} className="min-h-11 w-full sm:w-auto"><KeyRound />{t('passkeyRegister')}</Button>}
      <Button variant="outline" onClick={async () => { await onRefresh(); toast.success(t('purchasesRestored')); }} className="min-h-11 w-full sm:w-auto"><RefreshCw />{t('restorePurchases')}</Button>
      <div className="border-t border-border pt-4"><Button variant="destructive" onClick={() => { setAcknowledged(false); setConfirmOpen(true); }} className="min-h-11 w-full sm:w-auto"><Trash2 />{t('deleteAccount')}</Button></div>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}><AlertDialogContent className="border-border bg-card"><AlertDialogHeader><AlertDialogTitle>{t('deleteAccount')}</AlertDialogTitle><AlertDialogDescription asChild><div className="space-y-3 leading-6"><p>{t('deleteWarning')}</p><p lang="it">{NO_REFUND_IT}</p><p lang="en">{NO_REFUND_EN}</p></div></AlertDialogDescription></AlertDialogHeader><label className="flex min-h-11 items-start gap-3 text-sm"><Checkbox checked={acknowledged} onCheckedChange={value => setAcknowledged(value === true)} /><span>{t('deleteAcknowledge')}</span></label><AlertDialogFooter><AlertDialogCancel className="min-h-11">{t('cancel')}</AlertDialogCancel><AlertDialogAction disabled={!acknowledged || busy} onClick={event => { event.preventDefault(); void deleteAccount(); }} className="min-h-11 bg-destructive text-destructive-foreground">{t('deleteConfirm')}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </Card>
  );
}
