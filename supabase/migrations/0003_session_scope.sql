create or replace function public.session_scope(p_session_id text)
returns text
language sql
stable
as $$
  select case p_session_id
    when 'session-fixed-tpb' then 'tpb'
    when 'session-fixed-fs' then 'fs'
    when 'session-fixed-fti' then 'fti'
    when 'session-fixed-ftik' then 'ftik'
    else 'all'
  end
$$;

create or replace function public.eligible_students(p_session_id text)
returns setof public.students
language sql
stable
as $$
  select s.*
  from public.students s
  where coalesce(s.jenjang, 'S1') = 'S1'
    and s.nim like '1%'
    and case public.session_scope(p_session_id)
      when 'tpb' then s.nim like '126%'
      when 'fs' then s.fakultas = 'FAKULTAS SAINS' and s.nim not like '126%'
      when 'fti' then s.fakultas = 'FAKULTAS TEKNOLOGI INDUSTRI' and s.nim not like '126%'
      when 'ftik' then s.fakultas = 'FAKULTAS TEKNOLOGI INFRASTRUKTUR DAN KEWILAYAHAN' and s.nim not like '126%'
      else true
    end
$$;

create or replace function public.eligible_student_count(p_session_id text)
returns bigint
language sql
stable
as $$
  select count(*)::bigint from public.eligible_students(p_session_id)
$$;

create or replace function public.is_student_eligible(p_session_id text, p_nim text)
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from public.eligible_students(p_session_id) s where s.nim = p_nim
  )
$$;

create or replace function public.attendance_for_session(p_session_id text)
returns table (
  id uuid,
  session_id text,
  nim text,
  name text,
  scanned_at text,
  prodi text,
  angkatan text,
  fakultas text
)
language sql
stable
as $$
  select
    a.id,
    a.session_id,
    a.nim,
    a.name,
    a.scanned_at,
    s.prodi,
    s.angkatan,
    s.fakultas
  from public.attendance a
  join public.eligible_students(p_session_id) s on s.nim = a.nim
  where a.session_id = p_session_id
  order by a.scanned_at desc
$$;

create or replace function public.recent_attendance_for_session(
  p_session_id text,
  p_limit integer default 10
)
returns table (
  id uuid,
  session_id text,
  nim text,
  name text,
  scanned_at text,
  prodi text,
  angkatan text,
  fakultas text
)
language sql
stable
as $$
  select
    a.id,
    a.session_id,
    a.nim,
    a.name,
    a.scanned_at,
    s.prodi,
    s.angkatan,
    s.fakultas
  from public.attendance a
  join public.eligible_students(p_session_id) s on s.nim = a.nim
  where a.session_id = p_session_id
  order by a.scanned_at desc
  limit greatest(p_limit, 0)
$$;

create or replace function public.angkatan_stats(p_session_id text)
returns table (year text, total bigint, hadir bigint)
language sql
stable
as $$
  select
    s.angkatan as year,
    count(*)::bigint as total,
    count(a.id)::bigint as hadir
  from public.eligible_students(p_session_id) s
  left join public.attendance a
    on a.nim = s.nim
   and a.session_id = p_session_id
  group by s.angkatan
$$;

drop function if exists public.pending_students(text, integer);

create or replace function public.pending_students(
  p_session_id text,
  p_limit integer default 4
)
returns table (id uuid, nim text, name text, created_at text, prodi text, angkatan text, fakultas text)
language sql
stable
as $$
  select s.id, s.nim, s.name, s.created_at, s.prodi, s.angkatan, s.fakultas
  from public.eligible_students(p_session_id) s
  where not exists (
    select 1
    from public.attendance a
    where a.session_id = p_session_id
      and a.nim = s.nim
  )
  order by s.nim
  limit greatest(p_limit, 0)
$$;

create or replace view public.sessions_with_counts
with (security_invoker = true) as
select
  s.id,
  s.title,
  s.date,
  s.note,
  s.status,
  s.created_at,
  s.locked,
  s.sort_order,
  count(e.nim)::bigint as total_attendance
from public.sessions s
left join public.attendance a on a.session_id = s.id
left join public.eligible_students(s.id) e on e.nim = a.nim
group by s.id, s.title, s.date, s.note, s.status, s.created_at, s.locked, s.sort_order;

create or replace function public.students_for_session_count(
  p_session_id text,
  p_search text default ''
)
returns bigint
language sql
stable
as $$
  select count(*)::bigint
  from public.eligible_students(p_session_id) s
  where coalesce(p_search, '') = ''
     or s.nim ilike '%' || p_search || '%'
     or s.name ilike '%' || p_search || '%'
     or s.prodi ilike '%' || p_search || '%'
     or s.fakultas ilike '%' || p_search || '%'
$$;

create or replace function public.students_for_session(
  p_session_id text,
  p_search text default '',
  p_limit integer default 100,
  p_offset integer default 0
)
returns table (
  id uuid,
  nim text,
  name text,
  created_at text,
  email text,
  prodi text,
  fakultas text,
  jenjang text,
  status_pemeriksaan text,
  angkatan text
)
language sql
stable
as $$
  select
    s.id, s.nim, s.name, s.created_at, s.email,
    s.prodi, s.fakultas, s.jenjang, s.status_pemeriksaan, s.angkatan
  from public.eligible_students(p_session_id) s
  where coalesce(p_search, '') = ''
     or s.nim ilike '%' || p_search || '%'
     or s.name ilike '%' || p_search || '%'
     or s.prodi ilike '%' || p_search || '%'
     or s.fakultas ilike '%' || p_search || '%'
  order by s.nim
  limit greatest(p_limit, 0)
  offset greatest(p_offset, 0)
$$;

grant execute on function public.session_scope(text) to anon, authenticated;
grant execute on function public.eligible_students(text) to anon, authenticated;
grant execute on function public.eligible_student_count(text) to anon, authenticated;
grant execute on function public.is_student_eligible(text, text) to anon, authenticated;
grant execute on function public.attendance_for_session(text) to anon, authenticated;
grant execute on function public.recent_attendance_for_session(text, integer) to anon, authenticated;
grant execute on function public.angkatan_stats(text) to anon, authenticated;
grant execute on function public.pending_students(text, integer) to anon, authenticated;
grant execute on function public.students_for_session_count(text, text) to anon, authenticated;
grant execute on function public.students_for_session(text, text, integer, integer) to anon, authenticated;

notify pgrst, 'reload schema';
