import { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import { startAuthentication } from '@simplewebauthn/browser';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import SiteFooter from '@/components/SiteFooter';
import Seo from '@/components/Seo';
import { useTranslation, LANG_FLAGS, LANG_NAMES, type LangCode } from '@/lib/i18n';
import { useAppStore } from '@/stores/appStore';
import { validPassword } from '@/lib/omni';
import { toast } from 'sonner';

const GoogleLogo = () => <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;

export default function AuthPage({ onBack, onAuth }: { onBack: () => void; onAuth: () => void }) {
  const { lang, setLang } = useAppStore();
  const { t } = useTranslation(lang);
  const [mode, setMode] = useState<'login' | 'register' | 'recovery'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetSending, setResetSending] = useState(false);
  const [passkeyAvailable, setPasskeyAvailable] = useState(false);

  useEffect(() => {
    const recovery = window.location.pathname === '/reset-password' || window.location.hash.includes('type=recovery') || new URLSearchParams(window.location.search).get('type') === 'recovery';
    if (recovery) setMode('recovery');
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => { if (event === 'PASSWORD_RECOVERY') setMode('recovery'); });
    if (window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) {
      void window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(setPasskeyAvailable).catch(() => setPasskeyAvailable(false));
    }
    return () => subscription.unsubscribe();
  }, []);

  const handleEmailAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    if (mode === 'register' && !validPassword(password)) { toast.error(t('passwordRule')); return; }
    setLoading(true);
    try {
      if (mode === 'register') {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        toast.success(t('checkEmail'));
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onAuth();
      }
    } catch (error) { toast.error(error instanceof Error ? error.message : t('authError')); }
    finally { setLoading(false); }
  };

  const handleResetPassword = async () => {
    if (!email) { toast.error(t('email')); return; }
    setResetSending(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      if (error) throw error;
      toast.success(t('resetSent'));
    } catch { toast.error(t('authError')); }
    finally { setResetSending(false); }
  };

  const handleUpdatePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validPassword(newPassword) || newPassword !== confirmPassword) { toast.error(t('passwordRule')); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      sessionStorage.removeItem('vl_password_recovery');
      window.history.replaceState(null, '', '/auth');
      setMode('login');
      toast.success(t('passwordUpdated'));
    } catch { toast.error(t('authError')); }
    finally { setLoading(false); }
  };

  const oauth = async (provider: 'apple' | 'google') => {
    sessionStorage.setItem('vl_auth_return', sessionStorage.getItem('vl_auth_return') || '/vault');
    const { error } = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (error) toast.error(t('authError'));
  };

  const passkeyLogin = async () => {
    setLoading(true);
    try {
      const { data: optionsData, error: optionsError } = await supabase.functions.invoke('passkey-login', { body: { action: 'options' } });
      if (optionsError) throw optionsError;
      const response = await startAuthentication({ optionsJSON: optionsData.options });
      const { data, error } = await supabase.functions.invoke('passkey-login', { body: { action: 'verify', response } });
      if (error || !data?.token_hash) throw error ?? new Error('Passkey');
      const { error: sessionError } = await supabase.auth.verifyOtp({ token_hash: data.token_hash, type: 'email' });
      if (sessionError) throw sessionError;
      onAuth();
    } catch { toast.error(t('authError')); }
    finally { setLoading(false); }
  };

  const passwordInput = (id: string, value: string, setter: (value: string) => void, autocomplete: string) => (
    <div className="space-y-2"><Label htmlFor={id}>{t('password')}</Label><div className="relative"><Input id={id} autoComplete={autocomplete} type={showPassword ? 'text' : 'password'} value={value} onChange={event => setter(event.target.value)} className="min-h-11 bg-secondary pr-12" required /><Button type="button" variant="ghost" size="icon" aria-label={showPassword ? t('hidePassword') : t('showPassword')} onClick={() => setShowPassword(!showPassword)} className="absolute right-1 top-1/2 size-10 -translate-y-1/2">{showPassword ? <EyeOff /> : <Eye />}</Button></div></div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex flex-1 items-center justify-center p-4 py-10">
        <div className="w-full max-w-sm space-y-6">
          <Seo title={mode === 'register' ? `${t('register')} · Vaulty Link` : `${t('login')} · Vaulty Link`} description="Vaulty Link secure account access" path={mode === 'recovery' ? '/reset-password' : '/auth'} />
          <div className="flex items-center justify-between gap-3"><Button variant="ghost" size="icon" onClick={onBack} aria-label={t('back')} className="size-11"><ArrowLeft /></Button><Select value={lang} onValueChange={value => setLang(value as LangCode)}><SelectTrigger aria-label={t('language')} className="min-h-11 w-[150px]"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(LANG_NAMES).map(([code, name]) => <SelectItem key={code} value={code}>{LANG_FLAGS[code as LangCode]} {name}</SelectItem>)}</SelectContent></Select></div>
          <div><h1 className="text-2xl font-bold text-foreground">{mode === 'recovery' ? t('resetPassword') : mode === 'register' ? t('register') : t('login')}</h1><p className="text-sm text-muted-foreground">Vaulty Link Cloud Sync</p></div>
          {mode === 'recovery' ? (
            <form onSubmit={handleUpdatePassword} className="space-y-4">{passwordInput('new-password', newPassword, setNewPassword, 'new-password')}{passwordInput('confirm-password', confirmPassword, setConfirmPassword, 'new-password')}<p className="text-xs text-muted-foreground">{t('passwordRule')}</p><Button type="submit" disabled={loading || !validPassword(newPassword) || newPassword !== confirmPassword} className="min-h-11 w-full"><KeyRound />{t('resetPassword')}</Button></form>
          ) : (
            <>
              <div className="space-y-3">
                <Button className="min-h-11 w-full justify-center gap-3 border border-white bg-white text-black hover:bg-white/90" onClick={() => void oauth('apple')} disabled={loading}>{t('continueApple')}</Button>
                <Button className="min-h-11 w-full justify-center gap-3 border border-[#8E918F] bg-[#131314] font-medium text-[#E3E3E3] hover:bg-[#131314]/90" onClick={() => void oauth('google')} disabled={loading}><GoogleLogo />{t('continueGoogle')}</Button>
              </div>
              <div className="flex items-center gap-3"><Separator className="flex-1" /><span className="text-xs text-muted-foreground">or</span><Separator className="flex-1" /></div>
              <form onSubmit={handleEmailAuth} className="space-y-4"><div className="space-y-2"><Label htmlFor="auth-email">{t('email')}</Label><Input id="auth-email" autoComplete="email" type="email" value={email} onChange={event => setEmail(event.target.value)} className="min-h-11 bg-secondary" required /></div>{passwordInput('auth-password', password, setPassword, mode === 'login' ? 'current-password' : 'new-password')}{mode === 'register' && <p className="text-xs text-muted-foreground">{t('passwordRule')}</p>}<Button type="submit" disabled={loading} className="min-h-11 w-full"><Mail />{mode === 'login' ? t('signIn') : t('register')}</Button></form>
              {passkeyAvailable && <Button variant="outline" onClick={passkeyLogin} disabled={loading} className="min-h-11 w-full"><Lock />{t('passkeyLogin')}</Button>}
              {mode === 'login' && <Button type="button" variant="link" onClick={handleResetPassword} disabled={resetSending} className="min-h-11 w-full">{t('forgotPassword')}</Button>}
              <Button variant="ghost" onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="min-h-11 w-full">{mode === 'login' ? t('register') : t('signIn')}</Button>
              <p className="text-center text-xs text-muted-foreground"><a href="/terms" className="underline">{t('termsOfService')}</a>{' · '}<a href="/privacy" className="underline">{t('privacyPolicy')}</a></p>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
