-- Minha Saúde: tabelas, regras de acesso e importação.
-- Rode uma vez, inteiro, no SQL Editor do Supabase.

create table public.perfis (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id <> ''),
  -- Guarda a ordem em que os perfis foram criados.
  ordem bigint generated always as identity,
  nome text not null check (btrim(nome) <> ''),
  faixas jsonb,
  metas jsonb,
  primary key (user_id, id)
);

create table public.registros (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id <> ''),
  -- No mesmo dia, o app mostra primeiro o último digitado.
  ordem bigint generated always as identity,
  perfil_id text not null,
  tipo text not null check (tipo in ('glicemia', 'peso', 'relogio')),
  data date not null,
  observacao text not null default '',
  -- Glicemia em mg/dL ou peso em kg.
  valor numeric check (valor >= 0),
  -- Hora local, HH:MM.
  hora text check (hora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  momento text check (momento in ('Jejum', 'Antes da refeição', 'Após a refeição', 'Ao dormir', 'Outro')),
  origem text check (origem in ('Samsung', 'Xiaomi', 'Outro')),
  passos integer check (passos >= 0),
  sono_minutos integer check (sono_minutos >= 0),
  batimentos integer check (batimentos >= 0),
  primary key (user_id, id),
  foreign key (user_id, perfil_id) references public.perfis (user_id, id) on delete cascade,
  constraint campos_do_tipo check (
    case tipo
      when 'glicemia' then valor is not null and hora is not null and momento is not null
      when 'peso' then valor is not null
      else origem is not null
    end
  )
);
create index registros_perfil on public.registros (user_id, perfil_id);

-- Cada conta só lê e altera as próprias linhas.
alter table public.perfis enable row level security;
alter table public.registros enable row level security;

create policy "perfis da própria conta" on public.perfis for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "registros da própria conta" on public.registros for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.perfis, public.registros from anon;
grant select, insert, update, delete on public.perfis, public.registros to authenticated;

-- Importa tudo de uma vez: se algo falhar, nada muda.
-- Com p_substituir, apaga antes o que a conta tinha. Sem ele, só acrescenta o que falta.
create function public.importar_dados(p_perfis jsonb, p_registros jsonb, p_substituir boolean)
returns void
language plpgsql
security invoker -- as regras de acesso acima continuam valendo aqui dentro
set search_path = ''
as $$
begin
  if p_substituir then
    delete from public.perfis where user_id = auth.uid(); -- leva os registros junto
  end if;

  insert into public.perfis (id, nome, faixas, metas)
  select p ->> 'id', p ->> 'nome', nullif(p -> 'faixas', 'null'::jsonb), nullif(p -> 'metas', 'null'::jsonb)
  from jsonb_array_elements(p_perfis) with ordinality as t (p, n)
  order by n
  on conflict do nothing;

  insert into public.registros
    (id, perfil_id, tipo, data, observacao, valor, hora, momento, origem, passos, sono_minutos, batimentos)
  select r ->> 'id', r ->> 'perfil_id', r ->> 'tipo', (r ->> 'data')::date, r ->> 'observacao',
    (r ->> 'valor')::numeric, r ->> 'hora', r ->> 'momento', r ->> 'origem',
    (r ->> 'passos')::integer, (r ->> 'sono_minutos')::integer, (r ->> 'batimentos')::integer
  from jsonb_array_elements(p_registros) with ordinality as t (r, n)
  order by n
  on conflict do nothing;
end;
$$;
revoke execute on function public.importar_dados(jsonb, jsonb, boolean) from public, anon;
grant execute on function public.importar_dados(jsonb, jsonb, boolean) to authenticated;
