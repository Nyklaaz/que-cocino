-- ¿Qué Cocino? · Esquema para sincronizar a la pareja en Supabase.
-- Pegar completo en Supabase > SQL Editor > New query > Run. Se puede ejecutar más de una vez.

-- 1) Hogar compartido (máximo 2 integrantes) -------------------------------
create table if not exists public.hogares (
  id uuid primary key default gen_random_uuid(),
  codigo text unique not null default upper(substr(md5(random()::text), 1, 6)),
  creado timestamptz not null default now()
);

create table if not exists public.miembros (
  hogar_id uuid not null references public.hogares on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  integrante text not null check (integrante in ('a', 'b')),
  primary key (hogar_id, user_id),
  unique (hogar_id, integrante),
  unique (user_id)
);

-- 2) Datos de la app: un documento por registro de cada almacén local -------
create table if not exists public.documentos (
  hogar_id uuid not null references public.hogares on delete cascade,
  almacen text not null,
  id text not null,
  datos jsonb,
  borrado boolean not null default false,
  actualizado timestamptz not null default now(),
  autor uuid default auth.uid(),
  primary key (hogar_id, almacen, id)
);
create index if not exists documentos_cambios on public.documentos (hogar_id, actualizado);

-- La hora la pone el servidor, para que el reloj de un teléfono no gane por error.
create or replace function public.marcar_actualizado() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.actualizado := now();
  new.autor := auth.uid();
  return new;
end $$;
drop trigger if exists documentos_actualizado on public.documentos;
create trigger documentos_actualizado before insert or update on public.documentos
  for each row execute function public.marcar_actualizado();

-- 3) Seguridad: cada persona solo ve los datos de su hogar -----------------
create or replace function public.es_miembro(h uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.miembros where hogar_id = h and user_id = auth.uid())
$$;

alter table public.hogares enable row level security;
alter table public.miembros enable row level security;
alter table public.documentos enable row level security;

drop policy if exists "ver mi hogar" on public.hogares;
create policy "ver mi hogar" on public.hogares for select to authenticated using (public.es_miembro(id));

drop policy if exists "ver miembros de mi hogar" on public.miembros;
create policy "ver miembros de mi hogar" on public.miembros for select to authenticated using (public.es_miembro(hogar_id));

drop policy if exists "datos de mi hogar" on public.documentos;
create policy "datos de mi hogar" on public.documentos for all to authenticated
  using (public.es_miembro(hogar_id)) with check (public.es_miembro(hogar_id));

-- Acceso por la API solo para usuarios con sesión (el proyecto no expone tablas nuevas automáticamente).
grant usage on schema public to authenticated;
grant select on public.hogares, public.miembros to authenticated;
grant select, insert, update, delete on public.documentos to authenticated;
revoke all on public.hogares, public.miembros, public.documentos from anon;

-- 4) Crear el hogar o unirse con el código ---------------------------------
create or replace function public.crear_hogar() returns public.hogares
language plpgsql security definer set search_path = '' as $$
declare h public.hogares;
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  if exists (select 1 from public.miembros where user_id = auth.uid()) then raise exception 'Ya pertenece a un hogar'; end if;
  insert into public.hogares default values returning * into h;
  insert into public.miembros (hogar_id, user_id, integrante) values (h.id, auth.uid(), 'a');
  return h;
end $$;

create or replace function public.unirse_hogar(p_codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  if exists (select 1 from public.miembros where user_id = auth.uid()) then raise exception 'Ya pertenece a un hogar'; end if;
  select id into h from public.hogares where codigo = upper(trim(p_codigo));
  if h is null then raise exception 'Código no válido'; end if;
  if (select count(*) from public.miembros where hogar_id = h) >= 2 then raise exception 'El hogar ya tiene dos integrantes'; end if;
  insert into public.miembros (hogar_id, user_id, integrante) values (h, auth.uid(), 'b');
  return h;
end $$;

revoke all on function public.crear_hogar() from public, anon;
revoke all on function public.unirse_hogar(text) from public, anon;
grant execute on function public.crear_hogar() to authenticated;
grant execute on function public.unirse_hogar(text) to authenticated;

-- 5) Fotos: bucket privado, carpeta = id del hogar --------------------------
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', false) on conflict (id) do nothing;

drop policy if exists "fotos de mi hogar: ver" on storage.objects;
create policy "fotos de mi hogar: ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and public.es_miembro(((storage.foldername(name))[1])::uuid));
drop policy if exists "fotos de mi hogar: subir" on storage.objects;
create policy "fotos de mi hogar: subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.es_miembro(((storage.foldername(name))[1])::uuid));
drop policy if exists "fotos de mi hogar: cambiar" on storage.objects;
create policy "fotos de mi hogar: cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and public.es_miembro(((storage.foldername(name))[1])::uuid));
drop policy if exists "fotos de mi hogar: borrar" on storage.objects;
create policy "fotos de mi hogar: borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and public.es_miembro(((storage.foldername(name))[1])::uuid));
