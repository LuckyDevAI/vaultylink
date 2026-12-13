import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { generateRegistrationOptions, verifyRegistrationResponse } from "npm:@simplewebauthn/server@13.2.2";
import { z } from "npm:zod@3.25.76";

const schema = z.object({ action: z.enum(["options", "verify"]), response: z.record(z.any()).optional(), deviceName: z.string().max(120).optional() });
function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }); }
function bytesToBase64(bytes: Uint8Array) { let binary = ""; for (const byte of bytes) binary += String.fromCharCode(byte); return btoa(binary); }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Invalid request" }, 400);
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const auth = req.headers.get("Authorization") ?? "";
    const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") ?? "", { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await caller.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);
    const originHeader = req.headers.get("Origin") ?? "";
    const origin = new URL(originHeader);
    const rpID = origin.hostname;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

    if (parsed.data.action === "options") {
      const options = await generateRegistrationOptions({
        rpName: "Vaulty Link", rpID, userID: new TextEncoder().encode(user.id),
        userName: user.email ?? user.id, userDisplayName: "Vaulty Link user", attestationType: "none",
        authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "required", requireResidentKey: true, userVerification: "required" },
      });
      const { error } = await admin.from("passkey_challenges").insert({ challenge: options.challenge, user_id: user.id, action: "register", rp_id: rpID, expires_at: new Date(Date.now() + 5 * 60_000).toISOString() });
      if (error) throw error;
      return json({ options });
    }

    if (!parsed.data.response) return json({ error: "Response required" }, 400);
    const { data: challenge } = await admin.from("passkey_challenges").select("id,challenge,rp_id").eq("user_id", user.id).eq("action", "register").eq("rp_id", rpID).is("used_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!challenge) return json({ error: "Challenge expired" }, 400);
    const verification = await verifyRegistrationResponse({ response: parsed.data.response as any, expectedChallenge: challenge.challenge, expectedOrigin: origin.origin, expectedRPID: challenge.rp_id, requireUserVerification: true });
    if (!verification.verified || !verification.registrationInfo) return json({ error: "Verification failed" }, 400);
    const credential = verification.registrationInfo.credential;
    const { error } = await admin.from("user_passkeys").insert({ user_id: user.id, credential_id: credential.id, public_key: bytesToBase64(credential.publicKey), counter: credential.counter, rp_id: challenge.rp_id, transports: parsed.data.response.response?.transports ?? [], device_name: parsed.data.deviceName || null });
    if (error) throw error;
    await admin.from("passkey_challenges").update({ used_at: new Date().toISOString() }).eq("id", challenge.id);
    return json({ ok: true });
  } catch { return json({ error: "Passkey registration failed" }, 400); }
});
