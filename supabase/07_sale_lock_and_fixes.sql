-- =========================================================================
-- GELENGIDEN KAMPUSTE - SATIS/KIRALAMA KILIDI VE LISTE TEMIZLIGI (07)
-- =========================================================================
-- Supabase Dashboard -> SQL Editor (Primary database secili) icinde calistirin.
-- Mevcut verileri silmez (DROP TABLE icermez).
-- =========================================================================

-- 1) Satilan / kiralanan urunlerin sadece sahibi ve islem yapan alici tarafindan
--    mesajlarda/aldiklarimda gorulebilmesi (ana akis zaten status='active' filtreler)
drop policy if exists "listings_select_authenticated" on public.listings;
create policy "listings_select_authenticated"
  on public.listings
  for select
  to authenticated
  using (
    status = 'active'
    or auth.uid() = owner_id
    or exists (
      select 1 from public.conversations c
       where c.listing_id = id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid())
    )
    or exists (
      select 1 from public.cart_items ci
       where ci.listing_id = id and (ci.user_id = auth.uid() or ci.seller_id = auth.uid())
    )
  );

-- 2) Ayni urunun birden fazla kisiye onaylanmasini ve kapanmis ilana teklif verilmesini engelle
create or replace function public.guard_offer_action()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  lst record;
begin
  if (tg_op = 'INSERT') or (tg_op = 'UPDATE' and old.status <> 'accepted' and new.status = 'accepted') then
    select listing_type, status into lst
      from public.listings
     where id = new.listing_id
     for update;

    if lst is null or lst.status <> 'active' then
      raise exception 'Bu ilan satılmış veya artık aktif değil.';
    end if;

    if exists (
      select 1 from public.offers
       where listing_id = new.listing_id
         and status = 'accepted'
         and id <> new.id
    ) then
      raise exception 'Bu ilan için zaten başka bir kullanıcıya onay verilmiş.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_offer_action on public.offers;
create trigger trg_guard_offer_action
  before insert or update on public.offers
  for each row
  execute function public.guard_offer_action();

-- 3) Teklif onaylandiginda satisi/kiralamayi kilitle, ilani aktif akistan kaldir,
--    diger bekleyen teklifleri reddet ve sayaclari artir
create or replace function public.on_offer_accepted()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  l_type text;
begin
  if (old.status <> 'accepted' and new.status = 'accepted') then
    update public.profiles
       set handshake_count = handshake_count + 1
     where id in (new.buyer_id, new.seller_id);

    select listing_type into l_type
      from public.listings
     where id = new.listing_id;

    if l_type = 'satilik' then
      update public.listings
         set status = 'sold'
       where id = new.listing_id and status = 'active';

      update public.profiles
         set sales_count = sales_count + 1
       where id = new.seller_id;

      update public.offers
         set status = 'rejected'
       where listing_id = new.listing_id
         and id <> new.id
         and status = 'pending';
    elsif l_type = 'kiralik' then
      update public.listings
         set status = 'rented'
       where id = new.listing_id and status = 'active';

      update public.profiles
         set rentals_count = rentals_count + 1
       where id = new.seller_id;

      update public.offers
         set status = 'rejected'
       where listing_id = new.listing_id
         and id <> new.id
         and status = 'pending';
    end if;
  end if;
  return new;
end;
$$;
