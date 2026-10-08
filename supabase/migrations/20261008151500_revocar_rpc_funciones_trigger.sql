-- Las funciones de trigger no deben poder invocarse vía /rest/v1/rpc (aviso del Security Advisor).
revoke execute on function public.audit_trigger() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.audit_logs_immutable() from public, anon, authenticated;
