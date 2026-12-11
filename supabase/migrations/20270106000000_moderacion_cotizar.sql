-- supabase/migrations/20270106000000_moderacion_cotizar.sql
-- Sprint 5B · Moderación y ayuda para cotizar
--
-- Moderación ("se publica y se oculta si falla"):
--   1. Datos de contacto en el chat (reglas, sin IA): antes de que el cliente confirme la cita,
--      los teléfonos, correos y enlaces de WhatsApp/Telegram se tapan al guardar el mensaje.
--   2. Revisión con IA: los mensajes de texto, las fotos del chat, las fotos de la solicitud y las
--      reseñas (comentario y fotos) entran a una cola. La API los revisa con Claude (o en modo demo)
--      y, si algo no está permitido, lo oculta y lo deja en la cola de revisión para el equipo.
--   3. El equipo decide en Supabase Studio: select * from moderacion_revision;
--      select moderacion_resolver(<id>, 'restaurar' | 'eliminar');
--
-- La ayuda para cotizar no necesita tablas nuevas: usa bandeja_prestador() y el límite de ia_uso
-- (el tipo 'cotizar' ya existe desde el Sprint 5A).

------------------------------------------------------------------------------
-- 1. Columnas: qué se tapó y qué está oculto
------------------------------------------------------------------------------
alter table messages
  add column datos_ocultos boolean not null default false,  -- se tapó un teléfono, correo o enlace
  add column oculto_at     timestamptz;                      -- la IA lo ocultó (solo lo ve quien lo mandó)
alter table reviews       add column comentario_oculto_at timestamptz;  -- las estrellas se quedan; el comentario no se ve
alter table review_media  add column oculto_at timestamptz;
alter table request_media add column oculto_at timestamptz;

comment on column messages.datos_ocultos is 'Se taparon teléfonos, correos o enlaces porque la cita aún no estaba confirmada';
comment on column messages.oculto_at is 'La moderación lo ocultó: solo lo ve quien lo mandó, hasta que el equipo decida';
comment on column reviews.comentario_oculto_at is 'La moderación ocultó el comentario; la calificación sigue contando';

------------------------------------------------------------------------------
-- 2. Datos de contacto en el chat (sin IA)
------------------------------------------------------------------------------
-- Regla de privacidad del MVP: el chat se abre con la solicitud, pero teléfono y dirección solo se
-- comparten cuando el cliente confirma. Esto evita que el trato se vaya a WhatsApp antes de tiempo.
-- No guarda el texto original: lo que se tapó ya no existe en la base.
create or replace function public.ocultar_datos_contacto(p_texto text)
returns text language plpgsql immutable as $$
declare
  t text := p_texto;
begin
  if t is null then return null; end if;
  -- Correos, también escritos con palabras: "juan arroba gmail punto com"
  t := regexp_replace(t, '[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}', '••••', 'g');
  t := regexp_replace(t, '[[:alnum:]._-]+[[:space:]]*(arroba|\(at\))[[:space:]]*[[:alnum:]-]+[[:space:]]*(punto|\.)[[:space:]]*(com|mx|net|org)([[:space:]]*(punto|\.)[[:space:]]*mx)?', '••••', 'gi');
  -- Enlaces para seguir la plática fuera de la app
  t := regexp_replace(t, '(https?://)?(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|t\.me)/[^[:space:]]*', '••••', 'gi');
  -- Teléfonos: de 10 a 15 dígitos, con o sin +52, separados por espacios, guiones, puntos o paréntesis
  t := regexp_replace(t, '\+?[0-9]([[:space:].()-]{0,2}[0-9]){9,14}', '••••', 'g');
  return t;
end $$;

create or replace function public.mensajes_datos_contacto()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_status request_status;
  v_texto  text;
begin
  if new.type <> 'text' or new.body is null then return new; end if;
  select status into v_status from service_requests where id = new.request_id;
  -- Con la cita confirmada ya se ven los teléfonos: no se tapa nada
  if v_status in ('scheduled', 'in_progress', 'completed') then return new; end if;
  v_texto := ocultar_datos_contacto(new.body);
  if v_texto is distinct from new.body then
    new.body := v_texto;
    new.datos_ocultos := true;
  end if;
  return new;
