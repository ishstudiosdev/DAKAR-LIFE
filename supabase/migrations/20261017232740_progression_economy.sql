-- Only trusted server requests may mutate progression or submit verified scores.
alter table public.players add column if not exists luxury_equipped jsonb not null default '{}';

-- Existing client profile grants must not permit forging verified collectible badges.
create function public.protect_luxury_appearance() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if current_user in ('anon','authenticated') then
   if (tg_op='INSERT' and new.luxury_equipped <> '{}'::jsonb)
      or (tg_op='UPDATE' and new.luxury_equipped is distinct from old.luxury_equipped)
   then raise exception 'luxury appearance is server managed'; end if;
 end if;
 return new;
end $$;
revoke all on function public.protect_luxury_appearance() from public,anon,authenticated;
create trigger protect_luxury_appearance before insert or update on public.players
for each row execute function public.protect_luxury_appearance();
grant select(id),update(luxury_equipped) on public.players to service_role;
create table public.progression_accounts (
 player_id uuid primary key references auth.users(id) on delete cascade,
 version bigint not null default 0,
 state jsonb not null check ((state->>'credits')::bigint >= 0 and (state->>'mastery')::bigint >= 0),
 updated_at timestamptz not null default now()
);
create table public.progression_scores (
 run_id uuid primary key,
 player_id uuid not null references auth.users(id) on delete cascade,
 challenge_id text not null,
 difficulty smallint not null check(difficulty between 1 and 3),
 score smallint not null check(score between 0 and 1000),result jsonb not null,
 created_at timestamptz not null default now()
);
create index progression_score_board on public.progression_scores(challenge_id,difficulty,score desc,created_at);
create table public.progression_payments (
 receipt text primary key,player_id uuid not null references auth.users(id) on delete cascade,
 pack_id text not null,credits integer not null check(credits>0),vcfa integer not null check(vcfa>0),
 created_at timestamptz not null default now()
);
create index progression_payments_owner on public.progression_payments(player_id,created_at desc);
alter table public.progression_accounts enable row level security;
alter table public.progression_scores enable row level security;
alter table public.progression_payments enable row level security;
revoke all on public.progression_accounts,public.progression_scores,public.progression_payments from public,anon,authenticated;
grant select,insert,update on public.progression_accounts to service_role;
grant select,insert on public.progression_scores,public.progression_payments to service_role;

create function public.commit_progression(p_owner uuid,p_version bigint,p_state jsonb,p_score jsonb default null)
returns boolean language plpgsql security invoker set search_path='' as $$
declare actual bigint;
begin
 if (p_state->>'version')::bigint <> p_version+1 then raise exception 'invalid state version'; end if;
 if p_version=-1 then
   insert into public.progression_accounts(player_id,version,state) values(p_owner,0,p_state) on conflict do nothing;
   if not found then return false; end if;
 else
   select version into actual from public.progression_accounts where player_id=p_owner for update;
   if actual is distinct from p_version then return false; end if;
   update public.progression_accounts set version=p_version+1,state=p_state,updated_at=now() where player_id=p_owner;
 end if;
 if p_score is not null then
   insert into public.progression_scores(run_id,player_id,challenge_id,difficulty,score,result)
   values((p_score->>'runId')::uuid,p_owner,p_score->>'challengeId',(p_score->>'difficulty')::smallint,(p_score->>'score')::smallint,p_score);
 end if;
 update public.players set luxury_equipped=p_state->'equipped' where id=p_owner;
 return true;
end $$;
revoke all on function public.commit_progression(uuid,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.commit_progression(uuid,bigint,jsonb,jsonb) to service_role;

create function public.credit_progression(p_owner uuid,p_receipt text,p_pack text,p_credits integer,p_vcfa integer,p_initial jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
declare current_state jsonb; prior public.progression_payments%rowtype;
begin
 if not ((p_pack='discover' and p_credits=250 and p_vcfa=100000) or (p_pack='popular' and p_credits=600 and p_vcfa=250000) or (p_pack='royal' and p_credits=1800 and p_vcfa=700000)) then raise exception 'invalid pack'; end if;
 insert into public.progression_accounts(player_id,version,state) values(p_owner,0,p_initial) on conflict do nothing;
 select state into current_state from public.progression_accounts where player_id=p_owner for update;
 insert into public.progression_payments(receipt,player_id,pack_id,credits,vcfa) values(p_receipt,p_owner,p_pack,p_credits,p_vcfa) on conflict do nothing;
 if not found then
   select * into prior from public.progression_payments where receipt=p_receipt;
   if prior.player_id<>p_owner or prior.pack_id<>p_pack then raise exception 'receipt mismatch'; end if;
   return false;
 end if;
 current_state=jsonb_set(current_state,'{credits}',to_jsonb((current_state->>'credits')::bigint+p_credits));
 current_state=jsonb_set(current_state,'{cash}',to_jsonb((current_state->>'cash')::bigint+p_vcfa));
 current_state=jsonb_set(current_state,'{totals,money}',to_jsonb((current_state#>>'{totals,money}')::bigint+p_vcfa));
 update public.progression_accounts set version=version+1,state=jsonb_set(current_state,'{version}',to_jsonb(version+1)),updated_at=now() where player_id=p_owner;
 return true;
end $$;
revoke all on function public.credit_progression(uuid,text,text,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function public.credit_progression(uuid,text,text,integer,integer,jsonb) to service_role;

-- Deduplicate before LIMIT: prolific players cannot crowd others out of the board.
create function public.progression_leaderboard(p_challenge text default null,p_difficulty integer default null)
returns table(player_id uuid,result jsonb) language sql stable security invoker set search_path='' as $$
 select best.player_id,best.result from (
   select distinct on(s.player_id) s.player_id,s.result,s.score,s.created_at
   from public.progression_scores s
   where (p_challenge is null or s.challenge_id=p_challenge)
     and (p_difficulty is null or s.difficulty=p_difficulty)
   order by s.player_id,s.score desc,s.created_at,s.run_id
 ) best order by best.score desc,best.created_at,best.player_id limit 50;
$$;
revoke all on function public.progression_leaderboard(text,integer) from public,anon,authenticated;
grant execute on function public.progression_leaderboard(text,integer) to service_role;
