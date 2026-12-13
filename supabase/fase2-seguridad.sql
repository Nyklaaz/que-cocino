-- ¿Qué Cocino? · Fase 2: seguridad (13-12-2026)
-- Pegar completo en Supabase > SQL Editor > New query > Run.
-- No modifica ni borra datos. Se puede ejecutar más de una vez.

-- es_miembro(uuid) solo la necesitan las reglas de acceso de usuarios con sesión.
-- Sin esto, cualquiera sin sesión podía llamarla por la API (devolvía "false", sin filtrar datos).
revoke all on function public.es_miembro(uuid) from public, anon;
grant execute on function public.es_miembro(uuid) to authenticated;

-- Comprobación: en la tabla de resultados NO debe aparecer "anon" ni "PUBLIC".
select grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public' and routine_name = 'es_miembro'
order by grantee;
