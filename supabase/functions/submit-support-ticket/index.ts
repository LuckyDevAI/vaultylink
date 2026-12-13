import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { notifyOwner } from "npm:@lovable.dev/email-js@0.19.0";
import { z } from "npm:zod@3.25.76";

const schema = z.object({
  sender_name: z.string().trim().min(1).max(120),
  reply_contact: z.string().trim().max(200).optional().default(""),
  category: z.enum(["general", "account", "subscription", "privacy", "technical"]),
  subject: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(5000),
  platform: z.string().trim().max(80),
  trap: z.string().max(200).optional().default(""),
}).strict();

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Invalid request", fields: parsed.error.flatten().fieldErrors }, 400);
    const data = parsed.data;
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const admin = createClient(supabaseUrl, serviceKey);
    let userId: string | null = null;
    const auth = req.headers.get("Authorization");
    if (auth) {
      const caller = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") ?? "", { global: { headers: { Authorization: auth } } });
      const { data: { user } } = await caller.auth.getUser();
      userId = user?.id ?? null;
    }
    const { data: ticket, error } = await admin.from("support_tickets").insert({
      user_id: userId,
      sender_name: data.sender_name,
      reply_contact: data.reply_contact || null,
      category: data.category,
      subject: data.subject,
      message: data.message,
      platform: data.platform,
      status: "open",
    }).select("id").single();
    if (error) return json({ error: "Ticket could not be saved" }, 500);

    let notificationSent = false;
    if (!data.trap) {
      const notification = await notifyOwner({
        subject: `New Vaulty Link support ticket: ${data.category}`,
        text: `Name: ${data.sender_name}\nCategory: ${data.category}\nSubject: ${data.subject}\nPlatform: ${data.platform}\nReply contact: ${data.reply_contact || "Not provided"}\n\n${data.message}`,
        ...(data.reply_contact ? { replyTo: data.reply_contact } : {}),
      }, {
        apiKey: Deno.env.get("LOVABLE_API_KEY"),
        idempotencyKey: `support-ticket-${ticket.id}`,
      });
      notificationSent = notification.sent;
    }
    return json({ ok: true, id: ticket.id, notificationSent });
  } catch {
    return json({ error: "Ticket could not be saved" }, 500);
  }
});
