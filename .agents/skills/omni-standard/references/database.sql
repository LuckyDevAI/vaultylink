-- OMNI: TEMPLATE per nuovi progetti con account app-owned. NON applicare su Doctor Home.
-- Sommario: tabelle/grants/RLS; registrazione e prova; ruoli e ticket; eliminazione; dashboard.
-- Per progetti esistenti ispezionare schema/policy, poi adattare con migrazioni additive.
-- Con Lovable Auth managed_oidc: usare il relativo verifier, non auth.users/auth.uid().
create type public.app_role as enum ('admin', 'manager', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, avatar_url text,
  preferred_language text not null default 'it',
  biometric_enabled boolean not null default false,
  terms_accepted boolean not null default false,
  no_refund_policy_accepted boolean not null default false,
  terms_accepted_at timestamptz, terms_version text default '1.0',
  onboarding_completed boolean not null default false,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null, granted_by uuid, created_at timestamptz default now(),
  unique (user_id, role)
);
create table public.user_passkeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  credential_id text unique not null, public_key text not null,
  device_name text, counter bigint default 0,
  created_at timestamptz default now(), last_used_at timestamptz
);
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  plan_code text not null default 'annual_19_90',
  price_eur numeric(10,2) not null default 19.90,
  billing_interval text not null default 'year',
  provider text check (provider in ('stripe','paddle','apple_iap','google_play','microsoft_store')),
  external_subscription_id text,
  status text not null default 'trialing' check (status in ('active','trialing','past_due','canceled','inactive')),
  trial_ends_at timestamptz, current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  sender_name text not null check (length(sender_name) between 1 and 120),
  reply_contact text check (length(reply_contact) <= 200),
  category text not null default 'general',
  subject text not null check (length(subject) between 1 and 200),
  message text not null check (length(message) between 1 and 5000),
  platform text, status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  assigned_to uuid, created_at timestamptz default now()
);
create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null, action text not null, target text, details jsonb,
  created_at timestamptz default now()
);
create index on public.user_roles(user_id);
create index on public.user_passkeys(user_id);
create index on public.support_tickets(user_id);
create index on public.support_tickets(status);
create index on public.admin_audit_log(created_at desc);

grant select, insert, update on public.profiles to authenticated;
-- Passkey: solo il verificatore WebAuthn server scrive chiavi/counter.
grant select, delete on public.user_passkeys to authenticated;
grant select on public.user_roles, public.subscriptions, public.admin_audit_log to authenticated;
grant select, insert on public.support_tickets to authenticated;
grant insert on public.support_tickets to anon;
grant all on public.profiles, public.user_roles, public.user_passkeys, public.subscriptions, public.support_tickets, public.admin_audit_log to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_passkeys enable row level security;
alter table public.subscriptions enable row level security;
alter table public.support_tickets enable row level security;
alter table public.admin_audit_log enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('admin','manager')) $$;
revoke execute on function public.has_role(uuid, public.app_role), public.is_staff(uuid) from public, anon;
grant execute on function public.has_role(uuid, public.app_role), public.is_staff(uuid) to authenticated, service_role;

create policy "own profile read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile insert" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "own profile update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "own roles or admin" on public.user_roles for select to authenticated using (auth.uid() = user_id or public.has_role(auth.uid(),'admin'));
create policy "own passkeys read" on public.user_passkeys for select to authenticated using ((select auth.uid()) = user_id);
create policy "own passkeys delete" on public.user_passkeys for delete to authenticated using ((select auth.uid()) = user_id);
create policy "own subscription or staff" on public.subscriptions for select to authenticated using (auth.uid() = user_id or public.is_staff(auth.uid()));
create policy "submit ticket anon" on public.support_tickets for insert to anon with check (user_id is null and status = 'open' and assigned_to is null);
create policy "submit ticket user" on public.support_tickets for insert to authenticated with check ((user_id is null or user_id = auth.uid()) and status = 'open' and assigned_to is null);
create policy "own tickets or staff" on public.support_tickets for select to authenticated using (auth.uid() = user_id or public.is_staff(auth.uid()));
create policy "audit admin" on public.admin_audit_log for select to authenticated using (public.has_role(auth.uid(),'admin'));

-- Profilo + ruolo user alla registrazione
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name') on conflict do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Prova gratuita: durata configurata server, mai decisa dal browser.
create or replace function public.start_trial() returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and terms_accepted and no_refund_policy_accepted) then raise exception 'Consent required'; end if;
  insert into public.subscriptions (user_id, status, trial_ends_at) values (auth.uid(), 'trialing', now() + interval '15 days')
  on conflict (user_id) do nothing;
end $$;

