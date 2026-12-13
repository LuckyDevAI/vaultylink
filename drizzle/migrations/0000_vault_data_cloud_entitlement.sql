CREATE OR REPLACE FUNCTION public.has_cloud_entitlement(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_plans WHERE user_id = _user_id AND plan = 'yearly' AND expires_at IS NOT NULL AND expires_at > now())
$$;
REVOKE EXECUTE ON FUNCTION public.has_cloud_entitlement(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_cloud_entitlement(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Users can read own vault data" ON public.vault_data;
DROP POLICY IF EXISTS "Users can insert own vault data" ON public.vault_data;
DROP POLICY IF EXISTS "Users can update own vault data" ON public.vault_data;
CREATE POLICY "Entitled users can read own vault data" ON public.vault_data FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.has_cloud_entitlement((select auth.uid()))));
CREATE POLICY "Entitled users can insert own vault data" ON public.vault_data FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND (select public.has_cloud_entitlement((select auth.uid()))));
CREATE POLICY "Entitled users can update own vault data" ON public.vault_data FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.has_cloud_entitlement((select auth.uid()))))
  WITH CHECK (user_id = (select auth.uid()) AND (select public.has_cloud_entitlement((select auth.uid()))));