end $$;
create trigger messages_datos_contacto before insert on messages
  for each row execute function public.mensajes_datos_contacto();

------------------------------------------------------------------------------
-- 3. Cola de moderación
------------------------------------------------------------------------------
-- Una fila por cosa que revisar. La API la toma con moderacion_pendientes(), le pregunta a la IA y
-- guarda el resultado con moderacion_resultado(). Lo oculto se queda aquí hasta que el equipo decida.
create table public.moderacion (
  id           bigint generated always as identity primary key,
  tipo         text not null check (tipo in ('mensaje', 'foto_mensaje', 'resena', 'foto_resena', 'foto_solicitud')),
  ref          uuid not null,                 -- id en messages · reviews · review_media · request_media
  autor_id     uuid references profiles(id) on delete cascade,
  estado       text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'oculto', 'error')),
  categoria    text,                          -- acoso · odio · sexual · violencia · estafa · spam · otro
  motivo       text,                          -- explicación corta de la IA
  modo         text check (modo in ('real', 'demo')),
  intentos     smallint not null default 0,
  error        text,
  tomado_at    timestamptz,
  creado_at    timestamptz not null default now(),
  revisado_at  timestamptz,
  decision     text check (decision in ('restaurado', 'eliminado')),
  decidido_at  timestamptz,
  decidido_por text,
  unique (tipo, ref)
);
create index moderacion_por_revisar on public.moderacion (id) where estado in ('pendiente', 'error');
create index moderacion_ocultos on public.moderacion (revisado_at) where estado = 'oculto' and decision is null;
alter table public.moderacion enable row level security;  -- sin políticas: solo la API (service role) y Studio
revoke all on public.moderacion from anon, authenticated;

create or replace function public.encolar_moderacion(p_tipo text, p_ref uuid, p_autor uuid)
returns void language sql security definer set search_path = public as $$
  insert into moderacion (tipo, ref, autor_id) values (p_tipo, p_ref, p_autor) on conflict do nothing;
$$;
revoke all on function public.encolar_moderacion(text, uuid, uuid) from public, anon, authenticated;

create or replace function public.moderar_mensaje() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.type = 'text' and coalesce(btrim(new.body), '') <> '' then perform encolar_moderacion('mensaje', new.id, new.sender_id);
  elsif new.type = 'image' then perform encolar_moderacion('foto_mensaje', new.id, new.sender_id);
  end if;
  return new;
end $$;
create trigger messages_moderacion after insert on messages for each row execute function public.moderar_mensaje();

create or replace function public.moderar_resena() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(btrim(new.comment), '') <> '' then perform encolar_moderacion('resena', new.id, new.reviewer_id); end if;
  return new;
end $$;
create trigger reviews_moderacion after insert on reviews for each row execute function public.moderar_resena();

create or replace function public.moderar_foto_resena() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform encolar_moderacion('foto_resena', new.id, (select reviewer_id from reviews where id = new.review_id));
  return new;
end $$;
create trigger review_media_moderacion after insert on review_media for each row execute function public.moderar_foto_resena();

create or replace function public.moderar_foto_solicitud() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'image' then
    perform encolar_moderacion('foto_solicitud', new.id, (select client_id from service_requests where id = new.request_id));
  end if;
  return new;
end $$;
create trigger request_media_moderacion after insert on request_media for each row execute function public.moderar_foto_solicitud();

------------------------------------------------------------------------------
-- 4. Lo oculto solo lo ve su autor
------------------------------------------------------------------------------
drop policy "participantes leen su chat" on messages;
create policy "participantes leen su chat" on messages for select using (
  (oculto_at is null or sender_id = auth.uid())
  and exists (select 1 from service_requests r where r.id = request_id and auth.uid() in (r.client_id, r.provider_id)));

drop policy "fotos de reseñas visibles" on review_media;
create policy "fotos de reseñas visibles" on review_media for select using (
  exists (select 1 from reviews v where v.id = review_id
          and (v.reviewer_id = auth.uid() or (v.is_public and review_media.oculto_at is null))));

