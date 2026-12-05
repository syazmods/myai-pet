-- MyAI Pet schema. Clients can only READ their own rows; writes go through validated functions.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  created_at timestamptz not null default now()
);
create table public.pets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  species text not null check (species in ('bunny','cat','bear','dragon')),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  personality text not null check (personality in ('cheerful','shy','curious','sleepy')),
  favorite_food text not null check (char_length(favorite_food) <= 40),
  favorite_activity text not null check (char_length(favorite_activity) <= 40),
  memory_summary jsonb not null default '[]',
  adopted_at timestamptz not null default now()
);
create table public.pet_stats (
  pet_id uuid primary key references public.pets on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  hunger numeric not null check (hunger between 0 and 100),
  energy numeric not null check (energy between 0 and 100),
  happiness numeric not null check (happiness between 0 and 100),
  cleanliness numeric not null check (cleanliness between 0 and 100),
  xp int not null check (xp >= 0),
  level int not null check (level >= 1),
  coins int not null check (coins >= 0),
  bond int not null check (bond >= 0),
  progress jsonb not null,           -- traits, equipped, cooldowns, lifetime counters, timestamps
  revision int not null default 1,
  synced_at timestamptz not null default now()
);
create table public.shop_items (
  id text primary key, name text not null, kind text not null check (kind in ('food','accessory','toy','decor')),
  price int not null check (price >= 0), min_level int not null default 1
);
create table public.inventory (
  user_id uuid not null references auth.users on delete cascade,
  item_id text not null references public.shop_items,
  quantity int not null check (quantity between 0 and 999),
  primary key (user_id, item_id)
);
create table public.achievements (id text primary key, name text not null, reward int not null);
create table public.user_achievements (
  user_id uuid not null references auth.users on delete cascade,
  achievement_id text not null references public.achievements,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);
create table public.daily_missions (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  progress jsonb not null default '{}',
  claimed text[] not null default '{}',
  game_coins int not null default 0 check (game_coins between 0 and 150),
  primary key (user_id, day)
);
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  pet_id uuid not null references public.pets on delete cascade,
  created_at timestamptz not null default now()
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('user','pet')),
  content text not null check (char_length(content) between 1 and 2000),
  source text check (source in ('ai')),
  created_at timestamptz not null default clock_timestamp()
);
create index messages_user_time on public.messages (user_id, created_at desc);
-- Rate-limit log is separate so deleting chat history does not reset limits.
create table public.chat_usage (user_id uuid not null references auth.users on delete cascade, at timestamptz not null default now());
create index chat_usage_user_time on public.chat_usage (user_id, at);

