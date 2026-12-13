DROP POLICY IF EXISTS "own tickets or staff" ON public.support_tickets;
CREATE POLICY "own tickets or staff" ON public.support_tickets FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));

DROP POLICY IF EXISTS "own passkeys read" ON public.user_passkeys;
CREATE POLICY "own passkeys read" ON public.user_passkeys FOR SELECT TO authenticated
USING (user_id = (select auth.uid()));
DROP POLICY IF EXISTS "own passkeys delete" ON public.user_passkeys;
CREATE POLICY "own passkeys delete" ON public.user_passkeys FOR DELETE TO authenticated
USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "audit admin" ON public.admin_audit_log;
CREATE POLICY "audit admin" ON public.admin_audit_log FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()),'admin')));

DROP POLICY IF EXISTS "Users can read own plan" ON public.user_plans;
DROP POLICY IF EXISTS "Admins can manage plans" ON public.user_plans;
DROP POLICY IF EXISTS "staff read plans" ON public.user_plans;
CREATE POLICY "own plan or staff" ON public.user_plans FOR SELECT TO authenticated
USING (user_id = (select auth.uid()) OR (select public.is_staff((select auth.uid()))));
CREATE POLICY "Admins insert plans" ON public.user_plans FOR INSERT TO authenticated
WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins update plans" ON public.user_plans FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()),'admin')))
WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins delete plans" ON public.user_plans FOR DELETE TO authenticated
USING ((select public.has_role((select auth.uid()),'admin')));
