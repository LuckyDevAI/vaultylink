import { useState, type ReactNode } from "react";
import { LANGUAGES, directionFor, type Lang, type Role, canUseDashboard } from "./omni-core";
// Componenti di riferimento, non installati nell'app. Tradurre tutte le etichette
// tramite t(); t viene fornita dal dizionario del progetto.
type T = (key: string) => string;
export function OmniLanguageSelect({ lang, setLang, t }: {lang: Lang; setLang: (l: Lang) => void; t: T}) {
  return <label>{t("language")}<select value={lang} onChange={e => {
    const next = e.target.value as Lang;
    document.documentElement.lang = next; document.documentElement.dir = directionFor(next); setLang(next);
  }}>{LANGUAGES.map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label>;
}
export function OmniAccessActions({ apple, google, passkey, emailForm, t }: {
  apple?: ReactNode; google?: ReactNode; passkey?: () => Promise<void>; emailForm: ReactNode; t: T;
}) {
  // Apple e Google sono i pulsanti ufficiali forniti dal progetto, con chiamate già configurate.
  const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  return <section>{apple}{google}{emailForm}{passkey && <button disabled={busy} onClick={async () => {
    setBusy(true); setError(false); try { await passkey(); } catch { setError(true); } finally { setBusy(false); }
  }}>{t("auth.passkey")}</button>}{error && <p role="alert">{t("auth.error")}</p>}</section>;
}
export function OmniConsent({ save, legalLinks, children, t }: {
  save: () => Promise<void>; legalLinks: ReactNode; children: ReactNode; t: T;
}) {
  // Il chiamante rimonta questo gate solo quando versione o consenso richiedono accettazione.
  const [terms, setTerms] = useState(false); const [noRefund, setNoRefund] = useState(false);
  const [busy, setBusy] = useState(false); const [saved, setSaved] = useState(false); const [error, setError] = useState(false);
  if (saved) return <>{children}</>;
  return <section aria-labelledby="omni-consent-title"><h1 id="omni-consent-title">{t("consent.title")}</h1>{legalLinks}
    <label><input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} />{t("consent.terms")}</label>
    <label><input type="checkbox" checked={noRefund} onChange={e => setNoRefund(e.target.checked)} />{t("consent.noRefund")}</label>
    <button disabled={!terms || !noRefund || busy} onClick={async () => {
      setBusy(true); setError(false); try { await save(); setSaved(true); } catch { setError(true); } finally { setBusy(false); }
    }}>{t("consent.accept")}</button>{error && <p role="alert">{t("consent.error")}</p>}
  </section>;
}
export function OmniTutorial({ steps, complete, t }: {
  steps: {title: string; body: string}[]; complete: () => Promise<void>; t: T;
}) {
  const [step, setStep] = useState(0); const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  if (!steps.length) return null;
  const finish = async () => { setBusy(true); setError(false); try { await complete(); } catch { setError(true); } finally { setBusy(false); } };
  return <section aria-labelledby="omni-tour-title"><p>{step + 1} / {steps.length}</p>
    <h1 id="omni-tour-title">{steps[step].title}</h1><p>{steps[step].body}</p>
    <button disabled={busy || step === 0} onClick={() => setStep(step - 1)}>{t("tour.back")}</button>
    <button disabled={busy} onClick={() => step < steps.length - 1 ? setStep(step + 1) : void finish()}>{t(step < steps.length - 1 ? "tour.next" : "tour.done")}</button>
    <button disabled={busy} onClick={() => void finish()}>{t("tour.skip")}</button>{error && <p role="alert">{t("tour.error")}</p>}
  </section>;
}
export const ADMIN_SECTIONS = ["overview", "users", "subscriptions", "support", "audit", "settings"] as const;
export function OmniAdminShell({ roles, active, navigate, children, t }: {
  roles: Role[]; active: string; navigate: (section: string) => void; children: ReactNode; t: T;
}) {
  if (!canUseDashboard(roles)) return <p>{t("admin.restricted")}</p>;
  return <main><h1>{t("admin.title")}</h1><nav aria-label={t("admin.sections")}>{ADMIN_SECTIONS
    .filter(section => section !== "audit" || roles.includes("admin"))
    .map(section => <button key={section} aria-current={active === section ? "page" : undefined} onClick={() => navigate(section)}>{t(`admin.${section}`)}</button>)}
  </nav>{children}</main>;
}
