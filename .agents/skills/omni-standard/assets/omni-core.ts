// Modello indipendente dal backend: adattare alle regole del progetto.
export const LANGUAGES = [
  ["en", "English"], ["zh", "中文"], ["hi", "हिन्दी"], ["es", "Español"],
  ["ar", "العربية"], ["fr", "Français"], ["bn", "বাংলা"], ["pt", "Português"],
  ["id", "Bahasa Indonesia"], ["ur", "اردو"], ["ru", "Русский"], ["de", "Deutsch"],
  ["ja", "日本語"], ["mr", "मराठी"], ["vi", "Tiếng Việt"], ["te", "తెలుగు"],
  ["sw", "Kiswahili"], ["tr", "Türkçe"], ["pa", "ਪੰਜਾਬੀ"], ["fil", "Filipino"],
  ["ta", "தமிழ்"], ["fa", "فارسی"], ["ko", "한국어"], ["th", "ไทย"],
  ["it", "Italiano"], ["pl", "Polski"], ["uk", "Українська"], ["nl", "Nederlands"],
  ["ms", "Bahasa Melayu"], ["he", "עברית"],
] as const;
export type Lang = typeof LANGUAGES[number][0];
export const directionFor = (lang: Lang) => ["ar", "ur", "fa", "he"].includes(lang) ? "rtl" : "ltr";
export type Dictionaries = Partial<Record<Lang, Record<string, string>>>;
export function translate(dicts: Dictionaries, lang: Lang, key: string) {
  return dicts[lang]?.[key] ?? dicts.en?.[key] ?? dicts.it?.[key] ?? key;
}
export function missingKeys(dicts: Dictionaries, lang: Lang, keys: string[]) {
  return keys.filter(key => !dicts[lang]?.[key]?.trim());
}
export type Role = "admin" | "manager" | "user";
export const canManageRoles = (roles: Role[]) => roles.includes("admin");
export const canUseDashboard = (roles: Role[]) => roles.includes("admin") || roles.includes("manager");
export const canRevokeAdmin = (isAdmin: boolean, adminCount: number) => !isAdmin || adminCount > 1;
// I controlli sopra decidono soltanto la UI; le RPC devono autorizzare nuovamente.
export function canEnter(terms: boolean, noRefund: boolean, acceptedVersion: string | null, currentVersion: string) {
  return terms && noRefund && acceptedVersion === currentVersion;
}
export function trialDaysLeft(end: string | null, now: number = Date.now()) {
  return end ? Math.max(0, Math.ceil((Date.parse(end) - now) / 86400000)) || 0 : 0;
}
export async function platformBiometricsAvailable() {
  try { return typeof PublicKeyCredential !== "undefined" && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }
  catch { return false; }
}
