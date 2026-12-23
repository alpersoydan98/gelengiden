-- =========================================================================
-- GELENGIDEN KAMPUSTE - ASAMA 2: FOTOGRAF STORAGE VE ILANLAR (LISTINGS)
-- =========================================================================
-- Supabase Dashboard -> SQL Editor (Primary database secili) icinde calistirin.
-- Mevcut verileri silmez (DROP TABLE icermez).
-- =========================================================================

-- 1) Ilanlar tablosu
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  description text not null default '',
  condition text not null default 'Az kullanılmış'
    check (condition in ('Az kullanılmış', 'Yeni', 'Yeni & Etiketli')),
  has_defect boolean not null default false,
  listing_type text not null default 'kiralik'
    check (listing_type in ('kiralik', 'satilik', 'ihtiyac', 'ev_paylasimi')),
  category text not null default 'Diğer'
    check (category in ('Ev & Yaşam', 'Kitap', 'Kırtasiye', 'Teknoloji', 'Giyim', 'Diğer')),
  brand text not null default '',
  rent_price numeric(10, 2) check (rent_price is null or rent_price >= 0),
  sale_price numeric(10, 2) check (sale_price is null or sale_price >= 0),
  budget_price numeric(10, 2) check (budget_price is null or budget_price >= 0),
  image_urls text[] not null default '{}',
  status text not null default 'active'
    check (status in ('active', 'draft', 'archived', 'sold', 'rented')),
  likes_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indeksler (Hizli listeleme ve filtreleme)
create index if not exists idx_listings_owner_created
  on public.listings (owner_id, created_at desc);

create index if not exists idx_listings_feed
  on public.listings (status, listing_type, created_at desc);

create index if not exists idx_listings_category
  on public.listings (category);

-- updated_at tetikleyicisi
drop trigger if exists trg_listings_updated_at on public.listings;
create trigger trg_listings_updated_at
  before update on public.listings
  for each row
  execute function public.set_updated_at();

-- 2) Yetkiler (GRANT) ve Row Level Security (RLS)
revoke all on public.listings from anon;
grant select, insert, update, delete on public.listings to authenticated;

alter table public.listings enable row level security;

drop policy if exists "listings_select_authenticated" on public.listings;
create policy "listings_select_authenticated"
  on public.listings
  for select
  to authenticated
  using (status = 'active' or auth.uid() = owner_id);

drop policy if exists "listings_insert_own" on public.listings;
create policy "listings_insert_own"
  on public.listings
  for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "listings_update_own" on public.listings;
create policy "listings_update_own"
  on public.listings
  for update
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "listings_delete_own" on public.listings;
create policy "listings_delete_own"
  on public.listings
  for delete
  to authenticated
  using (auth.uid() = owner_id);

-- 3) Fotograf yukleme alani (Supabase Storage Bucket: listing-images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-images',
  'listing-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880;

-- Storage RLS politikalari (kullanici yalnizca kendi UUID klasorune yukleyip silebilir)
do $$
begin
  drop policy if exists "listing_images_public_read" on storage.objects;
  create policy "listing_images_public_read"
    on storage.objects
    for select
    to public
    using (bucket_id = 'listing-images');

  drop policy if exists "listing_images_auth_insert" on storage.objects;
  create policy "listing_images_auth_insert"
    on storage.objects
    for insert
    to authenticated
    with check (
      bucket_id = 'listing-images'
      and (storage.foldername(name))[1] = auth.uid()::text
    );

  drop policy if exists "listing_images_owner_update" on storage.objects;
  create policy "listing_images_owner_update"
    on storage.objects
    for update
    to authenticated
    using (
      bucket_id = 'listing-images'
      and (storage.foldername(name))[1] = auth.uid()::text
    );

  drop policy if exists "listing_images_owner_delete" on storage.objects;
  create policy "listing_images_owner_delete"
    on storage.objects
    for delete
    to authenticated
    using (
      bucket_id = 'listing-images'
      and (storage.foldername(name))[1] = auth.uid()::text
    );
exception
  when insufficient_privilege then
    raise notice 'Storage politikalari SQL Editor rolunden eklenemedi; Storage -> Policies panelinden tanimlanmalidir.';
end
$$;
