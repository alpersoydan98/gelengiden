-- =========================================================================
-- GELENGIDEN KAMPUSTE - ASAMA 3: FAVORILER, TAKIP VE ARAMA GECMISI
-- =========================================================================
-- Supabase Dashboard -> SQL Editor (Primary database secili) icinde calistirin.
-- =========================================================================

-- 1) Favoriler tablosu
create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create index if not exists idx_favorites_user
  on public.favorites (user_id, created_at desc);

create index if not exists idx_favorites_listing
  on public.favorites (listing_id);

-- Favori sayacini (listings.likes_count) sunucu tarafinda otomatik guncelle
create or replace function public.sync_listing_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.listings
       set likes_count = likes_count + 1
     where id = new.listing_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.listings
       set likes_count = greatest(likes_count - 1, 0)
     where id = old.listing_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_favorites_sync_count on public.favorites;
create trigger trg_favorites_sync_count
  after insert or delete on public.favorites
  for each row
  execute function public.sync_listing_likes_count();

revoke all on public.favorites from anon;
grant select, insert, delete on public.favorites to authenticated;

alter table public.favorites enable row level security;

drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own"
  on public.favorites
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own"
  on public.favorites
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own"
  on public.favorites
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 2) Takip tablosu (Satici Takip Et / Takipci sayaclari)
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create index if not exists idx_follows_following
  on public.follows (following_id);

create or replace function public.sync_profile_follow_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
    update public.profiles set followers_count = followers_count + 1 where id = new.following_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.profiles set following_count = greatest(following_count - 1, 0) where id = old.follower_id;
    update public.profiles set followers_count = greatest(followers_count - 1, 0) where id = old.following_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_follows_sync_counts on public.follows;
create trigger trg_follows_sync_counts
  after insert or delete on public.follows
  for each row
  execute function public.sync_profile_follow_counts();

revoke all on public.follows from anon;
grant select, insert, delete on public.follows to authenticated;

alter table public.follows enable row level security;

drop policy if exists "follows_select_authenticated" on public.follows;
create policy "follows_select_authenticated"
  on public.follows
  for select
  to authenticated
  using (true);

drop policy if exists "follows_insert_own" on public.follows;
create policy "follows_insert_own"
  on public.follows
  for insert
  to authenticated
  with check (auth.uid() = follower_id);

drop policy if exists "follows_delete_own" on public.follows;
create policy "follows_delete_own"
  on public.follows
  for delete
  to authenticated
  using (auth.uid() = follower_id);

-- 3) Kullanici Arama Gecmisi tablosu
create table if not exists public.search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  query text not null check (char_length(trim(query)) >= 1),
  created_at timestamptz not null default now()
);

create index if not exists idx_search_history_user
  on public.search_history (user_id, created_at desc);

revoke all on public.search_history from anon;
grant select, insert, delete on public.search_history to authenticated;

alter table public.search_history enable row level security;

drop policy if exists "search_history_select_own" on public.search_history;
create policy "search_history_select_own"
  on public.search_history
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "search_history_insert_own" on public.search_history;
create policy "search_history_insert_own"
  on public.search_history
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "search_history_delete_own" on public.search_history;
create policy "search_history_delete_own"
  on public.search_history
  for delete
  to authenticated
  using (auth.uid() = user_id);
