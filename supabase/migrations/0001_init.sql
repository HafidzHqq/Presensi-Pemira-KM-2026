-- =============================================================================
-- Presensi Pemira KM ITERA 2026 — skema Supabase (PostgreSQL)
-- =============================================================================
-- Catatan desain penting:
--
-- 1. Kolom waktu (`created_at`, `scanned_at`) bertipe `text` dengan format
--    `YYYY-MM-DD HH:MM:SS` (waktu lokal WIB), BUKAN `timestamptz`.
--    Seluruh frontend memotong string ini (`.split(" ")[1]`, `.slice(11, 19)`)
--    dan aplikasi ini memang mencatat waktu lokal tanpa zona. Mengubahnya ke
--    `timestamptz` akan menggeser semua jam yang tampil ke UTC.
--
-- 2. `students.angkatan` adalah generated column agar perhitungan per angkatan
--    bisa dilakukan langsung di SQL (monitor & dashboard tidak lagi perlu
--    menarik 21.000+ baris mahasiswa ke memori Node).
--    Logikanya harus tetap identik dengan `getAngkatanFromNim()` di
--    `src/lib/nim-utils.ts`.
--
-- 3. `attendance` memakai FK cascade ke `sessions` dan `students`, jadi
--    penghapusan sesi/mahasiswa otomatis membersihkan presensinya
--    (menggantikan cascade manual di kode lama).
--
-- 4. RLS diaktifkan dengan policy permisif, sama seperti `firestore.rules`
--    sebelumnya. Proteksi sebenarnya ada di middleware Next.js + JWT
--    (HTTP-only cookie). Jalankan file ini di SQL Editor Supabase.
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ----------------------------------------------------------------------------
-- admins
-- ----------------------------------------------------------------------------
create table if not exists public.admins (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  password_hash text not null,
  name          text not null,
  created_at    text not null
);

-- ----------------------------------------------------------------------------
-- sessions
-- ----------------------------------------------------------------------------
create table if not exists public.sessions (
  id         text primary key,
  title      text not null,
  date       text not null,
  note       text,
  status     text not null default 'active'
             check (status in ('active', 'closed')),
  created_at text not null,
  -- Sesi tetap bawaan sistem: tidak bisa dihapus, hanya bisa ditutup/dibuka.
  locked     boolean not null default false,
  -- Urutan tampil sesi terkunci (kecil di atas).
  sort_order integer
);

-- ----------------------------------------------------------------------------
-- students
-- ----------------------------------------------------------------------------
create table if not exists public.students (
  id         uuid primary key default gen_random_uuid(),
  nim        text not null unique,
  name       text not null,
  created_at text not null,

  -- Kolom data master (opsional, diisi dari DATA_MASTER.csv).
  email              text,
  prodi              text,
  fakultas           text,
  jenjang            text,
  status_pemeriksaan text,

  -- Harus identik dengan `getAngkatanFromNim()` di src/lib/nim-utils.ts.
  angkatan text generated always as (
    case
      when nim like '1%' and length(nim) >= 3 then '20' || substring(nim from 2 for 2)
      when left(nim, 2) in ('20','21','22','23','24','25','26','27') then '20' || left(nim, 2)
      else '-'
    end
  ) stored
);

create index if not exists students_angkatan_idx on public.students (angkatan);
create index if not exists students_name_idx on public.students (lower(name));

-- ----------------------------------------------------------------------------
-- attendance
-- ----------------------------------------------------------------------------
-- `unique (session_id, nim)` menggantikan ID dokumen deterministik
-- `${session_id}_${nim}` yang dipakai di Firestore.
create table if not exists public.attendance (
  id         uuid primary key default gen_random_uuid(),
  session_id text not null references public.sessions (id) on delete cascade,
  nim        text not null references public.students (nim) on update cascade on delete cascade,
  name       text not null,
  scanned_at text not null,

  constraint attendance_session_nim_key unique (session_id, nim)
);

create index if not exists attendance_nim_idx on public.attendance (nim);

-- ----------------------------------------------------------------------------
-- View: sesi + jumlah presensi (pengganti getCountFromServer Firestore)
-- ----------------------------------------------------------------------------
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
  count(a.id)::bigint as total_attendance
from public.sessions s
left join public.attendance a on a.session_id = s.id
group by s.id, s.title, s.date, s.note, s.status, s.created_at, s.locked, s.sort_order;

-- ----------------------------------------------------------------------------
-- RPC: rekap per angkatan untuk satu sesi
-- ----------------------------------------------------------------------------
create or replace function public.angkatan_stats(p_session_id text)
returns table (year text, total bigint, hadir bigint)
language sql
stable
as $$
  select
    s.angkatan as year,
    count(*)::bigint as total,
    count(a.id)::bigint as hadir
  from public.students s
  left join public.attendance a
    on a.nim = s.nim
   and a.session_id = p_session_id
  group by s.angkatan
$$;

-- ----------------------------------------------------------------------------
-- RPC: mahasiswa yang belum presensi pada satu sesi (terbatas)
-- ----------------------------------------------------------------------------
drop function if exists public.pending_students(text, integer);

create or replace function public.pending_students(
  p_session_id text,
  p_limit integer default 4
)
returns table (id uuid, nim text, name text, created_at text)
language sql
stable
as $$
  select s.id, s.nim, s.name, s.created_at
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

-- ----------------------------------------------------------------------------
-- RLS — permisis permisif, sejalan dengan firestore.rules sebelumnya.
-- ----------------------------------------------------------------------------
alter table public.admins     enable row level security;
alter table public.sessions   enable row level security;
alter table public.students   enable row level security;
alter table public.attendance enable row level security;

drop policy if exists admins_all on public.admins;
create policy admins_all on public.admins
  for all to anon, authenticated using (true) with check (true);

drop policy if exists sessions_all on public.sessions;
create policy sessions_all on public.sessions
  for all to anon, authenticated using (true) with check (true);

drop policy if exists students_all on public.students;
create policy students_all on public.students
  for all to anon, authenticated using (true) with check (true);

drop policy if exists attendance_all on public.attendance;
create policy attendance_all on public.attendance
  for all to anon, authenticated using (true) with check (true);

-- ----------------------------------------------------------------------------
-- GRANT — akses lewat PostgREST (peran `anon` karena app memakai JWT sendiri).
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.admins     to anon, authenticated;
grant select, insert, update, delete on public.sessions   to anon, authenticated;
grant select, insert, update, delete on public.students   to anon, authenticated;
grant select, insert, update, delete on public.attendance to anon, authenticated;

grant select on public.sessions_with_counts to anon, authenticated;

grant execute on function public.angkatan_stats(text) to anon, authenticated;
grant execute on function public.pending_students(text, integer) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Beri tahu PostgREST agar schema cache-nya disegarkan.
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';
