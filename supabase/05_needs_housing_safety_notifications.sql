-- =========================================================================
-- GELENGIDEN KAMPUSTE - ASAMA 5: KIRALAMA GUVENLIGI VE BILDIRIMLER
-- =========================================================================
-- Supabase Dashboard -> SQL Editor (Primary database secili) icinde calistirin.
-- =========================================================================

-- 1) Kiralama ve Teslim Guvenligi tablosu (s13, s14, s15)
create table if not exists public.rental_inspections (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null unique references public.conversations(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  renter_id uuid not null references public.profiles(id) on delete cascade,
  handover_media_urls text[] not null default '{}',
  handover_approved_by_renter boolean not null default false,
  return_media_urls text[] not null default '{}',
  return_approved_by_owner boolean not null default false,
  status text not null default 'awaiting_handover'
    check (status in (
      'awaiting_handover',
      'pending_renter_approval',
      'active_rental',
      'pending_return_approval',
      'completed'
    )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (owner_id <> renter_id)
);

drop trigger if exists trg_inspections_updated_at on public.rental_inspections;
create trigger trg_inspections_updated_at
  before update on public.rental_inspections
  for each row
  execute function public.set_updated_at();

revoke all on public.rental_inspections from anon;
grant select, insert, update on public.rental_inspections to authenticated;

alter table public.rental_inspections enable row level security;

drop policy if exists "inspections_select_participant" on public.rental_inspections;
create policy "inspections_select_participant"
  on public.rental_inspections
  for select
  to authenticated
  using (auth.uid() = owner_id or auth.uid() = renter_id);

drop policy if exists "inspections_insert_participant" on public.rental_inspections;
create policy "inspections_insert_participant"
  on public.rental_inspections
  for insert
  to authenticated
  with check (
    (auth.uid() = owner_id or auth.uid() = renter_id)
    and exists (
      select 1
        from public.conversations c
       where c.id = conversation_id
         and c.seller_id = owner_id
         and c.buyer_id = renter_id
         and c.listing_id = listing_id
    )
  );

drop policy if exists "inspections_update_participant" on public.rental_inspections;
create policy "inspections_update_participant"
  on public.rental_inspections
  for update
  to authenticated
  using (auth.uid() = owner_id or auth.uid() = renter_id)
  with check (auth.uid() = owner_id or auth.uid() = renter_id);

-- 2) Teslim Kanit Medyasi Storage Bucket (inspection-media)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'inspection-media',
  'inspection-media',
  true,
  20971520,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
    'video/mp4', 'video/webm', 'video/quicktime'
  ]
)
on conflict (id) do update
set public = true,
    file_size_limit = 20971520;

do $$
begin
  drop policy if exists "inspection_media_public_read" on storage.objects;
  create policy "inspection_media_public_read"
    on storage.objects
    for select
    to public
    using (bucket_id = 'inspection-media');

  drop policy if exists "inspection_media_auth_insert" on storage.objects;
  create policy "inspection_media_auth_insert"
    on storage.objects
    for insert
    to authenticated
    with check (
      bucket_id = 'inspection-media'
      and (storage.foldername(name))[1] = auth.uid()::text
    );

  drop policy if exists "inspection_media_owner_delete" on storage.objects;
  create policy "inspection_media_owner_delete"
    on storage.objects
    for delete
    to authenticated
    using (
      bucket_id = 'inspection-media'
      and (storage.foldername(name))[1] = auth.uid()::text
    );
exception
  when insufficient_privilege then
    raise notice 'Inspection storage politikalari dashboard uzerinden eklenmelidir.';
end
$$;

-- 3) Bildirimler tablosu (s18) - Yalnizca sunucu tetikleyicileri ekler
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_username text not null default '',
  kind text not null default 'offer'
    check (kind in ('offer', 'offer_accepted', 'message', 'inspection', 'comment')),
  title text not null,
  conversation_id uuid references public.conversations(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user
  on public.notifications (user_id, created_at desc);

revoke all on public.notifications from anon;
grant select, update, delete on public.notifications to authenticated;

alter table public.notifications enable row level security;

drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
  on public.notifications
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4) Teklif ve Mesajlar icin Otomatik Bildirim Tetikleyicileri
create or replace function public.notify_on_offer_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recipient_id uuid;
  actor_id_val uuid;
  actor_name text;
begin
  if (tg_op = 'INSERT') then
    actor_id_val := new.proposed_by;
    recipient_id := case when new.proposed_by = new.buyer_id then new.seller_id else new.buyer_id end;
    select coalesce(username, 'kullanici') into actor_name from public.profiles where id = actor_id_val;

    insert into public.notifications (user_id, actor_id, actor_username, kind, title, conversation_id, listing_id)
    values (
      recipient_id,
      actor_id_val,
      coalesce(actor_name, 'kullanici'),
      'offer',
      '@' || coalesce(actor_name, 'kullanici') || ' yeni teklif gönderdi (' || new.amount || ' ₺).',
      new.conversation_id,
      new.listing_id
    );
    return new;
  elsif (tg_op = 'UPDATE' and old.status <> 'accepted' and new.status = 'accepted') then
    actor_id_val := case when new.proposed_by = new.buyer_id then new.seller_id else new.buyer_id end;
    recipient_id := new.proposed_by;
    select coalesce(username, 'kullanici') into actor_name from public.profiles where id = actor_id_val;

    insert into public.notifications (user_id, actor_id, actor_username, kind, title, conversation_id, listing_id)
    values (
      recipient_id,
      actor_id_val,
      coalesce(actor_name, 'kullanici'),
      'offer_accepted',
      '@' || coalesce(actor_name, 'kullanici') || ' sunduğun fiyat teklifini onayladı.',
      new.conversation_id,
      new.listing_id
    );
    return new;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notify_offer_event on public.offers;
create trigger trg_notify_offer_event
  after insert or update on public.offers
  for each row
  execute function public.notify_on_offer_event();

create or replace function public.notify_on_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  conv record;
  recipient_id uuid;
  actor_name text;
begin
  if (new.message_type <> 'text') then
    return new;
  end if;

  select buyer_id, seller_id, listing_id into conv
    from public.conversations
   where id = new.conversation_id;

  if conv is null then
    return new;
  end if;

  recipient_id := case when new.sender_id = conv.buyer_id then conv.seller_id else conv.buyer_id end;
  select coalesce(username, 'kullanici') into actor_name from public.profiles where id = new.sender_id;

  insert into public.notifications (user_id, actor_id, actor_username, kind, title, conversation_id, listing_id)
  values (
    recipient_id,
    new.sender_id,
    coalesce(actor_name, 'kullanici'),
    'message',
    '@' || coalesce(actor_name, 'kullanici') || ': ' || left(new.body, 70),
    new.conversation_id,
    conv.listing_id
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_message_insert on public.messages;
create trigger trg_notify_message_insert
  after insert on public.messages
  for each row
  execute function public.notify_on_message_insert();