do $$ declare t text; begin
  foreach t in array array['profiles','pets','pet_stats','shop_items','inventory','achievements','user_achievements','daily_missions','conversations','messages','chat_usage'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['pets','pet_stats','inventory','user_achievements','daily_missions','conversations','messages'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy own_read on public.%I for select to authenticated using (user_id = auth.uid())', t);
  end loop;
end $$;
grant select, update (display_name) on public.profiles to authenticated;
create policy own_profile_read on public.profiles for select to authenticated using (id = auth.uid());
create policy own_profile_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
grant select on public.shop_items, public.achievements to anon, authenticated;
create policy catalog_read on public.shop_items for select using (true);
create policy catalog_read on public.achievements for select using (true);
grant delete on public.conversations to authenticated;
create policy own_delete on public.conversations for delete to authenticated using (user_id = auth.uid());

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into profiles (id) values (new.id); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.level_for_xp(p_xp int) returns int language sql immutable as
$$ select floor((1 + sqrt(1 + 4 * greatest(p_xp, 0)::numeric / 25)) / 2)::int $$;

create function public.sync_game_state(p_state jsonb, p_base_revision int) returns int
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  old pet_stats%rowtype;
  v_pet uuid; v_xp int; v_coins int; v_level int; v_days numeric; v_cost int := 0; v_rev int;
  it record; shop shop_items%rowtype; have int;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if pg_column_size(p_state) > 60000 then raise exception 'payload_too_large'; end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  select * into old from pet_stats where user_id = uid;
  if coalesce(old.revision, 0) <> p_base_revision then raise exception 'revision_conflict'; end if;

  v_xp := (p_state->>'xp')::int; v_coins := (p_state->>'coins')::int;
  if v_xp is null or v_coins is null or jsonb_typeof(p_state->'pet') is distinct from 'object' then raise exception 'invalid_state'; end if;
  v_level := level_for_xp(v_xp);
  v_days := case when old.pet_id is null then 0 else extract(epoch from now() - old.synced_at) / 86400 end;
  if old.pet_id is null then
    if v_xp > 15000 or v_coins > 3000 then raise exception 'progress_out_of_range'; end if;
  elsif v_xp < old.xp or v_xp - old.xp > 600 + 5000 * v_days then raise exception 'xp_out_of_range';
  end if;

  for it in select key, value::int as qty from jsonb_each_text(coalesce(p_state->'inventory', '{}')) loop
    select * into shop from shop_items where id = it.key;
    if not found then raise exception 'unknown_item'; end if;
    select quantity into have from inventory where user_id = uid and item_id = it.key;
    have := coalesce(have, case when old.pet_id is null and it.key = 'apple' then 3 else 0 end);
    if it.qty > have then
      if v_level < shop.min_level then raise exception 'item_locked'; end if;
      if shop.kind <> 'food' and it.qty > 1 then raise exception 'duplicate_item'; end if;
      v_cost := v_cost + (it.qty - have) * shop.price;
    end if;
  end loop;
  if old.pet_id is not null and v_coins > old.coins - v_cost + 600 + 1000 * v_days then raise exception 'coins_out_of_range'; end if;

  insert into pets (user_id, name, species, color, personality, favorite_food, favorite_activity, memory_summary, adopted_at)
  values (uid, p_state#>>'{pet,name}', p_state#>>'{pet,species}', p_state#>>'{pet,color}', p_state#>>'{pet,personality}',
    p_state#>>'{pet,favoriteFood}', p_state#>>'{pet,favoriteActivity}',
    (select coalesce(jsonb_agg(left(m, 60)), '[]') from (select m from jsonb_array_elements_text(coalesce(p_state->'memory', '[]')) m limit 12) q),
    least(now(), to_timestamp((p_state#>>'{pet,adoptedAt}')::numeric / 1000)))
  on conflict (user_id) do update set name = excluded.name, color = excluded.color, personality = excluded.personality, memory_summary = excluded.memory_summary
  returning id into v_pet;

  v_rev := coalesce(old.revision, 0) + 1;
  insert into pet_stats (pet_id, user_id, hunger, energy, happiness, cleanliness, xp, level, coins, bond, progress, revision, synced_at)
  values (v_pet, uid, (p_state#>>'{stats,hunger}')::numeric, (p_state#>>'{stats,energy}')::numeric, (p_state#>>'{stats,happiness}')::numeric,
    (p_state#>>'{stats,cleanliness}')::numeric, v_xp, v_level, v_coins, (p_state->>'bond')::int,
    jsonb_build_object('traits', p_state->'traits', 'equipped', p_state->'equipped', 'cooldowns', p_state->'cooldowns', 'lifetime', p_state->'lifetime', 'lastTick', p_state->'lastTick', 'updatedAt', p_state->'updatedAt'),
    v_rev, now())
  on conflict (pet_id) do update set hunger = excluded.hunger, energy = excluded.energy, happiness = excluded.happiness, cleanliness = excluded.cleanliness,
    xp = excluded.xp, level = excluded.level, coins = excluded.coins, bond = excluded.bond, progress = excluded.progress, revision = excluded.revision, synced_at = now();

  insert into inventory (user_id, item_id, quantity)
  select uid, key, value::int from jsonb_each_text(coalesce(p_state->'inventory', '{}'))
  on conflict (user_id, item_id) do update set quantity = excluded.quantity;

  insert into user_achievements (user_id, achievement_id)
  select uid, a.id from achievements a where coalesce(p_state->'achievements', '[]') ? a.id
  on conflict do nothing;

  insert into daily_missions (user_id, day, progress, claimed, game_coins)
  values (uid, (p_state#>>'{daily,date}')::date, coalesce(p_state#>'{daily,progress}', '{}'),
    array(select jsonb_array_elements_text(coalesce(p_state#>'{daily,claimed}', '[]'))), (p_state#>>'{daily,gameCoins}')::int)
  on conflict (user_id, day) do update set progress = excluded.progress, game_coins = greatest(daily_missions.game_coins, excluded.game_coins),
    claimed = array(select distinct unnest(daily_missions.claimed || excluded.claimed));
  return v_rev;
end $$;

create function public.load_game_state() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('revision', s.revision, 'state', jsonb_build_object(
    'version', 1,
    'pet', jsonb_build_object('name', p.name, 'species', p.species, 'color', p.color, 'personality', p.personality,
      'favoriteFood', p.favorite_food, 'favoriteActivity', p.favorite_activity, 'adoptedAt', (extract(epoch from p.adopted_at) * 1000)::bigint),
    'stats', jsonb_build_object('hunger', s.hunger, 'energy', s.energy, 'happiness', s.happiness, 'cleanliness', s.cleanliness),
    'xp', s.xp, 'coins', s.coins, 'bond', s.bond, 'memory', p.memory_summary,
    'inventory', (select coalesce(jsonb_object_agg(item_id, quantity), '{}') from inventory where user_id = p.user_id),
    'achievements', (select coalesce(jsonb_agg(achievement_id), '[]') from user_achievements where user_id = p.user_id),
    'daily', coalesce((select jsonb_build_object('date', day, 'progress', progress, 'claimed', claimed, 'gameCoins', game_coins) from daily_missions where user_id = p.user_id order by day desc limit 1),
      jsonb_build_object('date', current_date, 'progress', '{}'::jsonb, 'claimed', '[]'::jsonb, 'gameCoins', 0))
  ) || s.progress)
  from pets p join pet_stats s on s.pet_id = p.id where p.user_id = auth.uid()
$$;

-- Atomically rate-limits and stores a user message. Called only by the chat Edge Function.
create function public.begin_chat_turn(p_user uuid, p_text text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_pet uuid; v_conv uuid;
begin
  perform pg_advisory_xact_lock(hashtext('chat' || p_user::text));
  select id into v_pet from pets where user_id = p_user;
  if v_pet is null then raise exception 'no_pet'; end if;
  if (select count(*) from chat_usage where user_id = p_user and at > now() - interval '1 minute') >= 8
     or (select count(*) from chat_usage where user_id = p_user and at > now() - interval '1 day') >= 150 then raise exception 'rate_limited'; end if;
  select id into v_conv from conversations where user_id = p_user and pet_id = v_pet order by created_at desc limit 1;
  if v_conv is null then insert into conversations (user_id, pet_id) values (p_user, v_pet) returning id into v_conv; end if;
  insert into chat_usage (user_id) values (p_user);
  insert into messages (conversation_id, user_id, role, content) values (v_conv, p_user, 'user', p_text);
  return v_conv;
end $$;

revoke execute on function public.sync_game_state(jsonb, int), public.load_game_state(), public.begin_chat_turn(uuid, text), public.handle_new_user() from public, anon, authenticated;
grant execute on function public.sync_game_state(jsonb, int), public.load_game_state() to authenticated;
grant execute on function public.begin_chat_turn(uuid, text) to service_role;
