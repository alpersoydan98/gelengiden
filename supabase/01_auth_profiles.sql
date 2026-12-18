-- =========================================================================
-- GELENGIDEN KAMPUSTE - ASAMA 1: PROFIL TABLOSU, YETKILER VE RLS POLITIKALARI
-- =========================================================================
-- Bu SQL dosyasini Supabase Dashboard -> SQL Editor (Primary database secili)
-- icinde calistirin. Mevcut verileri silmez (DROP TABLE icermez).
-- =========================================================================

-- 1) Kullanici profilleri tablosu
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  username text unique,
  avatar_url text,
  rating numeric(3, 2) not null default 0.00,
  rating_count integer not null default 0,
  handshake_count integer not null default 0,
  sales_count integer not null default 0,
  rentals_count integer not null default 0,
  followers_count integer not null default 0,
  following_count integer not null default 0,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Onceden eksik sutunlu bir profiles tablosu varsa guvenle tamamla
alter table public.profiles add column if not exists full_name text not null default '';
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists rating numeric(3, 2) not null default 0.00;
alter table public.profiles add column if not exists rating_count integer not null default 0;
alter table public.profiles add column if not exists handshake_count integer not null default 0;
alter table public.profiles add column if not exists sales_count integer not null default 0;
alter table public.profiles add column if not exists rentals_count integer not null default 0;
alter table public.profiles add column if not exists followers_count integer not null default 0;
alter table public.profiles add column if not exists following_count integer not null default 0;
alter table public.profiles add column if not exists is_verified boolean not null default false;
alter table public.profiles add column if not exists created_at timestamptz not null default now();
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- 2) updated_at alanini otomatik guncelleyen fonksiyon ve tetikleyici
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- 3) Yeni kullanici kayit oldugunda otomatik profil olusturan fonksiyon
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
  user_full_name text;
begin
  user_full_name := coalesce(trim(new.raw_user_meta_data ->> 'full_name'), '');

  base_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'ogrenci'
  );
  base_username := lower(regexp_replace(base_username, '[^a-zA-Z0-9_]', '', 'g'));
  if length(base_username) < 3 then
    base_username := 'ogrenci';
  end if;

  if exists (select 1 from public.profiles where username = base_username) then
    final_username := base_username || '_' || substr(replace(new.id::text, '-', ''), 1, 4);
  else
    final_username := base_username;
  end if;

  insert into public.profiles (
    id,
    full_name,
    username,
    is_verified
  ) values (
    new.id,
    user_full_name,
    final_username,
    coalesce(new.email ilike '%.edu.tr', false)
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 4) Sema ve Tablo Yetkileri (GRANT) + Row Level Security (RLS)
grant usage on schema public to anon, authenticated;
revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
