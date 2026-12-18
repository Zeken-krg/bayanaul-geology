-- 026: заявки с сайта от посетителей без входа.
-- Симптом: на живой базе вставка в public.requests от anon отвечала
-- «permission denied for table requests» (нет GRANT из 004), и заявка с формы терялась.
-- Скрипт безопасно выполнять повторно. Видимость строк по-прежнему решает RLS:
-- anon может только ДОБАВИТЬ строку со статусом 'new' и пустым user_id, читать заявки не может.

grant usage on schema public to anon, authenticated;
grant insert on public.requests to anon, authenticated;
grant select on public.requests to authenticated;

alter table public.requests enable row level security;

drop policy if exists "req_insert" on public.requests;
create policy "req_insert" on public.requests for insert to anon, authenticated
  with check (status = 'new' and (user_id is null or user_id = auth.uid()));

drop policy if exists "req_select_own" on public.requests;
create policy "req_select_own" on public.requests for select to authenticated using (user_id = auth.uid());

-- Проверка после выполнения (вручную, из SQL-редактора):
--   select grantee, privilege_type from information_schema.role_table_grants
--   where table_schema = 'public' and table_name = 'requests' and grantee in ('anon','authenticated');
-- Ожидается: anon — INSERT; authenticated — INSERT и SELECT.
