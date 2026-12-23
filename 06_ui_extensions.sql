-- =========================================================================
-- GELENGIDEN KAMPUSTE - UI REDESIGN EK BACKEND ALTYAPISI (06)
-- =========================================================================
-- Mevcut main dalindaki calisan tablolari BOZMAZ (DROP TABLE icermez).
-- Supabase Dashboard -> SQL Editor (Primary database secili) icinde calistirin.
-- =========================================================================

-- 1) PROFILES: Sayfa 23 (Ayarlar) ve Sayfa 24 (Kullanici Bilgilerim) alanlari
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists country text not null default '';
alter table public.profiles add column if not exists city text not null default '';
alter table public.profiles add column if not exists university text not null default '';
alter table public.profiles add column if not exists department text not null default '';
alter table public.profiles add column if not exists preferred_language text not null default 'Türkçe';
alter table public.profiles add column if not exists location_text text not null default '';
alter table public.profiles add column if not exists notifications_enabled boolean not null default true;

-- 2) RENTAL_INSPECTIONS: Sayfa 14-16 (Not, Iptal, Itiraz, Kalan Sure)
alter table public.rental_inspections add column if not exists owner_note text not null default '';
alter table public.rental_inspections add column if not exists dispute_reason text not null default '';
alter table public.rental_inspections add column if not exists handover_deadline_at timestamptz;

do $$
declare
  c_name text;
begin
  select conname into c_name
    from pg_constraint
   where conrelid = 'public.rental_inspections'::regclass
     and contype = 'c'
     and pg_get_constraintdef(oid) like '%awaiting_handover%';

  if c_name is not null then
    execute format('alter table public.rental_inspections drop constraint %I', c_name);
  end if;

  alter table public.rental_inspections
    add constraint rental_inspections_status_check
    check (status in (
      'awaiting_handover',
      'pending_renter_approval',
      'active_rental',
      'pending_return_approval',
      'completed',
      'disputed',
      'cancelled'
    ));
end
$$;

-- 3) CART_ITEMS & COUPONS: Sayfa 22 (Sepetim & Kuponlarim)
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  deal_type text not null default 'kiralik'
    check (deal_type in ('kiralik', 'satilik', 'ev_paylasimi')),
  rental_days integer not null default 1 check (rental_days >= 1),
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  total_price numeric(10, 2) not null check (total_price >= 0),
  selected boolean not null default true,
  status text not null default 'in_cart'
    check (status in ('in_cart', 'checked_out')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id <> seller_id)
);

create unique index if not exists idx_cart_active_user_listing
  on public.cart_items (user_id, listing_id)
  where status = 'in_cart';

create index if not exists idx_cart_user_status
  on public.cart_items (user_id, status, created_at desc);

drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at
  before update on public.cart_items
  for each row
  execute function public.set_updated_at();

revoke all on public.cart_items from anon;
grant select, insert, update, delete on public.cart_items to authenticated;

alter table public.cart_items enable row level security;

drop policy if exists "cart_items_select_own" on public.cart_items;
create policy "cart_items_select_own"
  on public.cart_items
  for select
  to authenticated
  using (auth.uid() = user_id or (status = 'checked_out' and auth.uid() = seller_id));

drop policy if exists "cart_items_insert_own" on public.cart_items;
create policy "cart_items_insert_own"
  on public.cart_items
  for insert
  to authenticated
  with check (auth.uid() = user_id and user_id <> seller_id);

drop policy if exists "cart_items_update_own" on public.cart_items;
create policy "cart_items_update_own"
  on public.cart_items
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "cart_items_delete_own" on public.cart_items;
create policy "cart_items_delete_own"
  on public.cart_items
  for delete
  to authenticated
  using (auth.uid() = user_id);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_amount numeric(10, 2) not null default 0 check (discount_amount >= 0),
  discount_percent integer not null default 0 check (discount_percent between 0 and 100),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

revoke all on public.coupons from anon;
grant select on public.coupons to authenticated;

alter table public.coupons enable row level security;

drop policy if exists "coupons_select_active" on public.coupons;
create policy "coupons_select_active"
  on public.coupons
  for select
  to authenticated
  using (is_active = true);

-- 4) SUPPORT_TICKETS: Sayfa 25 (Musteri Hizmetleri - Talep Olustur / Taleplerim)
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null check (char_length(trim(subject)) >= 3),
  message text not null check (char_length(trim(message)) >= 3),
  category text not null default 'genel'
    check (category in ('genel', 'odeme', 'iade', 'teslimat', 'teknik', 'canli_destek')),
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_user
  on public.support_tickets (user_id, created_at desc);

drop trigger if exists trg_support_tickets_updated_at on public.support_tickets;
create trigger trg_support_tickets_updated_at
  before update on public.support_tickets
  for each row
  execute function public.set_updated_at();

revoke all on public.support_tickets from anon;
grant select, insert, update, delete on public.support_tickets to authenticated;

alter table public.support_tickets enable row level security;

drop policy if exists "support_tickets_select_own" on public.support_tickets;
create policy "support_tickets_select_own"
  on public.support_tickets
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "support_tickets_insert_own" on public.support_tickets;
create policy "support_tickets_insert_own"
  on public.support_tickets
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "support_tickets_update_own" on public.support_tickets;
create policy "support_tickets_update_own"
  on public.support_tickets
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "support_tickets_delete_own" on public.support_tickets;
create policy "support_tickets_delete_own"
  on public.support_tickets
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5) REPORTS: Sayfa 23 (Sikayet et) ve Sayfa 18 (Geri Bildirim Ver)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'complaint'
    check (kind in ('complaint', 'feedback')),
  target_listing_id uuid references public.listings(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  message text not null check (char_length(trim(message)) >= 3),
  status text not null default 'open'
    check (status in ('open', 'reviewed', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_reporter
  on public.reports (reporter_id, created_at desc);

revoke all on public.reports from anon;
grant select, insert on public.reports to authenticated;

alter table public.reports enable row level security;

drop policy if exists "reports_select_own" on public.reports;
create policy "reports_select_own"
  on public.reports
  for select
  to authenticated
  using (auth.uid() = reporter_id);

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own"
  on public.reports
  for insert
  to authenticated
  with check (auth.uid() = reporter_id);
