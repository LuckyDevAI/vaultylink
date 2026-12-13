const ALLOWED = new Set([
  "https://vaultylink.com", "https://www.vaultylink.com",
  "https://vaultylink.app", "https://www.vaultylink.app",
  "https://vaultylink.lovable.app",
  "https://id-preview--d8793afc-9904-408d-93a1-3fc60852fa47.lovable.app",
  "https://d8793afc-9904-408d-93a1-3fc60852fa47.lovableproject.com",
]);
/** Returns the request origin only when it is one of the app's own sites. */
export function safeOrigin(req: Request): string {
  const o = req.headers.get("origin") ?? "";
  return ALLOWED.has(o) ? o : "https://vaultylink.com";
}
