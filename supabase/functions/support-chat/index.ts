import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "npm:@lovable.dev/ai-gateway@0.2.1";
import type {} from "../_shared/ai-gateway/models.d.ts";

const LANGS = ["en","zh","hi","es","ar","fr","bn","pt","id","ur","ru","de","ja","mr","vi","te","sw","tr","pa","fil","ta","fa","ko","th","it","pl","uk","nl","ms","he"] as const;
const requestSchema = z.object({
  lang: z.enum(LANGS),
  trap: z.string().max(0).optional(),
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().min(1).max(4000),
  })).min(1).max(40),
}).strict();

const SYSTEM = `You are the official Vaulty Link customer assistant. Answer in the requested interface language, briefly and clearly, using simple Markdown.
Verified product facts:
- Vaulty Link stores encrypted links and bookmarks locally. Solo Locale keeps data on the device; Cloud Sync stores an encrypted copy online.
- AES-256-GCM, PIN/master password and local WebAuthn unlock are available. Do not claim that zero-knowledge or E2EE guarantees have been independently certified; direct technical questions to /security.
- Solo Locale Lifetime costs €49.90 once, has no cloud sync and no renewal.
- Cloud Sync costs €9.90/year after 10 free days, with a payment method and automatic renewal unless cancelled. No charge if cancelled during the trial.
- Users manage or cancel subscriptions in Account. Account deletion is available in Account and is distinct from disabling renewal.
- Browser bookmarks can be imported from HTML; encrypted .vlenc and HTML exports are available. A browser extension and desktop/mobile downloads are listed in Download.
- Support tickets are available in the Contact support tab for every visitor, without displaying any email address.
Mandatory bilingual account-deletion clause: "La cancellazione volontaria dell’account è immediata e irreversibile e NON dà diritto ad alcun rimborso, totale o parziale, dell’abbonamento in corso, fatti salvi i diritti inderogabili del consumatore e le regole dello store. / Voluntary account deletion is immediate and irreversible and does NOT entitle you to any full or partial refund of the current subscription, subject to mandatory consumer rights and store rules."
Never invent features, certifications, server locations, refunds or contact addresses. Never output an email address. Never ask for passwords, PINs, keys, tokens or vault contents. For account-specific actions, direct the user to Account; for human help, direct them to the Contact support tab.`;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const parsed = requestSchema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Invalid request", fields: parsed.error.flatten().fieldErrors }, 400);
    if (parsed.data.trap !== undefined) return json({ error: "Invalid request" }, 400);
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      store: false,
      instructions: `${SYSTEM}\nInterface language code: ${parsed.data.lang}`,
      input: parsed.data.messages,
    });
    return stream.toResponse({ headers: corsHeaders });
  } catch (error) {
    if (error instanceof PaymentRequiredError) return json({ error: "AI_CREDITS", useTicket: true }, 402);
    if (error instanceof RateLimitError) return json({ error: "AI_BUSY", useTicket: true }, 429);
    if (error instanceof GatewayError) return json({ error: "AI_UNAVAILABLE", useTicket: true }, error.httpStatus || 502);
    return json({ error: "AI_UNAVAILABLE", useTicket: true }, 500);
  }
});
