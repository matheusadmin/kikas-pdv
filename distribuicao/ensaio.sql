alter table kikas.controle add column simulacao text;
create or replace function public.kikas_teste(resumo text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if resumo is null or resumo !~ '^[a-f0-9]{64}$' then return false; end if;
 update kikas.controle set teste=null, simulacao=resumo,expira=now()+interval '12 minutes' where id;
 return found;
end $$;
create or replace function public.kikas_parear(codigo text, dispositivo text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if codigo is null or dispositivo is null or codigo !~ '^[a-f0-9]{64}$' or dispositivo !~ '^[a-f0-9]{64}$' then return false; end if;
 update kikas.controle set teste=dispositivo,simulacao=null where id and simulacao=codigo and expira>now();
 if found then return true; end if;
 update kikas.controle set leitura=dispositivo,convite=null where id and convite=codigo and leitura is null;
 return found;
end $$;