drop policy "participantes ven archivos" on request_media;
create policy "participantes ven archivos" on request_media for select using (
  exists (select 1 from service_requests r where r.id = request_id
          and (r.client_id = auth.uid() or (r.provider_id = auth.uid() and request_media.oculto_at is null))));

------------------------------------------------------------------------------
-- 5. Lo oculto no se ve en las listas (mismas funciones de antes, con el filtro)
------------------------------------------------------------------------------
-- A3.2 · B9: el último mensaje y los no leídos no cuentan lo oculto (el autor sí ve el suyo)
create or replace function public.mis_conversaciones()
returns table (
  request_id    uuid,
  rol           text,           -- 'cliente' | 'prestador' (lo que soy yo en esa solicitud)
  status        request_status,
  expires_at    timestamptz,
  otro_id       uuid,
  otro_nombre   text,
  otro_avatar   text,
  servicio      text,
  scheduled_at  timestamptz,
  quoted_price_mxn numeric,
  ultimo_tipo   message_type,
  ultimo_texto  text,
  ultimo_duracion smallint,
  ultimo_at     timestamptz,
  ultimo_mio    boolean,
  no_leidos     int,
  actividad_at  timestamptz
)
language sql stable security definer set search_path = public as $$
  select r.id,
         case when r.client_id = auth.uid() then 'cliente' else 'prestador' end,
         r.status, r.expires_at,
         o.id,
         case when r.client_id = auth.uid() then o.full_name
              else concat_ws(' ', split_part(o.full_name, ' ', 1), nullif(left(split_part(o.full_name, ' ', 2), 1) || '.', '.')) end,
         o.avatar_url,
         coalesce(s.title, c.name), r.scheduled_at, r.quoted_price_mxn,
         u.type, u.body, u.duration_s, u.created_at, u.sender_id = auth.uid(),
         (select count(*)::int from messages m where m.request_id = r.id and m.read_at is null and m.sender_id <> auth.uid() and m.oculto_at is null),
         coalesce(u.created_at, r.updated_at)
  from service_requests r
  join profiles o on o.id = case when r.client_id = auth.uid() then r.provider_id else r.client_id end
  join categories c on c.id = r.category_id
  left join provider_services s on s.id = r.service_id
  left join lateral (select m.* from messages m where m.request_id = r.id
                      and (m.oculto_at is null or m.sender_id = auth.uid())
                    order by m.created_at desc limit 1) u on true
  where auth.uid() in (r.client_id, r.provider_id)
    and (u.id is not null or r.status in ('accepted', 'scheduled', 'in_progress')
         or (r.status = 'pending' and r.expires_at > now()))
  order by coalesce(u.created_at, r.updated_at) desc;
$$;
revoke all on function public.mis_conversaciones() from public, anon;
grant execute on function public.mis_conversaciones() to authenticated;

create or replace function public.mis_no_leidos()
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from messages m join service_requests r on r.id = m.request_id
  where m.read_at is null and m.sender_id <> auth.uid() and m.oculto_at is null and auth.uid() in (r.client_id, r.provider_id);
$$;
revoke all on function public.mis_no_leidos() from public, anon;
grant execute on function public.mis_no_leidos() to authenticated;