-- Gestione ruoli: admin nomina admin/manager; manager non modifica ruoli; ultimo admin protetto
create or replace function public.admin_set_role(_user_id uuid, _role public.app_role, _grant boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  lock table public.user_roles in share row exclusive mode;
  if auth.uid() is null or not public.has_role(auth.uid(),'admin') then raise exception 'forbidden' using errcode = '42501'; end if;
  if _user_id is null or _role is null or _grant is null or _role = 'user' then raise exception 'invalid role'; end if;
  if _grant then
    insert into public.user_roles (user_id, role, granted_by) values (_user_id, _role, auth.uid()) on conflict do nothing;
  else
    if _role = 'admin' and (select count(*) from public.user_roles where role='admin') <= 1
       and public.has_role(_user_id,'admin') then raise exception 'Cannot remove last admin'; end if;
    delete from public.user_roles where user_id = _user_id and role = _role;
  end if;
  insert into public.admin_audit_log (actor_id, action, target, details)
  values (auth.uid(), case when _grant then 'grant_role' else 'revoke_role' end, _user_id::text, jsonb_build_object('role', _role));
end $$;

create or replace function public.staff_update_ticket(_ticket_id uuid, _status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_staff(auth.uid()) then raise exception 'forbidden' using errcode = '42501'; end if;
  if _ticket_id is null or _status is null or _status not in ('open','in_progress','resolved','closed') then raise exception 'invalid status'; end if;
  update public.support_tickets set status = _status, assigned_to = auth.uid() where id = _ticket_id;
  if not found then raise exception 'Ticket not found'; end if;
  insert into public.admin_audit_log (actor_id, action, target, details) values (auth.uid(), 'ticket_status', _ticket_id::text, jsonb_build_object('status', _status));
end $$;

create or replace function public.delete_own_account() returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated'; end if;
  lock table public.user_roles in share row exclusive mode;
  if public.has_role(auth.uid(),'admin') and (select count(*) from public.user_roles where role='admin') <= 1 then
    raise exception 'Nomina un altro amministratore prima di eliminare l''account'; end if;
  delete from public.support_tickets where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.start_trial(), public.admin_set_role(uuid, public.app_role, boolean), public.staff_update_ticket(uuid, text), public.delete_own_account() from public, anon;
grant execute on function public.start_trial(), public.admin_set_role(uuid, public.app_role, boolean), public.staff_update_ticket(uuid, text), public.delete_own_account() to authenticated;
-- Nessun contatto/email nel payload generale; ricerca nome e ID, non dati clinici.
create or replace function public.admin_dashboard(_search text default '', _page int default 0)
returns jsonb language plpgsql security definer set search_path = public as $$
declare result jsonb; is_admin boolean;
begin
  if auth.uid() is null or not public.is_staff(auth.uid()) then raise exception 'forbidden' using errcode='42501'; end if;
  if _page is null or _page < 0 or _page > 100000 or _search is null or length(_search)>200 then raise exception 'invalid filter'; end if;
  is_admin := public.has_role(auth.uid(),'admin');
  select jsonb_build_object(
    'stats', jsonb_build_object(
      'users', (select count(*) from public.profiles),
      'new_7d', (select count(*) from public.profiles where created_at >= now()-interval '7 days'),
      'new_30d', (select count(*) from public.profiles where created_at >= now()-interval '30 days'),
      'active', (select count(*) from public.subscriptions where status='active' and current_period_end>now()),
      'trialing', (select count(*) from public.subscriptions where status='trialing' and trial_ends_at>now()),
      'tickets_open', (select count(*) from public.support_tickets where status in ('open','in_progress'))),
    'users', coalesce((select jsonb_agg(row_to_json(u)) from
      (select p.id, p.full_name, p.created_at,
        public.has_role(p.id,'admin') as admin, public.has_role(p.id,'manager') as manager
        from public.profiles p where p.full_name ilike '%' || _search || '%' or p.id::text = _search
        order by p.created_at desc, p.id limit 25 offset _page*25) u), '[]'::jsonb),
    'subscriptions', coalesce((select jsonb_agg(row_to_json(s)) from
      (select user_id,status,trial_ends_at,current_period_end,cancel_at_period_end from public.subscriptions order by created_at desc limit 100) s),'[]'::jsonb),
    'tickets', coalesce((select jsonb_agg(row_to_json(t)) from
      (select id,category,subject,status,created_at,assigned_to from public.support_tickets order by created_at desc limit 100) t),'[]'::jsonb),
    'audit', case when is_admin then coalesce((select jsonb_agg(row_to_json(a)) from
      (select actor_id,action,target,details,created_at from public.admin_audit_log order by created_at desc limit 50) a),'[]'::jsonb) else '[]'::jsonb end
  ) into result;
  return result;
end $$;
revoke execute on function public.admin_dashboard(text,int), public.handle_new_user() from public, anon;
grant execute on function public.admin_dashboard(text,int) to authenticated;
-- Primo admin: assegnare solo dopo registrazione e scelta esplicita del proprietario.
