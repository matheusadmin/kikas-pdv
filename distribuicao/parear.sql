alter table kikas.controle add column convite text;
create function public.kikas_parear(codigo text, dispositivo text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if codigo is null or dispositivo is null or codigo !~ '^[a-f0-9]{64}$' or dispositivo !~ '^[a-f0-9]{64}$' then return false; end if;
 update kikas.controle set leitura=dispositivo, convite=null where id and convite=codigo and leitura is null;
 return found;
end $$;
create function public.kikas_teste(resumo text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if resumo is null or resumo !~ '^[a-f0-9]{64}$' then return false; end if;
 update kikas.controle set teste=resumo,expira=now()+interval '12 minutes' where id;
 return found;
end $$;
revoke execute on function public.kikas_parear(text,text),public.kikas_teste(text) from public,anon,authenticated;
grant execute on function public.kikas_parear(text,text),public.kikas_teste(text) to service_role;