-- A5 · la reseña destacada del perfil no puede ser una en revisión
create or replace function public.perfil_prestador(p_provider uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', pp.user_id,
    'full_name', p.full_name,
    'avatar_url', p.avatar_url,
    'headline', pp.headline,
    'years_experience', pp.years_experience,
    'verificado', pp.verification_status = 'verified',
    'rating_avg', pp.rating_avg,
    'rating_count', pp.rating_count,
    'jobs_completed', pp.jobs_completed,
    'avg_response_minutes', pp.avg_response_minutes,
    'service_radius_km', pp.service_radius_km,
    'payment_methods', to_jsonb(pp.payment_methods),
    'es_favorito', exists (select 1 from client_favorites f where f.client_id = auth.uid() and f.provider_id = pp.user_id),
    'oficios', coalesce((
      select jsonb_agg(distinct c.name) from provider_services s join categories c on c.id = s.category_id
      where s.provider_id = pp.user_id and s.is_active), '[]'::jsonb),
    'servicios', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'category_id', s.category_id, 'categoria', c.name, 'title', s.title,
                                          'price_type', s.price_type, 'price_mxn', s.price_mxn)
                       order by c.sort_order, (s.price_type = 'quote'), s.price_mxn nulls last)
      from provider_services s join categories c on c.id = s.category_id
      where s.provider_id = pp.user_id and s.is_active), '[]'::jsonb),
    'certificaciones', coalesce((
      select jsonb_agg(jsonb_build_object('title', cr.title, 'institution', cr.institution, 'year', cr.year) order by cr.year desc nulls last)
      from provider_credentials cr where cr.provider_id = pp.user_id and cr.status = 'verified'), '[]'::jsonb),
    'dias', coalesce((select jsonb_agg(distinct a.weekday) from provider_availability a where a.provider_id = pp.user_id), '[]'::jsonb),
    'resena', (
      select jsonb_build_object('rating', r.rating, 'comment', r.comment, 'created_at', r.created_at,
                                'autor', split_part(coalesce(rp.full_name, ''), ' ', 1))
      from reviews r left join profiles rp on rp.id = r.reviewer_id
      where r.reviewee_id = pp.user_id and r.is_public and coalesce(r.comment, '') <> ''
        and r.comentario_oculto_at is null
      order by r.created_at desc limit 1)
  )
  from provider_profiles pp
  join profiles p on p.id = pp.user_id and p.deleted_at is null
  where pp.user_id = p_provider
    and (pp.verification_status = 'verified' or pp.user_id = auth.uid());
$$;
revoke all on function public.perfil_prestador(uuid) from public, anon;
grant execute on function public.perfil_prestador(uuid) to authenticated;

-- A5.1 · B7 · el comentario y las fotos en revisión no se ven (el autor sí). en_revision avisa en B7.
drop function public.resenas_prestador(uuid, int);
create function public.resenas_prestador(p_provider uuid, p_limit int default 100)
returns table (
  id           uuid,
  rating       smallint,
  tags         text[],
  comment      text,
  created_at   timestamptz,
  autor        text,
  autor_avatar text,
  servicio     text,
  fotos        text[],
  en_revision  boolean
)
language sql stable security definer set search_path = public as $$
  select v.id, v.rating, v.tags,
         case when v.comentario_oculto_at is null or v.reviewer_id = auth.uid() then v.comment end,
         v.created_at,
         concat_ws(' ', split_part(p.full_name, ' ', 1), nullif(left(split_part(p.full_name, ' ', 2), 1) || '.', '.')),
         p.avatar_url,
         coalesce(s.title, c.name),
         coalesce((select array_agg(m.storage_path order by m.sort_order) from review_media m
                   where m.review_id = v.id and (m.oculto_at is null or v.reviewer_id = auth.uid())), '{}'),
         v.comentario_oculto_at is not null
           or exists (select 1 from review_media m where m.review_id = v.id and m.oculto_at is not null)
  from reviews v
  join service_requests r on r.id = v.request_id
  join provider_profiles pp on pp.user_id = v.reviewee_id
  left join profiles p on p.id = v.reviewer_id
  left join provider_services s on s.id = r.service_id
  left join categories c on c.id = r.category_id
  where v.reviewee_id = p_provider and v.is_public
    and (pp.verification_status = 'verified' or pp.user_id = auth.uid())
  order by v.created_at desc
  limit greatest(1, least(p_limit, 200));
$$;
revoke all on function public.resenas_prestador(uuid, int) from public, anon;
grant execute on function public.resenas_prestador(uuid, int) to authenticated;

create or replace function public.resumen_resenas(p_provider uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'rating_avg', pp.rating_avg,
    'rating_count', pp.rating_count,
    'por_estrella', (select jsonb_object_agg(n, (select count(*) from reviews v where v.reviewee_id = pp.user_id and v.is_public and v.rating = n))
                     from generate_series(1, 5) n),
    'etiquetas', coalesce((select jsonb_object_agg(t.tag, t.n) from (
                   select tag, count(*) n from reviews v, unnest(v.tags) tag
                   where v.reviewee_id = pp.user_id and v.is_public group by tag) t), '{}'::jsonb),
    'fotos', (select count(*) from review_media m join reviews v on v.id = m.review_id
              where v.reviewee_id = pp.user_id and v.is_public and m.oculto_at is null)
  )
  from provider_profiles pp
  where pp.user_id = p_provider
    and (pp.verification_status = 'verified' or pp.user_id = auth.uid());
