import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { EmailAPIError, sendLovableEmail } from "npm:@lovable.dev/email-js@0.4.0";
import { recordEmailOutcome } from "../_shared/email-audit.ts";
import { z } from "npm:zod@3.25.76";

function getStripePeriodEndSeconds(subscription: any): number | null {
  const item = subscription?.items?.data?.[0];
  const value = item?.current_period_end ?? subscription?.current_period_end;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

async function listAllUsers(supabase: any) {
  const users: any[] = [];
  for (let page = 1; page <= 100; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...(data?.users ?? []));
    if (!data?.users || data.users.length < 1000) break;
  }
  return users;
}

async function audit(supabase: any, actorId: string, action: string, target: string | null, details: Record<string, unknown> = {}) {
  await supabase.from("admin_audit_log").insert({ actor_id: actorId, action, target, details });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller is admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller } } = await callerClient.auth.getUser();
    if (!caller) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: roleRows } = await supabase.from("user_roles").select("role").eq("user_id", caller.id);
    const roles = (roleRows ?? []).map((row) => row.role);
    const isAdmin = roles.includes("admin");
    const isStaff = isAdmin || roles.includes("manager");
    if (!isStaff) {
      return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const actionSchema = z.object({ action: z.enum(["capabilities","list_users","delete_user","delete_vault","set_role","stats","plan_stats","set_plan","send_email","list_tickets","update_ticket","ticket_contact","audit_log","integration_status"]) }).passthrough();
    const parsedAction = actionSchema.safeParse(await req.json());
    if (!parsedAction.success) return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const { action, ...params } = parsedAction.data;
    const staffReadActions = ["capabilities","list_users","stats","plan_stats","list_tickets","update_ticket","ticket_contact"];
    if (!isAdmin && !staffReadActions.includes(action)) {
      return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    switch (action) {
      case "capabilities":
        return new Response(JSON.stringify({ roles, isAdmin, isStaff }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      case "list_users": {
        const page = Math.max(1, Number(params.page) || 1);
        const perPage = 25;
        const search = String(params.search ?? "").trim().toLowerCase().slice(0, 200);
        const allUsers = await listAllUsers(supabase);
        const filteredUsers = allUsers.filter((user) => !search || user.email?.toLowerCase().includes(search) || user.id === search);
        const users = filteredUsers.slice((page - 1) * perPage, page * perPage);

        // Get vault data metadata
        const { data: vaults } = await supabase
          .from("vault_data")
          .select("user_id, updated_at, encrypted_blob");

        // Get roles
        const { data: roles } = await supabase
          .from("user_roles")
          .select("user_id, role");

        // Get plans
        const { data: plans } = await supabase
          .from("user_plans")
          .select("user_id, plan, expires_at, auto_renew");

        const enriched = users.map((u) => {
          const vault = vaults?.find((v) => v.user_id === u.id);
          const userRoles = roles?.filter((r) => r.user_id === u.id).map((r) => r.role) || [];
          const userPlan = plans?.find((p) => p.user_id === u.id);
          return {
            id: u.id,
            email: u.email,
            created_at: u.created_at,
            last_sign_in_at: u.last_sign_in_at,
            roles: userRoles,
            has_vault: !!vault,
            vault_updated_at: vault?.updated_at || null,
            vault_size: vault?.encrypted_blob?.length || 0,
            plan: userPlan?.plan || null,
            plan_expires_at: userPlan?.expires_at || null,
            auto_renew: userPlan?.auto_renew ?? null,
          };
        });

        return new Response(JSON.stringify({ users: enriched, total: filteredUsers.length, page, perPage }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "delete_user": {
        const { data: targetRoles } = await supabase.from("user_roles").select("role").eq("user_id", params.user_id);
        if (targetRoles?.some((row) => row.role === "admin")) {
          const { count } = await supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
          if ((count ?? 0) <= 1) return new Response(JSON.stringify({ error: "Cannot delete last admin" }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        const { error } = await supabase.auth.admin.deleteUser(params.user_id);
        if (error) throw error;
        await audit(supabase, caller.id, "delete_user", params.user_id);
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "delete_vault": {
        const { error } = await supabase
          .from("vault_data")
          .delete()
          .eq("user_id", params.user_id);
        if (error) throw error;
        await audit(supabase, caller.id, "delete_vault", params.user_id);
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "set_role": {
        if (!["admin","manager"].includes(params.role) || !["add","remove"].includes(params.action_type)) {
          return new Response(JSON.stringify({ error: "Invalid role" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        const { error } = await callerClient.rpc("admin_set_role", { _user_id: params.user_id, _role: params.role, _grant: params.action_type === "add" });
        if (error) return new Response(JSON.stringify({ error: error.message }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "stats": {
        const users = await listAllUsers(supabase);
        const { data: vaults } = await supabase.from("vault_data").select("encrypted_blob, updated_at");
        const { data: plans } = await supabase.from("user_plans").select("plan,expires_at");
        const { count: ticketsOpen } = await supabase.from("support_tickets").select("id", { count: "exact", head: true }).in("status", ["open","in_progress"]);
        const totalSize = vaults?.reduce((sum, v) => sum + (v.encrypted_blob?.length || 0), 0) || 0;
        const now = Date.now();
        const signups = Array.from({ length: 30 }, (_, index) => {
          const day = new Date(now - (29 - index) * 86400000);
          const key = day.toISOString().slice(0, 10);
          return { date: key, users: users.filter((user) => user.created_at?.slice(0, 10) === key).length };
        });
        return new Response(JSON.stringify({
          total_users: users.length,
          new_7d: users.filter((user) => new Date(user.created_at).getTime() >= now - 7 * 86400000).length,
          new_30d: users.filter((user) => new Date(user.created_at).getTime() >= now - 30 * 86400000).length,
          total_vaults: vaults?.length || 0,
          total_storage_bytes: totalSize,
          active: plans?.filter((plan) => plan.plan === "yearly" && (!plan.expires_at || new Date(plan.expires_at).getTime() > now)).length || 0,
          trialing: plans?.filter((plan) => plan.plan === "free" && plan.expires_at && new Date(plan.expires_at).getTime() > now).length || 0,
          expired: plans?.filter((plan) => plan.plan === "frozen" || (plan.expires_at && new Date(plan.expires_at).getTime() <= now)).length || 0,
          tickets_open: ticketsOpen || 0,
          signups,
          latest_activity: vaults?.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())?.[0]?.updated_at || null,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "plan_stats": {
        const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
        if (!stripeKey) throw new Error("STRIPE_SECRET_KEY not set");
        const StripeMod = (await import("npm:stripe@18.5.0")).default;
        const stripe = new StripeMod(stripeKey, { apiVersion: "2025-08-27.basil" });

        const YEARLY_PRODUCT = "prod_UA4sfi1uPvB1AN";
        const LIFETIME_PRODUCT = "prod_UA4sxOEr0mEKOy";

        // Get all users
        const allUsers = await listAllUsers(supabase);
        const yearlyUsers: { email: string; subscription_end?: string }[] = [];
        const trialUsers: { email: string; subscription_end?: string }[] = [];
        const lifetimeUsers: { email: string }[] = [];

        for (const u of allUsers || []) {
          if (!u.email) continue;
          const customers = await stripe.customers.list({ email: u.email, limit: 1 });
          if (customers.data.length === 0) continue;
          const customerId = customers.data[0].id;

          // Check yearly subscriptions
          const subs = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 100 });
          let found = false;
          for (const sub of subs.data) {
            const prodId = sub.items.data[0]?.price?.product;
            if (prodId === YEARLY_PRODUCT && (sub.status === 'active' || sub.status === 'trialing')) {
              const periodEndSec = getStripePeriodEndSeconds(sub);
              (sub.status === 'trialing' ? trialUsers : yearlyUsers).push({
                email: u.email,
                subscription_end: sub.status === 'trialing' && sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : periodEndSec ? new Date(periodEndSec * 1000).toISOString() : undefined,
              });
              found = true;
              break;
            }
          }
          if (found) continue;

          // Check lifetime payments
          const sessions = await stripe.checkout.sessions.list({ customer: customerId, limit: 100 });
          for (const session of sessions.data) {
            if (session.payment_status === "paid" && session.mode === "payment") {
              const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 5 });
              for (const item of lineItems.data) {
                if (item.price?.product === LIFETIME_PRODUCT) {
                  lifetimeUsers.push({ email: u.email });
                  found = true;
                  break;
                }
              }
              if (found) break;
            }
          }
        }

        const totalUsers = allUsers.length;
        const paidCount = yearlyUsers.length + lifetimeUsers.length;

        return new Response(JSON.stringify({
          yearly: { count: yearlyUsers.length, users: yearlyUsers },
          trial: { count: trialUsers.length, users: trialUsers },
          lifetime: { count: lifetimeUsers.length, users: lifetimeUsers },
          free: { count: totalUsers - paidCount - trialUsers.length },
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "set_plan": {
        const { user_id, plan, expires_at, auto_renew } = params;
        if (user_id === caller.id) {
          return new Response(JSON.stringify({ error: "Un amministratore non può modificare il proprio piano" }), {
            status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (plan && !["yearly", "lifetime", "frozen", "free"].includes(plan)) throw new Error("Invalid plan");
        if (!plan) {
          // Remove plan
          await supabase.from("user_plans").delete().eq("user_id", user_id);
        } else {
          const { error } = await supabase.from("user_plans").upsert(
            {
              user_id,
              plan,
              expires_at: expires_at || null,
              auto_renew: auto_renew ?? true,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" }
          );
          if (error) throw error;
        }
        await audit(supabase, caller.id, "set_plan", user_id, { plan, expires_at, auto_renew });
        return new Response(JSON.stringify({ success: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "send_email": {
        const { template: tpl, recipient: recipientEmail, subject: subj, body: bodyHtml } = params;
        if (!recipientEmail) throw new Error("recipient required");
        // Only registered users of the app can receive admin emails.
        const target = String(recipientEmail).trim().toLowerCase();
        let registered = false;
        for (let page = 1; page <= 20 && !registered; page++) {
          const { data: list } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
          registered = !!list?.users.some((u) => u.email?.toLowerCase() === target);
          if (!list || list.users.length < 1000) break;
        }
        if (!registered) {
          return new Response(JSON.stringify({ error: "Il destinatario deve essere un utente registrato" }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        let emailSubject = subj || '';
        let emailBody = bodyHtml || '';

        if (tpl === 'plan-expiry-10' || tpl === 'plan-expiry-3') {
          const days = tpl === 'plan-expiry-10' ? 10 : 3;
          emailSubject = emailSubject || (days === 3
            ? `⚠️ Il tuo piano VaultLink scade tra ${days} giorni!`
            : `Il tuo piano VaultLink scade tra ${days} giorni`);
          const expiryDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toLocaleDateString('it-IT', {
            day: '2-digit', month: 'long', year: 'numeric',
          });
          emailBody = emailBody || buildExpiryHtml(recipientEmail as string, days, expiryDate, true);
        } else if (tpl === 'plan-frozen') {
          emailSubject = emailSubject || '❄️ Il tuo piano VaultLink è stato sospeso';
          emailBody = emailBody || buildFrozenHtml(recipientEmail as string);
        } else if (tpl === 'custom') {
          if (!emailSubject || !emailBody) throw new Error("subject and body required for custom email");
        }

        const messageId = `admin-send-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const parsed = z.object({
          recipient: z.string().email(),
          subject: z.string().min(1).max(998),
          html: z.string().min(1).max(200000),
          label: z.enum(['plan-expiry-10', 'plan-expiry-3', 'plan-frozen', 'custom']),
        }).parse({ recipient: recipientEmail, subject: emailSubject, html: emailBody, label: tpl || 'custom' });
        const apiKey = Deno.env.get('LOVABLE_API_KEY');
        if (!apiKey) throw new Error('Email configuration missing');
        try {
          await sendLovableEmail({
            to: parsed.recipient,
            from: 'VaultLink <noreply@notify.vaultylink.com>',
            sender_domain: 'notify.vaultylink.com',
            subject: parsed.subject,
            html: parsed.html,
            text: parsed.html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
            purpose: 'transactional',
            label: parsed.label,
            idempotency_key: messageId,
          }, { apiKey, sendUrl: Deno.env.get('LOVABLE_SEND_URL') });
          await recordEmailOutcome(messageId, parsed.label, parsed.recipient, 'sent');
        } catch (error) {
          if (error instanceof EmailAPIError && error.code === 'recipient_suppressed') {
            await recordEmailOutcome(messageId, parsed.label, parsed.recipient, 'suppressed');
            return new Response(JSON.stringify({ success: false, sent: false, reason: 'recipient_suppressed' }), {
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
          }
          await recordEmailOutcome(messageId, parsed.label, parsed.recipient, 'failed',
            error instanceof Error ? error.message : String(error));
          throw error;
        }

        return new Response(JSON.stringify({ success: true, message_id: messageId }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "list_tickets": {
        const { data, error } = await supabase.from("support_tickets").select("id,user_id,sender_name,category,subject,message,platform,status,assigned_to,created_at").order("created_at", { ascending: false }).limit(200);
        if (error) throw error;
        return new Response(JSON.stringify({ tickets: data ?? [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      case "ticket_contact": {
        const { data, error } = await supabase.from("support_tickets").select("reply_contact").eq("id", params.ticket_id).maybeSingle();
        if (error) throw error;
        await audit(supabase, caller.id, "ticket_contact_revealed", params.ticket_id);
        return new Response(JSON.stringify({ reply_contact: data?.reply_contact ?? null }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      case "update_ticket": {
        const { error } = await callerClient.rpc("staff_update_ticket", { _ticket_id: params.ticket_id, _status: params.status });
        if (error) return new Response(JSON.stringify({ error: error.message }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      case "audit_log": {
        const { data, error } = await supabase.from("admin_audit_log").select("id,actor_id,action,target,details,created_at").order("created_at", { ascending: false }).limit(100);
        if (error) throw error;
        return new Response(JSON.stringify({ entries: data ?? [] }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      case "integration_status":
        return new Response(JSON.stringify({ stripe: !!Deno.env.get("STRIPE_SECRET_KEY"), email: !!Deno.env.get("LOVABLE_API_KEY"), apple: "managed_unverified", nativeBilling: false }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

      default:
        return new Response(JSON.stringify({ error: "Unknown action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function buildExpiryHtml(email: string, daysLeft: number, expiryDate: string, autoRenew: boolean): string {
  const title = daysLeft <= 3 ? '⚠️ Il tuo piano sta per scadere!' : 'Il tuo piano sta per scadere';
  const renewInfo = autoRenew
    ? `<p style="font-size:14px;color:#6b7280;line-height:1.5;margin:0 0 25px">Il rinnovo automatico è <strong>attivo</strong>. Il tuo piano verrà rinnovato automaticamente.</p>
       <a href="https://vaultylink.com" style="display:inline-block;background-color:#0fa968;color:#0f1419;font-size:14px;font-weight:bold;border-radius:12px;padding:12px 24px;text-decoration:none">Gestisci Abbonamento</a>`
    : `<p style="font-size:14px;color:#6b7280;line-height:1.5;margin:0 0 25px">Il rinnovo automatico è <strong>disattivato</strong>. Se non rinnovi, il piano sarà <strong>Frozen</strong>.</p>
       <a href="https://vaultylink.com" style="display:inline-block;background-color:#0fa968;color:#0f1419;font-size:14px;font-weight:bold;border-radius:12px;padding:12px 24px;text-decoration:none">Rinnova Ora</a>`;
  return `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"></head>
<body style="background-color:#ffffff;font-family:'Space Grotesk',Arial,sans-serif">
<div style="padding:20px 25px">
  <p style="font-size:18px;font-weight:bold;color:#0fa968;margin:0 0 24px">🔐 VaultLink</p>
  <h1 style="font-size:22px;font-weight:bold;color:#111827;margin:0 0 20px">${title}</h1>
  <p style="font-size:14px;color:#6b7280;line-height:1.5;margin:0 0 25px">Il tuo piano <strong>Yearly</strong> scadrà il <strong>${expiryDate}</strong> (tra ${daysLeft} giorni).</p>
  ${renewInfo}
  <p style="font-size:12px;color:#9ca3af;margin:30px 0 0">Email inviata a ${email}.</p>
</div></body></html>`;
}

function buildFrozenHtml(email: string): string {
  return `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"></head>
<body style="background-color:#ffffff;font-family:'Space Grotesk',Arial,sans-serif">
<div style="padding:20px 25px">
  <p style="font-size:18px;font-weight:bold;color:#0fa968;margin:0 0 24px">🔐 VaultLink</p>
  <h1 style="font-size:22px;font-weight:bold;color:#111827;margin:0 0 20px">❄️ Piano sospeso</h1>
  <p style="font-size:14px;color:#6b7280;line-height:1.5;margin:0 0 25px">Il tuo piano <strong>Yearly</strong> è scaduto. L'accesso cloud è sospeso.</p>
  <a href="https://vaultylink.com" style="display:inline-block;background-color:#0fa968;color:#0f1419;font-size:14px;font-weight:bold;border-radius:12px;padding:12px 24px;text-decoration:none">Rinnova Ora</a>
  <p style="font-size:12px;color:#9ca3af;margin:30px 0 0">Email inviata a ${email}.</p>
</div></body></html>`;
}
