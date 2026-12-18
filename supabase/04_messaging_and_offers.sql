-- =========================================================================
-- GELENGIDEN KAMPUSTE - ASAMA 4: MESAJLASMA VE FIYAT TEKLIFI SISTEMI
-- =========================================================================
-- Supabase Dashboard -> SQL Editor (Primary database secili) icinde calistirin.
-- =========================================================================

-- 1) Konusmalar tablosu (her alici + ilan icin tek konusma)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  category_tab text not null default 'kiralik'
    check (category_tab in ('kiralik', 'satilik', 'ev')),
  last_message_text text not null default '',
  last_message_at timestamptz not null default now(),
  buyer_unread integer not null default 0,
  seller_unread integer not null default 0,
  created_at timestamptz not null default now(),
  unique (listing_id, buyer_id),
  check (buyer_id <> seller_id)
);

create index if not exists idx_conversations_buyer
  on public.conversations (buyer_id, last_message_at desc);

create index if not exists idx_conversations_seller
  on public.conversations (seller_id, last_message_at desc);

revoke all on public.conversations from anon;
grant select, insert, update on public.conversations to authenticated;

alter table public.conversations enable row level security;

drop policy if exists "conversations_select_participant" on public.conversations;
create policy "conversations_select_participant"
  on public.conversations
  for select
  to authenticated
  using (auth.uid() = buyer_id or auth.uid() = seller_id);

drop policy if exists "conversations_insert_buyer" on public.conversations;
create policy "conversations_insert_buyer"
  on public.conversations
  for insert
  to authenticated
  with check (auth.uid() = buyer_id and auth.uid() <> seller_id);

drop policy if exists "conversations_update_participant" on public.conversations;
create policy "conversations_update_participant"
  on public.conversations
  for update
  to authenticated
  using (auth.uid() = buyer_id or auth.uid() = seller_id)
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);

-- 2) Mesajlar tablosu
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 1),
  message_type text not null default 'text'
    check (message_type in ('text', 'offer', 'system')),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation
  on public.messages (conversation_id, created_at asc);

-- Yeni mesaj eklendiginde konusma ozetini ve okunmamis sayacini otomatik guncelle
create or replace function public.on_message_inserted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
     set last_message_text = left(new.body, 140),
         last_message_at = new.created_at,
         seller_unread = case when new.sender_id = buyer_id then seller_unread + 1 else seller_unread end,
         buyer_unread = case when new.sender_id = seller_id then buyer_unread + 1 else buyer_unread end
   where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists trg_messages_update_conversation on public.messages;
create trigger trg_messages_update_conversation
  after insert on public.messages
  for each row
  execute function public.on_message_inserted();

revoke all on public.messages from anon;
grant select, insert on public.messages to authenticated;

alter table public.messages enable row level security;

drop policy if exists "messages_select_participant" on public.messages;
create policy "messages_select_participant"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1
        from public.conversations c
       where c.id = conversation_id
         and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

drop policy if exists "messages_insert_participant" on public.messages;
create policy "messages_insert_participant"
  on public.messages
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and exists (
      select 1
        from public.conversations c
       where c.id = conversation_id
         and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
  );

-- 3) Fiyat Teklifleri tablosu
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  proposed_by uuid not null references public.profiles(id) on delete cascade,
  amount numeric(10, 2) not null check (amount > 0),
  period text not null default 'tek_sefer'
    check (period in ('gunluk', 'aylik', 'tek_sefer')),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected', 'countered')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_offers_conversation
  on public.offers (conversation_id, created_at desc);

create index if not exists idx_offers_users
  on public.offers (buyer_id, seller_id, created_at desc);

drop trigger if exists trg_offers_updated_at on public.offers;
create trigger trg_offers_updated_at
  before update on public.offers
  for each row
  execute function public.set_updated_at();

-- Teklif ilk kez onaylandiginda taraflarin el sikisma sayacini artir
create or replace function public.on_offer_accepted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (old.status <> 'accepted' and new.status = 'accepted') then
    update public.profiles
       set handshake_count = handshake_count + 1
     where id in (new.buyer_id, new.seller_id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_offers_accepted_handshake on public.offers;
create trigger trg_offers_accepted_handshake
  after update on public.offers
  for each row
  execute function public.on_offer_accepted();

revoke all on public.offers from anon;
grant select, insert, update on public.offers to authenticated;

alter table public.offers enable row level security;

drop policy if exists "offers_select_participant" on public.offers;
create policy "offers_select_participant"
  on public.offers
  for select
  to authenticated
  using (auth.uid() = buyer_id or auth.uid() = seller_id);

drop policy if exists "offers_insert_participant" on public.offers;
create policy "offers_insert_participant"
  on public.offers
  for insert
  to authenticated
  with check (
    auth.uid() = proposed_by
    and (auth.uid() = buyer_id or auth.uid() = seller_id)
    and exists (
      select 1
        from public.conversations c
       where c.id = conversation_id
         and c.buyer_id = buyer_id
         and c.seller_id = seller_id
         and c.listing_id = listing_id
    )
  );

drop policy if exists "offers_update_participant" on public.offers;
create policy "offers_update_participant"
  on public.offers
  for update
  to authenticated
  using (auth.uid() = buyer_id or auth.uid() = seller_id)
  with check (auth.uid() = buyer_id or auth.uid() = seller_id);

-- 4) Realtime canli dinleme yayinina ekle
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'offers'
  ) then
    alter publication supabase_realtime add table public.offers;
  end if;
exception
  when others then
    raise notice 'Realtime yayini otomatik eklenemedi; gerekirse Database -> Publications altindan acilabilir.';
end
$$;
