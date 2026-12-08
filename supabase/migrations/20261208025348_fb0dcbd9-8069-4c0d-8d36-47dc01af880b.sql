create table public.lumi_manual_requests (
  id uuid primary key default gen_random_uuid(),
  player_id bigint not null references public.lumi_players(id),
  kind text not null check (kind in ('fee','horse','withdrawal')),
  server_id text,
  wallet_address text,
  asset text check (asset is null or asset in ('X','GRAM')),
  amount numeric check (amount is null or amount > 0),
  ton_nano bigint check (ton_nano is null or ton_nano > 0),
  status text not null default 'pending' check (status in ('pending','paid','requested','completed','rejected')),
  charge_id text unique,
  admin_note text,
  fulfilled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant all on public.lumi_manual_requests to service_role;
alter table public.lumi_manual_requests enable row level security;
create policy manual_requests_service_only on public.lumi_manual_requests for all to service_role using (true) with check (true);
create index lumi_manual_requests_player on public.lumi_manual_requests(player_id,created_at desc);
create index lumi_manual_requests_review on public.lumi_manual_requests(status,created_at);
create function public.lumi_manual_requests_touch() returns trigger language plpgsql set search_path=public as $$ begin new.updated_at=now(); return new; end $$;
create trigger lumi_manual_requests_touch before update on public.lumi_manual_requests for each row execute function public.lumi_manual_requests_touch();

create function public.lumi_confirm_manual_payment(p_request uuid,p_player bigint,p_charge text) returns boolean language plpgsql set search_path=public as $$
declare r public.lumi_manual_requests;
begin
  if nullif(trim(p_charge),'') is null then return false; end if;
  select * into r from public.lumi_manual_requests where id=p_request for update;
  if not found or r.player_id<>p_player or r.kind not in ('fee','horse') then return false; end if;
  if r.status in ('paid','completed') then return r.charge_id=p_charge; end if;
  if r.status<>'pending' then return false; end if;
  if exists (select 1 from public.lumi_manual_requests where charge_id=p_charge and id<>p_request) then raise exception 'Payment already used'; end if;
  update public.lumi_manual_requests set status='paid',charge_id=p_charge where id=p_request;
  if r.kind='fee' then
    update public.lumi_players set state=jsonb_set(state,'{feePaid}','true'::jsonb),version=version+1 where id=p_player;
  end if;
  return true;
end $$;
revoke all on function public.lumi_confirm_manual_payment(uuid,bigint,text) from public,anon,authenticated;
grant execute on function public.lumi_confirm_manual_payment(uuid,bigint,text) to service_role;

create function public.lumi_request_withdrawal(p_player bigint,p_asset text,p_wallet text) returns uuid language plpgsql set search_path=public as $$
declare s jsonb; available numeric; request_id uuid;
begin
  if p_asset not in ('X','GRAM') or length(p_wallet)<20 or length(p_wallet)>120 then raise exception 'Invalid withdrawal details'; end if;
  select state into s from public.lumi_players where id=p_player for update;
  if not found then raise exception 'Unknown player'; end if;
  if coalesce((s->>'feePaid')::boolean,false) is not true then raise exception 'Wallet verification required'; end if;
  if coalesce(jsonb_array_length(coalesce(s->'serverPurchases','[]'::jsonb)),0)<1 then raise exception 'Horse ownership required'; end if;
  if coalesce((s->>'adsWatched')::integer,0)<2 then raise exception 'Two confirmed ads required'; end if;
  if exists (select 1 from public.lumi_manual_requests where player_id=p_player and kind='withdrawal' and status='requested') then raise exception 'A withdrawal is already pending'; end if;
  available=coalesce((s->>p_asset)::numeric,0);
  if (p_asset='X' and available<150) or (p_asset='GRAM' and available<=0) then raise exception 'Insufficient withdrawal balance'; end if;
  insert into public.lumi_manual_requests(player_id,kind,status,asset,amount,wallet_address) values(p_player,'withdrawal','requested',p_asset,available,p_wallet) returning id into request_id;
  s=jsonb_set(s,array[p_asset],to_jsonb(0::numeric));
  update public.lumi_players set state=s,version=version+1 where id=p_player;
  return request_id;
end $$;
revoke all on function public.lumi_request_withdrawal(bigint,text,text) from public,anon,authenticated;
grant execute on function public.lumi_request_withdrawal(bigint,text,text) to service_role;

create function public.lumi_finish_manual_request(p_request uuid,p_resolution text) returns boolean language plpgsql set search_path=public as $$
declare r public.lumi_manual_requests; s jsonb; purchases jsonb; purchase jsonb;
begin
  if p_resolution not in ('complete','reject') then return false; end if;
  select * into r from public.lumi_manual_requests where id=p_request for update;
  if not found then return false; end if;
  if p_resolution='complete' then
    if r.kind='horse' and r.status='paid' and r.server_id is not null then
      select state into s from public.lumi_players where id=r.player_id for update;
      purchases=coalesce(s->'serverPurchases','[]'::jsonb);
      if not exists (select 1 from jsonb_array_elements(purchases) item where item->>'serverId'=r.server_id) then
        purchase=jsonb_build_object('serverId',r.server_id,'boc',coalesce(r.charge_id,r.id::text),'submittedAt',(extract(epoch from r.created_at)*1000)::bigint);
        s=jsonb_set(s,'{serverPurchases}',purchases||jsonb_build_array(purchase));
        update public.lumi_players set state=s,version=version+1 where id=r.player_id;
      end if;
    elsif not (r.kind='withdrawal' and r.status='requested') then return false;
    end if;
    update public.lumi_manual_requests set status='completed',fulfilled_at=now() where id=p_request;
    return true;
  end if;
  if r.kind<>'withdrawal' or r.status<>'requested' then return false; end if;
  select state into s from public.lumi_players where id=r.player_id for update;
  s=jsonb_set(s,array[r.asset],to_jsonb(coalesce((s->>r.asset)::numeric,0)+r.amount));
  update public.lumi_players set state=s,version=version+1 where id=r.player_id;
  update public.lumi_manual_requests set status='rejected',fulfilled_at=now() where id=p_request;
  return true;
end $$;
revoke all on function public.lumi_finish_manual_request(uuid,text) from public,anon,authenticated;
grant execute on function public.lumi_finish_manual_request(uuid,text) to service_role;