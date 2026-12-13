import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ShieldCheck, ChevronLeft, ChevronRight, Fingerprint } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { useTranslation } from '@/lib/i18n';
import { BIOMETRIC_GATE_KEY, NO_REFUND_EN, NO_REFUND_IT, OMNI_REPLAY_EVENT, TERMS_VERSION } from '@/lib/omni';
import { hasBiometricEnrollment, verifyBiometricGate } from '@/hooks/useBiometric';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';

type Preferences = {
  terms_accepted: boolean;
  no_refund_policy_accepted: boolean;
  terms_version: string | null;
  onboarding_completed: boolean;
};
type Stage = 'loading' | 'biometric' | 'consent' | 'tutorial' | 'ready' | 'anonymous';

export default function AccessGate({ children, requireAuth = false }: { children: ReactNode; requireAuth?: boolean }) {
  const { lang, setView } = useAppStore();
  const { t } = useTranslation(lang);
  const [stage, setStage] = useState<Stage>('loading');
  const [userId, setUserId] = useState<string | null>(null);
  const [terms, setTerms] = useState(false);
  const [noRefund, setNoRefund] = useState(false);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setStage('loading');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      if (requireAuth) {
        sessionStorage.setItem('vl_auth_return', window.location.pathname);
        setView('auth');
      }
      setStage(requireAuth ? 'loading' : 'anonymous');
      return;
    }
    setUserId(user.id);
    const { data } = await supabase.from('user_preferences').select('terms_accepted,no_refund_policy_accepted,terms_version,onboarding_completed').eq('user_id', user.id).maybeSingle();
    const preferences = data as Preferences | null;
    if (await hasBiometricEnrollment() && sessionStorage.getItem(BIOMETRIC_GATE_KEY) !== 'passed') {
      setStage('biometric');
      return;
    }
    if (!preferences?.terms_accepted || !preferences.no_refund_policy_accepted || preferences.terms_version !== TERMS_VERSION) setStage('consent');
    else if (!preferences.onboarding_completed) setStage('tutorial');
    else setStage('ready');
  }, [requireAuth, setView]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const replay = () => { if (userId) { setStep(0); setStage('tutorial'); } };
    window.addEventListener(OMNI_REPLAY_EVENT, replay);
    return () => window.removeEventListener(OMNI_REPLAY_EVENT, replay);
  }, [userId]);

  const accept = async () => {
    if (!userId || !terms || !noRefund) return;
    setBusy(true); setError('');
    const { error: saveError } = await supabase.from('user_preferences').upsert({
      user_id: userId, lang, terms_accepted: true, no_refund_policy_accepted: true,
      terms_accepted_at: new Date().toISOString(), terms_version: TERMS_VERSION,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    if (saveError) setError(t('consentError')); else setStage('tutorial');
    setBusy(false);
  };

  const finishTutorial = async () => {
    if (!userId) return;
    setBusy(true); setError('');
    const { error: saveError } = await supabase.from('user_preferences').upsert({ user_id: userId, lang, onboarding_completed: true, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (saveError) setError(t('consentError')); else setStage('ready');
    setBusy(false);
  };

  if (stage === 'anonymous' || stage === 'ready') return <>{children}</>;
  if (stage === 'loading') return <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground" role="status">Vaulty Link…</div>;

  if (stage === 'biometric') return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <section className="w-full max-w-md space-y-5 rounded-xl border border-border bg-card p-6 text-center">
        <Fingerprint className="mx-auto size-12 text-primary" /><h1 className="text-2xl font-bold">{t('biometricUnlock')}</h1>
        <Button className="min-h-11 w-full" onClick={async () => { setBusy(true); const ok = await verifyBiometricGate(); if (ok) { sessionStorage.setItem(BIOMETRIC_GATE_KEY, 'passed'); await load(); } else setError(t('biometricError')); setBusy(false); }} disabled={busy}>{t('biometricUnlock')}</Button>
        <Button variant="ghost" className="min-h-11 w-full" onClick={async () => { await supabase.auth.signOut(); setView('auth'); }}>{t('otherSignIn')}</Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </section>
    </main>
  );

  if (stage === 'consent') return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 py-10">
      <section className="w-full max-w-2xl space-y-5 rounded-xl border border-border bg-card p-6" aria-labelledby="consent-title">
        <ShieldCheck className="size-9 text-primary" /><h1 id="consent-title" className="text-2xl font-bold text-foreground">{t('consentTitle')}</h1>
        <div className="flex gap-4 text-sm"><a href="/terms" onClick={event => { event.preventDefault(); setView('terms'); }} className="text-primary underline">{t('termsOfService')}</a><a href="/privacy" onClick={event => { event.preventDefault(); setView('privacy'); }} className="text-primary underline">{t('privacyPolicy')}</a></div>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6"><Checkbox checked={terms} onCheckedChange={value => setTerms(value === true)} /><span>{t('consentTerms')}</span></label>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-6"><Checkbox checked={noRefund} onCheckedChange={value => setNoRefund(value === true)} /><span>{t('consentNoRefund')}</span></label>
        <div className="rounded-lg bg-secondary/60 p-3 text-xs leading-5 text-muted-foreground"><p lang="it">{NO_REFUND_IT}</p><p lang="en" className="mt-2">{NO_REFUND_EN}</p></div>
        <Button className="min-h-11 w-full" disabled={!terms || !noRefund || busy} onClick={accept}>{t('consentAccept')}</Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </section>
    </main>
  );

  const steps = [1, 2, 3, 4, 5].map(number => ({ title: t(`tour${number}Title`), body: t(`tour${number}Body`) }));
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <section className="w-full max-w-xl space-y-6 rounded-xl border border-border bg-card p-6" aria-labelledby="tour-title">
        <p className="font-mono text-xs text-primary">{step + 1} / {steps.length}</p><Progress value={(step + 1) * 20} />
        <h1 id="tour-title" className="text-2xl font-bold text-foreground">{steps[step].title}</h1><p className="leading-7 text-muted-foreground">{steps[step].body}</p>
        <div className="flex flex-wrap justify-between gap-2"><Button variant="outline" className="min-h-11" disabled={!step || busy} onClick={() => setStep(step - 1)}><ChevronLeft />{t('tourBack')}</Button><Button variant="ghost" className="min-h-11" disabled={busy} onClick={finishTutorial}>{t('tourSkip')}</Button><Button className="min-h-11" disabled={busy} onClick={() => step < steps.length - 1 ? setStep(step + 1) : void finishTutorial()}>{step < steps.length - 1 ? t('tourNext') : t('tourDone')}<ChevronRight /></Button></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </section>
    </main>
  );
}
