-- Restrict the Supabase RLS auto-enable event-trigger helper.
-- The event trigger remains enabled; clients must not invoke this SECURITY DEFINER
-- function directly through PostgREST or any other public API surface.

revoke all on function public.rls_auto_enable() from public;
revoke all on function public.rls_auto_enable() from anon;
revoke all on function public.rls_auto_enable() from authenticated;
