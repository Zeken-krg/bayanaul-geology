-- 027: заявки с сайта в кабинете (вкладка «Заявки», только руководство).
-- Руководство видит все заявки, меняет статус и пишет заметку «что сделано»; каждое изменение попадает в журнал.
-- Выполнить один раз в Supabase → SQL Editor → Run. Можно повторно.

alter table public.requests add column if not exists admin_note text check (char_length(admin_note) <= 2000);

-- Посетитель не может прислать заявку с уже заполненной заметкой
drop policy if exists "req_insert" on public.requests;
create policy "req_insert" on public.requests for insert to anon, authenticated
  with check (status = 'new' and admin_note is null and (user_id is null or user_id = auth.uid()));

-- Заметка служебная: прямое чтение этой колонки закрыто, руководству её отдаёт admin_requests().
revoke select on public.requests from authenticated;
grant select (id, user_id, name, phone, service, message, status, created_at, object_id) on public.requests to authenticated;

create or replace function public.admin_requests(p_limit int default 500)
returns table (id bigint, name text, phone text, service text, message text, status text, admin_note text, created_at timestamptz, history jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Заявки видит только руководство' using errcode = '42501'; end if;
  return query
    select r.id, r.name, r.phone, r.service, r.message, r.status, r.admin_note, r.created_at,
      coalesce((select jsonb_agg(jsonb_build_object('at', a.at, 'who', coalesce(p.full_name, ''), 'details', a.details) order by a.id desc)
                from public.audit_log a left join public.profiles p on p.id = a.user_id
                where a.action = 'request.update' and a.target = r.id::text), '[]'::jsonb)
    from public.requests r
    order by r.created_at desc, r.id desc
    limit least(greatest(coalesce(p_limit, 500), 1), 2000);
end $$;
revoke all on function public.admin_requests(int) from public, anon;
grant execute on function public.admin_requests(int) to authenticated;

create or replace function public.new_requests_count() returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.requests where status = 'new' and public.is_admin()
$$;
revoke all on function public.new_requests_count() from public, anon;
grant execute on function public.new_requests_count() to authenticated;

create or replace function public.update_request(p_id bigint, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare old public.requests; note text := nullif(btrim(coalesce(p_note, '')), ''); d jsonb;
begin
  if not public.is_admin() then raise exception 'Заявки меняет только руководство' using errcode = '42501'; end if;
  if p_status not in ('new','work','done','cancel') then raise exception 'Неизвестный статус'; end if;
  select * into old from public.requests where id = p_id for update;
  if not found then raise exception 'Заявка не найдена'; end if;
  if old.status = p_status and old.admin_note is not distinct from note then return; end if;
  update public.requests set status = p_status, admin_note = note where id = p_id;
  d := jsonb_build_object('title', 'Заявка: ' || old.name);
  if old.status <> p_status then d := d || jsonb_build_object('from', old.status, 'to', p_status); end if;
  if old.admin_note is distinct from note then d := d || jsonb_build_object('note', coalesce(note, '')); end if;
  perform public.write_audit('request.update', p_id::text, d);
end $$;
revoke all on function public.update_request(bigint, text, text) from public, anon;
grant execute on function public.update_request(bigint, text, text) to authenticated;
