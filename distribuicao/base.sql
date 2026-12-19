create schema kikas;
revoke all on schema kikas from public,anon,authenticated;
create table kikas.controle(
 id boolean primary key default true check(id),
 publica text, chave uuid,
 leitura text, teste text, expira timestamptz
);
alter table kikas.controle enable row level security;
revoke all on kikas.controle from public,anon,authenticated;
insert into kikas.controle default values;
create function public.kikas_preparar(pub text, segredo text)
returns text language plpgsql security definer set search_path='' as $$
declare r kikas.controle;
begin
 select * into strict r from kikas.controle where id for update;
 if r.chave is null then
  update kikas.controle set publica=pub, chave=vault.create_secret(segredo,'kikas_assinatura') where id;
  return pub;
 end if;
 return r.publica;
end $$;
create function public.kikas_assinar()
returns text language sql security definer set search_path='' as $$
 select v.decrypted_secret from vault.decrypted_secrets v join kikas.controle c on c.chave=v.id
$$;
create function public.kikas_permitir(resumo text)
returns boolean language sql security definer set search_path='' as $$
 select coalesce(leitura=resumo or (teste=resumo and expira>now()),false) from kikas.controle where id
$$;
revoke execute on function public.kikas_preparar(text,text),public.kikas_assinar(),public.kikas_permitir(text) from public,anon,authenticated;
grant execute on function public.kikas_preparar(text,text),public.kikas_assinar(),public.kikas_permitir(text) to service_role;
