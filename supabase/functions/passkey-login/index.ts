import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { generateAuthenticationOptions, verifyAuthenticationResponse } from "npm:@simplewebauthn/server@13.2.2";
import { z } from "npm:zod@3.25.76";

const schema = z.object({ action: z.enum(["options", "verify"]), response: z.record(z.any()).optional() });
function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }); }
function base64ToBytes(value: string) { const binary = atob(value); return Uint8Array.from(binary, char => char.charCodeAt(0)); }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Invalid request" }, 400);
    const origin = new URL(req.headers.get("Origin") ?? "");
    const rpID = origin.hostname;
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

    if (parsed.data.action === "options") {
      const options = await generateAuthenticationOptions({ rpID, userVerification: "required", allowCredentials: [] });
      const { error } = await admin.from("passkey_challenges").insert({ challenge: options.challenge, action: "login", rp_id: rpID, expires_at: new Date(Date.now() + 5 * 60_000).toISOString() });
      if (error) throw error;
      return json({ options });
    }

    const credentialId = parsed.data.response?.id;
    if (typeof credentialId !== "string") return json({ error: "Response required" }, 400);
    const { data: credential } = await admin.from("user_passkeys").select("id,user_id,credential_id,public_key,counter,rp_id").eq("credential_id", credentialId).eq("rp_id", rpID).maybeSingle();
    if (!credential) return json({ error: "Passkey not recognised" }, 400);
    const { data: challenge } = await admin.from("passkey_challenges").select("id,challenge").eq("action", "login").eq("rp_id", rpID).is("used_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!challenge) return json({ error: "Challenge expired" }, 400);
    const verification = await verifyAuthenticationResponse({
      response: parsed.data.response as any, expectedChallenge: challenge.challenge, expectedOrigin: origin.origin, expectedRPID: credential.rp_id,
      credential: { id: credential.credential_id, publicKey: base64ToBytes(credential.public_key), counter: Number(credential.counter) }, requireUserVerification: true,
    });
    if (!verification.verified) return json({ error: "Verification failed" }, 401);
    await admin.from("user_passkeys").update({ counter: verification.authenticationInfo.newCounter, last_used_at: new Date().toISOString() }).eq("id", credential.id);
    await admin.from("passkey_challenges").update({ used_at: new Date().toISOString() }).eq("id", challenge.id);
    const { data: { user }, error: userError } = await admin.auth.admin.getUserById(credential.user_id);
    if (userError || !user?.email) return json({ error: "Account unavailable" }, 400);
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email: user.email });
    if (linkError || !link.properties?.hashed_token) return json({ error: "Session unavailable" }, 500);
    return json({ token_hash: link.properties.hashed_token });
  } catch { return json({ error: "Passkey login failed" }, 400); }
});
