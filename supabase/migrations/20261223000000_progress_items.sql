-- Kundalik Ingliz — ixtiyoriy bulutli sinxronlash sxemasi
-- Supabase SQL Editor'da bir marta ishga tushiring.

create table if not exists public.progress_items (
  user_id        uuid        not null references auth.users (id) on delete cascade,
  key            text        not null,
  kind           text        not null check (kind in ('card','sentence','day','scene','boss','lesson','flag')),
  data           jsonb       not null default '{}'::jsonb,
  updated_at     bigint      not null,           -- mijoz vaqti (ms), last-write-wins uchun
  deleted        boolean     not null default false,
  server_updated timestamptz not null default now(), -- tortib olish (pull) kursori
  primary key (user_id, key)
);

create index if not exists progress_items_user_server_updated_idx
  on public.progress_items (user_id, server_updated);

-- Ziddiyatdan himoya: eskiroq yozuv yangisini hech qachon bosib ketmaydi.
-- Kunlik faollik (day:*) uchun maydonlar bo'yicha maksimum olinadi.
create or replace function public.progress_items_guard()
returns trigger
language plpgsql
as $$
declare
  k text;
  merged jsonb;
begin
  if tg_op = 'UPDATE' then
    if new.kind = 'day' and not new.deleted and not old.deleted then
      merged := old.data;
      for k in select jsonb_object_keys(new.data) loop
        merged := jsonb_set(
          merged, array[k],
          to_jsonb(greatest(coalesce((old.data ->> k)::numeric, 0), coalesce((new.data ->> k)::numeric, 0)))
        );
      end loop;
      new.data := merged;
      new.updated_at := greatest(old.updated_at, new.updated_at);
    elsif new.updated_at < old.updated_at then
      return old; -- eskiroq yozuvni e'tiborsiz qoldiramiz
    end if;
  end if;
  new.server_updated := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists progress_items_guard on public.progress_items;
create trigger progress_items_guard
  before insert or update on public.progress_items
  for each row execute function public.progress_items_guard();

-- Row Level Security: har kim faqat o'z yozuvlarini ko'radi va o'zgartiradi.
alter table public.progress_items enable row level security;

drop policy if exists "own rows: select" on public.progress_items;
create policy "own rows: select" on public.progress_items
  for select using (auth.uid() = user_id);

drop policy if exists "own rows: insert" on public.progress_items;
create policy "own rows: insert" on public.progress_items
  for insert with check (auth.uid() = user_id);

drop policy if exists "own rows: update" on public.progress_items;
create policy "own rows: update" on public.progress_items
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own rows: delete" on public.progress_items;
create policy "own rows: delete" on public.progress_items
  for delete using (auth.uid() = user_id);
