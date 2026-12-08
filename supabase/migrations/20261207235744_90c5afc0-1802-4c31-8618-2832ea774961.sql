CREATE OR REPLACE FUNCTION public.lumi_begin_arcade(p_player bigint, p_game text, p_seed bigint)
RETURNS uuid
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
declare s jsonb; d text=to_char(now() at time zone 'UTC','YYYY-MM-DD'); used integer; extras integer; run uuid;
begin
 if p_game not in ('drop','memory','signal','sudoku','runner','flappy','snake','breakout','stack','shooter','rain','catch','whack','tiles','jumper','pong','asteroid','timing','lanes','plane','apple','plinko') then raise exception 'Unknown game'; end if;
 select state into s from public.lumi_players where id=p_player for update;
 if not found then raise exception 'Unknown player'; end if;
 used=case when s->>'attemptsDay'=d then coalesce((s->>'attemptsUsed')::integer,0) else 0 end;
 extras=coalesce((s->>'extraAttempts')::integer,0);
 if used>=3 then if extras<=0 then raise exception 'Daily attempts used'; end if; extras=extras-1; end if;
 s=s || jsonb_build_object('attemptsDay',d,'attemptsUsed',used+1,'extraAttempts',extras);
 update public.lumi_players set state=s,version=version+1 where id=p_player;
 insert into public.lumi_game_runs(player_id,game,seed) values(p_player,p_game,p_seed) returning id into run;
 return run;
end $function$;

CREATE OR REPLACE FUNCTION public.lumi_begin_video(p_player bigint, p_game text, p_seed bigint, p_ad uuid)
RETURNS uuid
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
declare run uuid;
begin
 if p_game not in ('runner','flappy','snake','breakout','stack','shooter','rain','catch','whack','tiles','jumper','pong','asteroid','timing','lanes','plane','apple','plinko') then raise exception 'Unknown game'; end if;
 perform 1 from public.lumi_players where id=p_player for update;
 if not found then raise exception 'Unknown player'; end if;
 perform 1 from public.lumi_ad_views where id=p_ad and player_id=p_player and placement='games' and completed_at is not null and completed_at>now()-interval '15 minutes' and used_game_run is null for update;
 if not found then raise exception 'A fresh confirmed games ad is required'; end if;
 run=public.lumi_begin_arcade(p_player,p_game,p_seed);
 update public.lumi_ad_views set used_game_run=run where id=p_ad;
 return run;
end $function$;

REVOKE ALL ON FUNCTION public.lumi_begin_arcade(bigint,text,bigint) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lumi_begin_arcade(bigint,text,bigint) TO service_role;
REVOKE ALL ON FUNCTION public.lumi_begin_video(bigint,text,bigint,uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lumi_begin_video(bigint,text,bigint,uuid) TO service_role;