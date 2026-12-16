CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _perm text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL
    AND _user_id = auth.uid()
    AND (
      public.has_role(_user_id, 'admin')
      OR EXISTS (
      SELECT 1 FROM public.staff_permissions p
      JOIN public.staff_members m ON m.user_id = p.user_id
      WHERE p.user_id = _user_id AND m.status = 'active' AND p.permission = _perm
      )
    )
$$;

DROP FUNCTION IF EXISTS public.my_permissions();

CREATE FUNCTION public.my_permissions()
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE WHEN public.has_role(auth.uid(), 'admin')
    THEN ARRAY['dashboard.view','works.manage','articles.manage','careers.manage','messages.manage','settings.manage']::text[]
    ELSE COALESCE((
      SELECT array_agg(p.permission ORDER BY p.permission)
      FROM public.staff_permissions p
      JOIN public.staff_members m ON m.user_id = p.user_id
      WHERE p.user_id = auth.uid() AND m.status = 'active'
    ), ARRAY[]::text[])
  END
$$;

REVOKE EXECUTE ON FUNCTION public.has_permission(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_permission(uuid, text) TO anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.my_permissions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_permissions() TO authenticated;

NOTIFY pgrst, 'reload schema';