$$;
revoke all on function public.resumen_resenas(uuid) from public, anon;
grant execute on function public.resumen_resenas(uuid) to authenticated;

-- B4 · las fotos de la solicitud que la IA ocultó no le llegan al prestador
create or replace function public.bandeja_prestador()
returns table (
  id                 uuid,
  status             request_status,
  client_id          uuid,
  cliente            text,
  cliente_avatar     text,
  cliente_calificacion numeric,
  categoria          text,
  servicio           text,
  precio_perfil      numeric,
  precio_tipo        price_type,
  description        text,
  urgency            urgency_level,
  preferred_dates    date[],
  time_windows       text[],
  formas_pago        payment_method[],
  colonia            text,
  distancia_km       numeric,
  direccion          text,
  telefono           text,
  quoted_price_mxn   numeric,
  final_price_mxn    numeric,
  scheduled_at       timestamptz,
  viewed_at          timestamptz,
  expires_at         timestamptz,
  created_at         timestamptz,
  updated_at         timestamptz,
  respondida_at      timestamptz,
  decline_reason     text,
  cancelled_by       uuid,
  nota_estado        text,
  calificacion       smallint,
  fotos              text[],
  video              text
)
language sql stable security definer set search_path = public, extensions as $$
  select r.id, r.status, r.client_id,
         -- "Mariana G."
         concat_ws(' ', split_part(p.full_name, ' ', 1),
                   nullif(left(split_part(p.full_name, ' ', 2), 1) || '.', '.')),
         p.avatar_url,
         (select round(avg(v.rating), 1) from reviews v where v.reviewee_id = r.client_id),
         c.name, s.title, s.price_mxn, s.price_type, r.description, r.urgency,
         r.preferred_dates, r.time_windows, r.preferred_payment_methods,
         a.neighborhood,
         case when a.location is not null and pp.base_location is not null
              then round((st_distance(a.location, pp.base_location) / 1000)::numeric, 1) end,
         case when r.status in ('scheduled', 'in_progress', 'completed')
              then concat_ws(', ', concat_ws(' ', a.street, a.ext_number, nullif('int. ' || a.int_number, 'int. ')), a.neighborhood) end,
         case when r.status in ('scheduled', 'in_progress') then p.phone end,
         r.quoted_price_mxn, r.final_price_mxn, r.scheduled_at, r.viewed_at, r.expires_at,
         r.created_at, r.updated_at,
         (select min(e.created_at) from request_events e where e.request_id = r.id and e.from_status = 'pending'),
         r.decline_reason, r.cancelled_by,
         (select e.note from request_events e where e.request_id = r.id and e.to_status = r.status order by e.id desc limit 1),
         (select v.rating from reviews v where v.request_id = r.id and v.reviewee_id = r.provider_id),
         coalesce((select array_agg(m.storage_path order by m.sort_order) from request_media m
                   where m.request_id = r.id and m.kind = 'image' and m.oculto_at is null), '{}'),
         (select m.storage_path from request_media m where m.request_id = r.id and m.kind = 'video' limit 1)
  from service_requests r
  join profiles p on p.id = r.client_id
  join categories c on c.id = r.category_id
  join provider_profiles pp on pp.user_id = r.provider_id
  left join provider_services s on s.id = r.service_id
  left join addresses a on a.id = r.address_id
  where r.provider_id = auth.uid()
  order by r.created_at desc;
$$;
revoke all on function public.bandeja_prestador() from public, anon;
grant execute on function public.bandeja_prestador() to authenticated;

