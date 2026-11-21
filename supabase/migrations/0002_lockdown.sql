-- =============================================================================
-- Lockdown akses data + query statistik tanpa menarik seluruh data master
-- =============================================================================
-- Masalah sebelumnya: publishable key bersifat publik dan policy RLS `using
-- (true)` membuat siapa pun bisa mengambil seluruh tabel lewat REST Supabase,
-- termasuk hash kata sandi admin. Mulai migrasi ini, akses anon hanya diperbolehkan
-- bila request membawa header rahasia server (`X-App-Data-Secret`).
-- Header tersebut TIDAK pernah dikirim ke browser.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists app;

create table if not exists app.settings (
  key   text primary key,
  value text not null
);

-- Secret dibuat sekali di database. Nilainya tidak ditulis di file SQL/repo.
insert into app.settings (key, value)
select 'data_secret', encode(gen_random_bytes(32), 'hex')
where not exists (select 1 from app.settings where key = 'data_secret');

revoke all on table app.settings from public, anon, authenticated;

-- Fungsi security definer: anon boleh memanggil, tetapi hanya mendapat boolean.
-- Ia membaca secret dari tabel yang tidak bisa dibaca role anon.
create or replace function app.has_data_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    current_setting('request.headers', true)::json ->> 'x-app-data-secret',
    ''
  ) = (select value from app.settings where key = 'data_secret');
$$;

revoke all on function app.has_data_access() from public, anon, authenticated;
grant execute on function app.has_data_access() to anon, authenticated;

-- Timpa policy permisif dari 0001_init.sql.
drop policy if exists admins_all on public.admins;
create policy admins_all on public.admins
  for all to anon, authenticated
  using (app.has_data_access()) with check (app.has_data_access());

drop policy if exists sessions_all on public.sessions;
create policy sessions_all on public.sessions
  for all to anon, authenticated
  using (app.has_data_access()) with check (app.has_data_access());

drop policy if exists students_all on public.students;
create policy students_all on public.students
  for all to anon, authenticated
  using (app.has_data_access()) with check (app.has_data_access());

drop policy if exists attendance_all on public.attendance;
create policy attendance_all on public.attendance
  for all to anon, authenticated
  using (app.has_data_access()) with check (app.has_data_access());

-- Denormalisasi ringan: presensi menyimpan prodi/angkatan agar daftar hadir
-- tidak perlu lookup ke tabel master untuk setiap baris.
alter table public.attendance
  add column if not exists prodi text,
  add column if not exists angkatan text;

create index if not exists attendance_session_scanned_idx
  on public.attendance (session_id, scanned_at desc);

create index if not exists students_name_trgm_idx
  on public.students using gin (name extensions.gin_trgm_ops);

create index if not exists students_prodi_trgm_idx
  on public.students using gin (prodi extensions.gin_trgm_ops);

-- RPC daftar mahasiswa belum presensi ikut mengembalikan data master yang
-- dipakai dashboard, supaya tidak perlu menarik 21.000+ baris ke Node.
drop function if exists public.pending_students(text, integer);

create or replace function public.pending_students(
  p_session_id text,
  p_limit integer default 4
)
returns table (
  id uuid,
  nim text,
  name text,
  created_at text,
  prodi text,
  angkatan text,
  fakultas text
)
language sql
stable
as $$
  select s.id, s.nim, s.name, s.created_at, s.prodi, s.angkatan, s.fakultas
  from public.students s
  where not exists (
    select 1
    from public.attendance a
    where a.session_id = p_session_id
      and a.nim = s.nim
  )
  order by s.nim
  limit greatest(p_limit, 0)
$$;

grant execute on function public.pending_students(text, integer) to anon, authenticated;

notify pgrst, 'reload schema';
