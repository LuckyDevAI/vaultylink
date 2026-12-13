import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import Stripe from "npm:stripe@18.5.0";

function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }); }

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const auth = req.headers.get("Authorization") ?? "";
    if (!auth) return json({ error: "Unauthorized" }, 401);
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") ?? "", { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await caller.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) return json({ error: "Billing verification unavailable" }, 503);
    if (user.email) {
      const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
      const customers = await stripe.customers.list({ email: user.email, limit: 10 });
      for (const customer of customers.data) {
        const subscriptions = await stripe.subscriptions.list({ customer: customer.id, status: "all", limit: 100 });
        for (const subscription of subscriptions.data) {
          if (subscription.status === "active" || subscription.status === "trialing" || subscription.status === "past_due") await stripe.subscriptions.cancel(subscription.id);
        }
      }
    }

    const { error } = await caller.rpc("delete_own_account");
    if (error) return json({ error: error.message.includes("amministratore") ? "LAST_ADMIN" : "Deletion blocked" }, 403);
    return json({ ok: true, note: "External copies on unreachable devices and legally retained records are not claimed as deleted." });
  } catch { return json({ error: "Account deletion failed" }, 500); }
});