------------------------------------------------------------------------------
-- 6. Lo que usa la API (solo service role)
------------------------------------------------------------------------------
-- Toma hasta p_limite cosas por revisar, con su contenido: el texto o dónde está la foto.
-- Cada vez que se toma una, suma un intento; tras 3 errores se deja publicada (estado 'error').
create or replace function public.moderacion_pendientes(p_limite int default 20)
returns table (id bigint, tipo text, texto text, bucket text, ruta text)
language plpgsql security definer set search_path = public as $$
begin
  return query
  with tomadas as (
    update moderacion q set intentos = q.intentos + 1, tomado_at = now()
    where q.id in (
      select x.id from moderacion x
      where (x.estado = 'pendiente' or (x.estado = 'error' and x.intentos < 3))
        and (x.tomado_at is null or x.tomado_at < now() - interval '2 minutes')
      order by x.id
      limit least(greatest(p_limite, 1), 50)
      for update skip locked)
    returning q.id, q.tipo, q.ref)
  select t.id, t.tipo,
         case t.tipo when 'mensaje' then (select m.body from messages m where m.id = t.ref)
                     when 'resena'  then (select v.comment from reviews v where v.id = t.ref) end,
         case t.tipo when 'foto_mensaje' then 'chat-media' when 'foto_resena' then 'review-media'
                     when 'foto_solicitud' then 'request-media' end,
         case t.tipo when 'foto_mensaje'   then (select m.media_url from messages m where m.id = t.ref)
                     when 'foto_resena'    then (select f.storage_path from review_media f where f.id = t.ref)
                     when 'foto_solicitud' then (select f.storage_path from request_media f where f.id = t.ref) end
  from tomadas t
  order by t.id;
end $$;
revoke all on function public.moderacion_pendientes(int) from public, anon, authenticated;
grant execute on function public.moderacion_pendientes(int) to service_role;

-- Guarda lo que dijo la IA. Si no está permitido: oculta, avisa al autor y queda para revisión.
create or replace function public.moderacion_resultado(
  p_id bigint, p_permitido boolean, p_categoria text default null, p_motivo text default null, p_modo text default 'real')
returns text language plpgsql security definer set search_path = public as $$
declare
  q moderacion;
  v_request uuid;
begin
  select * into q from moderacion where id = p_id for update;
  if not found then raise exception 'No existe en la cola' using errcode = 'P0002'; end if;
  if q.estado in ('aprobado', 'oculto') then return q.estado; end if;  -- ya se había resuelto

  if p_permitido then
    update moderacion set estado = 'aprobado', revisado_at = now(), modo = p_modo, error = null,
                          categoria = null, motivo = null
    where id = p_id;
    return 'aprobado';
  end if;

  case q.tipo
    when 'mensaje', 'foto_mensaje' then
      update messages set oculto_at = now() where id = q.ref returning request_id into v_request;
    when 'resena' then
      update reviews set comentario_oculto_at = now() where id = q.ref returning request_id into v_request;
    when 'foto_resena' then
      update review_media set oculto_at = now() where id = q.ref
      returning (select request_id from reviews v where v.id = review_media.review_id) into v_request;
    when 'foto_solicitud' then
      update request_media set oculto_at = now() where id = q.ref returning request_id into v_request;
  end case;

  update moderacion set estado = 'oculto', revisado_at = now(), modo = p_modo, error = null,
                        categoria = left(coalesce(p_categoria, 'otro'), 40), motivo = left(p_motivo, 300)
  where id = p_id;

  if q.autor_id is not null and v_request is not null then
    perform avisar(q.autor_id,
      case when q.tipo like 'foto%' then 'Ocultamos una de tus fotos' when q.tipo = 'resena' then 'Ocultamos el comentario de tu reseña'
           else 'Ocultamos uno de tus mensajes' end,
      'Parece que no sigue las reglas de Oficio. Lo revisaremos; mientras tanto solo tú lo ves.',
      jsonb_build_object('requestId', v_request, 'ir', case when q.tipo in ('mensaje', 'foto_mensaje') then 'chat' else 'solicitud' end));
  end if;
  return 'oculto';
end $$;
revoke all on function public.moderacion_resultado(bigint, boolean, text, text, text) from public, anon, authenticated;
grant execute on function public.moderacion_resultado(bigint, boolean, text, text, text) to service_role;

create or replace function public.moderacion_error(p_id bigint, p_error text)
returns void language sql security definer set search_path = public as $$
  update moderacion set estado = 'error', error = left(p_error, 300), tomado_at = null
  where id = p_id and estado in ('pendiente', 'error');
$$;
revoke all on function public.moderacion_error(bigint, text) from public, anon, authenticated;
grant execute on function public.moderacion_error(bigint, text) to service_role;

