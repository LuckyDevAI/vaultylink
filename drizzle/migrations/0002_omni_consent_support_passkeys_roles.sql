ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS terms_accepted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS no_refund_policy_accepted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS terms_version text,
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false;

CREATE TABLE public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  sender_name text NOT NULL CHECK (char_length(sender_name) BETWEEN 1 AND 120),
  reply_contact text CHECK (char_length(reply_contact) <= 200),
  category text NOT NULL DEFAULT 'general' CHECK (category IN ('general','account','subscription','privacy','technical')),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 200),
  message text NOT NULL CHECK (char_length(message) BETWEEN 1 AND 5000),
  platform text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved','closed')),
  assigned_to uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX support_tickets_user_id_idx ON public.support_tickets(user_id);
CREATE INDEX support_tickets_status_created_idx ON public.support_tickets(status, created_at DESC);
CREATE INDEX support_tickets_assigned_to_idx ON public.support_tickets(assigned_to);
GRANT SELECT ON public.support_tickets TO authenticated;
GRANT ALL ON public.support_tickets TO service_role;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_passkeys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  credential_id text UNIQUE NOT NULL,
  public_key text NOT NULL,
  counter bigint NOT NULL DEFAULT 0,
  rp_id text NOT NULL,
  transports jsonb NOT NULL DEFAULT '[]'::jsonb,
  device_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
CREATE INDEX user_passkeys_user_id_idx ON public.user_passkeys(user_id);
GRANT SELECT, DELETE ON public.user_passkeys TO authenticated;
GRANT ALL ON public.user_passkeys TO service_role;
ALTER TABLE public.user_passkeys ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.passkey_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge text UNIQUE NOT NULL,
  user_id uuid,
  action text NOT NULL CHECK (action IN ('register','login')),
  rp_id text NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX passkey_challenges_user_id_idx ON public.passkey_challenges(user_id);
CREATE INDEX passkey_challenges_expiry_idx ON public.passkey_challenges(expires_at);
GRANT ALL ON public.passkey_challenges TO service_role;
ALTER TABLE public.passkey_challenges ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  action text NOT NULL,
  target text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_audit_log_actor_id_idx ON public.admin_audit_log(actor_id);
CREATE INDEX admin_audit_log_created_idx ON public.admin_audit_log(created_at DESC);
GRANT SELECT ON public.admin_audit_log TO authenticated;
GRANT ALL ON public.admin_audit_log TO service_role;
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','manager'))
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role), public.is_staff(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role), public.is_staff(uuid) TO authenticated, service_role;

CREATE POLICY "own tickets or staff" ON public.support_tickets FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "own passkeys read" ON public.user_passkeys FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own passkeys delete" ON public.user_passkeys FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "audit admin" ON public.admin_audit_log FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "staff read plans" ON public.user_plans FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

CREATE OR REPLACE FUNCTION public.admin_set_role(_user_id uuid, _role public.app_role, _grant boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  LOCK TABLE public.user_roles IN SHARE ROW EXCLUSIVE MODE;
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden' USING errcode='42501'; END IF;
  IF _user_id IS NULL OR _role IS NULL OR _grant IS NULL OR _role = 'user' THEN RAISE EXCEPTION 'invalid role'; END IF;
  IF _grant THEN
    INSERT INTO public.user_roles(user_id,role) VALUES (_user_id,_role) ON CONFLICT DO NOTHING;
  ELSE
    IF _role = 'admin' AND (SELECT count(*) FROM public.user_roles WHERE role='admin') <= 1 AND public.has_role(_user_id,'admin') THEN
      RAISE EXCEPTION 'Cannot remove last admin';
    END IF;
    DELETE FROM public.user_roles WHERE user_id=_user_id AND role=_role;
  END IF;
  INSERT INTO public.admin_audit_log(actor_id,action,target,details) VALUES (auth.uid(),CASE WHEN _grant THEN 'grant_role' ELSE 'revoke_role' END,_user_id::text,jsonb_build_object('role',_role));
END $$;

CREATE OR REPLACE FUNCTION public.staff_update_ticket(_ticket_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden' USING errcode='42501'; END IF;
  IF _ticket_id IS NULL OR _status IS NULL OR _status NOT IN ('open','in_progress','resolved','closed') THEN RAISE EXCEPTION 'invalid status'; END IF;
  UPDATE public.support_tickets SET status=_status, assigned_to=auth.uid() WHERE id=_ticket_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ticket not found'; END IF;
  INSERT INTO public.admin_audit_log(actor_id,action,target,details) VALUES (auth.uid(),'ticket_status',_ticket_id::text,jsonb_build_object('status',_status));
END $$;

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  LOCK TABLE public.user_roles IN SHARE ROW EXCLUSIVE MODE;
  IF public.has_role(auth.uid(),'admin') AND (SELECT count(*) FROM public.user_roles WHERE role='admin') <= 1 THEN
    RAISE EXCEPTION 'Nomina un altro amministratore prima di eliminare l''account';
  END IF;
  DELETE FROM public.support_tickets WHERE user_id=auth.uid();
  DELETE FROM public.user_passkeys WHERE user_id=auth.uid();
  DELETE FROM public.passkey_challenges WHERE user_id=auth.uid();
  DELETE FROM public.extension_queue WHERE user_id=auth.uid();
  DELETE FROM public.vault_data WHERE user_id=auth.uid();
  DELETE FROM public.user_plans WHERE user_id=auth.uid();
  DELETE FROM public.user_preferences WHERE user_id=auth.uid();
  DELETE FROM auth.users WHERE id=auth.uid();
END $$;

REVOKE EXECUTE ON FUNCTION public.admin_set_role(uuid,public.app_role,boolean), public.staff_update_ticket(uuid,text), public.delete_own_account() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid,public.app_role,boolean), public.staff_update_ticket(uuid,text), public.delete_own_account() TO authenticated;