------------------------------------------------------------------------------
-- 7. Revisión del equipo (Supabase Studio → SQL Editor)
------------------------------------------------------------------------------
--   select * from moderacion_revision;                         lo que la IA ocultó y nadie ha revisado
--   select moderacion_resolver(12, 'restaurar');               era un error: vuelve a verse
--   select moderacion_resolver(12, 'eliminar');                se queda fuera para siempre
create or replace view public.moderacion_revision as
  select q.id, q.tipo, q.categoria, q.motivo, q.modo, q.revisado_at as oculto_at,
         p.full_name as autor,
         case q.tipo when 'mensaje' then (select m.body from messages m where m.id = q.ref)
                     when 'resena'  then (select v.comment from reviews v where v.id = q.ref) end as texto,
         case q.tipo when 'foto_mensaje'   then 'chat-media/'    || (select m.media_url from messages m where m.id = q.ref)
                     when 'foto_resena'    then 'review-media/'  || (select f.storage_path from review_media f where f.id = q.ref)
                     when 'foto_solicitud' then 'request-media/' || (select f.storage_path from request_media f where f.id = q.ref) end as archivo
  from moderacion q
  left join profiles p on p.id = q.autor_id
  where q.estado = 'oculto' and q.decision is null
  order by q.revisado_at;
revoke all on public.moderacion_revision from public, anon, authenticated;

create or replace function public.moderacion_resolver(p_id bigint, p_decision text)
returns text language plpgsql security definer set search_path = public as $$
declare
  q moderacion;
  v_quien text;
  v_rol   text;
begin
  -- Quién puede: la API (service role), un perfil con is_admin, o Studio / psql (sin sesión de la app)
  v_rol := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role', '');
  if v_rol = 'service_role' then v_quien := 'service_role';
  elsif v_rol <> '' then
    if not exists (select 1 from profiles where id = auth.uid() and is_admin) then
      raise exception 'Solo el equipo de Oficio puede revisar contenido' using errcode = '42501';
    end if;
    v_quien := auth.uid()::text;
  elsif session_user in ('postgres', 'supabase_admin') then v_quien := session_user;
  else raise exception 'Solo el equipo de Oficio puede revisar contenido' using errcode = '42501';
  end if;
  if p_decision not in ('restaurar', 'eliminar') then
    raise exception 'Usa ''restaurar'' o ''eliminar''' using errcode = '22023';
  end if;
  select * into q from moderacion where id = p_id for update;
  if not found or q.estado <> 'oculto' then raise exception 'No hay nada oculto con ese id' using errcode = 'P0002'; end if;
  if q.decision is not null then raise exception 'Ya se decidió: %', q.decision using errcode = '22023'; end if;

  if p_decision = 'restaurar' then
    case q.tipo
      when 'mensaje', 'foto_mensaje' then update messages set oculto_at = null where id = q.ref;
      when 'resena' then update reviews set comentario_oculto_at = null where id = q.ref;
      when 'foto_resena' then update review_media set oculto_at = null where id = q.ref;
      when 'foto_solicitud' then update request_media set oculto_at = null where id = q.ref;
    end case;
  else
    -- Mensajes: se quedan ocultos (el autor los sigue viendo marcados). Comentario: se borra y las
    -- estrellas se quedan. Fotos de reseña y de solicitud: se quita la fila (el archivo se queda
    -- en Storage; bórralo desde Studio si hace falta).
    case q.tipo
      when 'resena' then update reviews set comment = null, comentario_oculto_at = null where id = q.ref;
      when 'foto_resena' then delete from review_media where id = q.ref;
      when 'foto_solicitud' then delete from request_media where id = q.ref;
      else null;
    end case;
  end if;

  update moderacion set decision = case p_decision when 'restaurar' then 'restaurado' else 'eliminado' end,
                        decidido_at = now(), decidido_por = v_quien
  where id = p_id;
  return case p_decision when 'restaurar' then 'restaurado' else 'eliminado' end;
end $$;
revoke all on function public.moderacion_resolver(bigint, text) from public, anon;
grant execute on function public.moderacion_resolver(bigint, text) to authenticated, service_role;
