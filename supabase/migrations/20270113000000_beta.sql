-- supabase/migrations/20270113000000_beta.sql
-- Sprint 6 · Beta 1 (v1.0.0-beta.1). Todo corre dentro de Supabase (plan gratis), sin servidor propio:
--
--   1. app_config            interruptores de la beta (apagados en local, se prenden en la nube con la guía 15)
--   2. Equipo                quién es del equipo (is_admin) y avisos al equipo
--   3. Invitaciones          un código por persona, de un solo tipo (cliente o prestador), un solo uso, 30 días
--   4. Registro de la beta   correo + contraseña sin verificar; el teléfono se guarda como dato
--   5. Alta de prestador     sin selfie; documentos opcionales (la validación es por videollamada)
--   6. PIN de inicio/cierre  el cliente da un PIN de 4 dígitos al llegar y otro al terminar
--   7. Pago registrado       "Págale a X $monto": el cliente registra lo que pagó (el pago sigue fuera de la app)
--   8. Cierre por el equipo  respaldo cuando nadie cerró el trabajo
--   9. Reportar              perfil y chat → avisa al equipo
--  10. Recordatorios         ~2 h antes de la cita; a las 24 h de un trabajo sin cerrar
--  11. Push desde la base    pg_net manda los avisos a Expo Push (sin la API)
--  12. Tareas programadas    pg_cron: expirar solicitudes, recordatorios, push

------------------------------------------------------------------------------
-- 1. app_config: una sola fila con los interruptores
------------------------------------------------------------------------------
create table app_config (
  id                         boolean primary key default true check (id),   -- solo puede haber una fila
  requiere_invitacion        boolean not null default false,
  registro_sin_verificacion  boolean not null default false,
  documentos_opcionales      boolean not null default false,
  push_desde_base            boolean not null default false,
  expo_push_url              text    not null default 'https://exp.host/--/api/v2/push/send',
  updated_at                 timestamptz not null default now()
);
insert into app_config default values;
alter table app_config enable row level security;   -- sin políticas: solo Studio y funciones del servidor
comment on table app_config is 'Interruptores de la beta. En la nube: update app_config set requiere_invitacion = true, … (guía 15)';

create or replace function public.config_beta()
returns app_config language sql stable security definer set search_path = public as $$
  select * from app_config where id;
$$;
revoke all on function public.config_beta() from public, anon, authenticated;

------------------------------------------------------------------------------
-- 2. Equipo
------------------------------------------------------------------------------
-- Quién puede hacer tareas del equipo: la API (service role), un perfil con is_admin, o Studio / psql
-- (sin sesión de la app). Devuelve quién fue, para dejarlo anotado.
create or replace function public.quien_del_equipo()
returns text language plpgsql stable security definer set search_path = public as $$
declare
  v_rol text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role', '');
begin
  if v_rol = 'service_role' then return 'service_role'; end if;
  if v_rol <> '' then
    if exists (select 1 from profiles where id = auth.uid() and is_admin) then return auth.uid()::text; end if;
    raise exception 'Solo el equipo de Oficio puede hacer esto' using errcode = '42501';
  end if;
  if session_user in ('postgres', 'supabase_admin') then return session_user; end if;
  raise exception 'Solo el equipo de Oficio puede hacer esto' using errcode = '42501';
end $$;
revoke all on function public.quien_del_equipo() from public, anon, authenticated;

-- Un aviso para cada persona del equipo (llega como notificación a sus teléfonos)
create or replace function public.avisar_equipo(p_titulo text, p_cuerpo text, p_datos jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public as $$
  insert into avisos (user_id, titulo, cuerpo, datos)
  select id, left('Equipo · ' || p_titulo, 120), left(p_cuerpo, 240), p_datos || '{"equipo": true}'::jsonb
  from profiles where is_admin and deleted_at is null;
$$;
revoke all on function public.avisar_equipo(text, text, jsonb) from public, anon, authenticated;

------------------------------------------------------------------------------
-- 3. Invitaciones
------------------------------------------------------------------------------
create table codigos_invitacion (
  codigo      text primary key,                         -- OFI-7KQ2MX
  tipo        text not null check (tipo in ('cliente', 'prestador')),
  nota        text,                                     -- para quién es: "Rogelio, plomero, Amalucan"
  creado_por  text,
  creado_at   timestamptz not null default now(),
  vence_at    timestamptz not null default now() + interval '30 days',
  usado_por   uuid references profiles(id) on delete set null,
  usado_at    timestamptz
);
alter table codigos_invitacion enable row level security;  -- sin políticas: solo Studio y funciones

-- Letras y números que no se confunden al dictarlos (sin 0/O, 1/I/L)
create or replace function public.nuevo_codigo_invitacion()
returns text language plpgsql volatile set search_path = public as $$
declare
  abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  b bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  c text := 'OFI-';
begin
  for i in 0..5 loop
    c := c || substr(abc, (get_byte(b, i) % length(abc)) + 1, 1);
  end loop;
  return c;
end $$;
revoke all on function public.nuevo_codigo_invitacion() from public, anon, authenticated;

-- En Studio:  select * from crear_invitaciones(5, 'prestador', 'Plomeros de Amalucan');
create or replace function public.crear_invitaciones(p_cantidad int, p_tipo text, p_nota text default null, p_dias int default 30)
returns table (codigo text, tipo text, nota text, vence_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_quien text := quien_del_equipo();
  v_codigo text;
begin
  if p_tipo not in ('cliente', 'prestador') then
    raise exception 'El tipo es ''cliente'' o ''prestador''' using errcode = '22023';
  end if;
  if p_cantidad not between 1 and 200 then
    raise exception 'Crea de 1 a 200 códigos a la vez' using errcode = '22023';
  end if;
  if p_dias not between 1 and 90 then
    raise exception 'La vigencia es de 1 a 90 días' using errcode = '22023';
  end if;
  for i in 1..p_cantidad loop
    loop
      v_codigo := nuevo_codigo_invitacion();
      exit when not exists (select 1 from codigos_invitacion c where c.codigo = v_codigo);
    end loop;
    insert into codigos_invitacion (codigo, tipo, nota, creado_por, vence_at)
    values (v_codigo, p_tipo, p_nota, v_quien, now() + make_interval(days => p_dias));
    codigo := v_codigo; tipo := p_tipo; nota := p_nota; vence_at := now() + make_interval(days => p_dias);
    return next;
  end loop;
end $$;
revoke all on function public.crear_invitaciones(int, text, text, int) from public, anon;
grant execute on function public.crear_invitaciones(int, text, text, int) to authenticated, service_role;

-- Para Studio: estado de cada código y quién lo usó
create or replace view public.invitaciones as
  select c.codigo, c.tipo, c.nota,
         case when c.usado_at is not null then 'usado'
              when c.vence_at < now() then 'vencido'
              else 'disponible' end as estado,
         c.vence_at, c.usado_at, p.full_name as usado_por, p.email as correo, p.phone as telefono, c.creado_at
  from codigos_invitacion c
  left join profiles p on p.id = c.usado_por
  order by c.creado_at desc;
revoke all on public.invitaciones from public, anon, authenticated;

-- Teléfono como lo guarda Supabase Auth: 52 + 10 dígitos, sin "+"
create or replace function public.normalizar_telefono(p text)
returns text language sql immutable as $$
  select case
    when p is null then null
    when length(regexp_replace(p, '\D', '', 'g')) = 10 then '52' || regexp_replace(p, '\D', '', 'g')
    when regexp_replace(p, '\D', '', 'g') ~ '^52\d{10}$' then regexp_replace(p, '\D', '', 'g')
  end;
$$;

-- La app pregunta antes de crear la cuenta, para dar un mensaje claro (el disparador vuelve a revisar).
-- Responde { ok, requiere_invitacion, motivo } con motivo: codigo_invalido | codigo_usado |
-- codigo_vencido | codigo_otro_tipo | telefono_invalido | telefono_registrado
create or replace function public.revisar_registro_beta(p_codigo text, p_tipo text, p_telefono text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  cfg app_config := config_beta();
  c codigos_invitacion;
  v_tel text := normalizar_telefono(p_telefono);
begin
  if p_telefono is not null and p_telefono <> '' then
    if v_tel is null then return jsonb_build_object('ok', false, 'requiere_invitacion', cfg.requiere_invitacion, 'motivo', 'telefono_invalido'); end if;
    if exists (select 1 from profiles where phone = v_tel) then
      return jsonb_build_object('ok', false, 'requiere_invitacion', cfg.requiere_invitacion, 'motivo', 'telefono_registrado');
    end if;
  end if;
  if not cfg.requiere_invitacion then return jsonb_build_object('ok', true, 'requiere_invitacion', false); end if;

  select * into c from codigos_invitacion where codigo = upper(trim(coalesce(p_codigo, '')));
  return jsonb_build_object('ok', found and c.usado_at is null and c.vence_at > now() and c.tipo = p_tipo,
    'requiere_invitacion', true,
    'motivo', case when not found then 'codigo_invalido'
                   when c.usado_at is not null then 'codigo_usado'
                   when c.vence_at <= now() then 'codigo_vencido'
                   when c.tipo <> p_tipo then 'codigo_otro_tipo' end);
end $$;
revoke all on function public.revisar_registro_beta(text, text, text) from public;
grant execute on function public.revisar_registro_beta(text, text, text) to anon, authenticated;

------------------------------------------------------------------------------
-- 4. Registro de la beta (handle_new_user)
------------------------------------------------------------------------------
-- Con requiere_invitacion, nadie entra sin un código válido del tipo correcto: el registro falla
-- aquí mismo (aunque alguien llame a Auth directo). El código queda usado por esa persona.
-- Con registro_sin_verificacion, el teléfono que escribió se guarda tal cual (no hay SMS).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta   jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  acepto boolean := coalesce((meta->>'accepted_terms')::boolean, false);
  cfg    app_config := config_beta();
  v_tipo text := case meta->>'intended_role' when 'provider' then 'prestador' else 'cliente' end;
  v_cod  codigos_invitacion;
  v_tel  text;
begin
  if cfg.requiere_invitacion then
    select * into v_cod from codigos_invitacion
    where codigo = upper(trim(coalesce(meta->>'codigo_invitacion', ''))) for update;
    if not found or v_cod.usado_at is not null or v_cod.vence_at <= now() or v_cod.tipo <> v_tipo then
      raise exception 'Código de invitación no válido' using errcode = '22023';
    end if;
  end if;

  v_tel := case when new.phone_confirmed_at is not null then nullif(new.phone, '')
                when cfg.registro_sin_verificacion then normalizar_telefono(meta->>'telefono') end;
  if v_tel is not null and exists (select 1 from profiles where phone = v_tel) then
    v_tel := null;  -- la app ya avisó antes; aquí no se bloquea la cuenta por eso
  end if;

  insert into public.profiles (id, full_name, phone, email, terms_accepted_at, terms_version)
  values (
    new.id,
    coalesce(meta->>'full_name', ''),
    v_tel,
    case when new.email_confirmed_at is not null then new.email end,
    case when acepto then now() end,
    case when acepto then meta->>'terms_version' end
  );

  if cfg.requiere_invitacion then
    update codigos_invitacion set usado_por = new.id, usado_at = now() where codigo = v_cod.codigo;
  end if;
  return new;
end $$;

-- En la beta el teléfono se puede corregir desde Editar perfil (sin SMS, igual que al registrarse)
create or replace function public.cambiar_telefono_beta(p_telefono text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_tel text := normalizar_telefono(p_telefono);
begin
  if auth.uid() is null then raise exception 'Sin sesión' using errcode = '42501'; end if;
  if not (config_beta()).registro_sin_verificacion then
    raise exception 'Cambia tu teléfono con verificación por SMS' using errcode = '42501';
  end if;
  if v_tel is null then raise exception 'Escribe 10 dígitos' using errcode = '22023'; end if;
  if exists (select 1 from profiles where phone = v_tel and id <> auth.uid()) then
    raise exception 'Ese teléfono ya está en otra cuenta' using errcode = '23505';
  end if;
  update profiles set phone = v_tel, updated_at = now() where id = auth.uid();
end $$;
revoke all on function public.cambiar_telefono_beta(text) from public, anon;
grant execute on function public.cambiar_telefono_beta(text) to authenticated;

-- Recuperar la contraseña en la beta (sin SMS ni correo): la persona escribe al WhatsApp del
-- equipo, el equipo confirma que es ella y corre en Studio:
--   select restablecer_contrasena_equipo('correo@ejemplo.com');
-- Devuelve una contraseña temporal para mandársela. Al entrar con ella, la app le pide crear una nueva.
create or replace function public.restablecer_contrasena_equipo(p_correo text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  v_quien text := quien_del_equipo();
  v_temp  text := 'Oficio-' || substr(nuevo_codigo_invitacion(), 5) || '-' || (10 + floor(random() * 89))::int;
  v_id    uuid;
begin
  update auth.users set encrypted_password = crypt(v_temp, gen_salt('bf')),
                        raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"cambiar_contrasena": true}'::jsonb,
                        updated_at = now()
  where lower(email) = lower(trim(p_correo))
  returning id into v_id;
  if v_id is null then raise exception 'No hay una cuenta con ese correo' using errcode = 'P0002'; end if;
  return v_temp;
end $$;
revoke all on function public.restablecer_contrasena_equipo(text) from public, anon;
grant execute on function public.restablecer_contrasena_equipo(text) to authenticated, service_role;

-- La app lo llama al guardar la contraseña nueva
create or replace function public.ya_cambie_contrasena()
returns void language sql security definer set search_path = public as $$
  update auth.users set raw_app_meta_data = raw_app_meta_data - 'cambiar_contrasena'
  where id = auth.uid() and raw_app_meta_data ? 'cambiar_contrasena';
$$;
revoke all on function public.ya_cambie_contrasena() from public, anon;
grant execute on function public.ya_cambie_contrasena() to authenticated;

-- Con registro_sin_verificacion, el correo queda confirmado al crear la cuenta: así se puede entrar
-- enseguida aunque Auth tenga "Confirm email" prendido (en la nube se apaga igual; ver guía 15).
create or replace function public.confirmar_correo_beta()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is not null and new.email_confirmed_at is null
     and coalesce((select registro_sin_verificacion from app_config where id), false) then
    new.email_confirmed_at := now();
  end if;
  return new;
end $$;
create trigger antes_de_crear_usuario_beta before insert on auth.users
  for each row execute function public.confirmar_correo_beta();

------------------------------------------------------------------------------
-- 5. Alta de prestador en la beta: sin selfie, documentos opcionales
------------------------------------------------------------------------------
create or replace function public.faltantes_alta_prestador(p_provider uuid default auth.uid())
returns text[] language sql stable security definer set search_path = public as $$
  with pp as (select * from provider_profiles where user_id = p_provider),
  cfg as (select documentos_opcionales as opc from app_config where id),
  docs as (select distinct doc_type from verification_documents where provider_id = p_provider),
  ninera as (
    select exists (
      select 1 from provider_services s join categories c on c.id = s.category_id
      where s.provider_id = p_provider and s.is_active and c.requires_background_check) as req)
  select array_remove(array[
    case when not exists (select 1 from pp) then 'perfil' end,
    case when not exists (select 1 from pp where terms_accepted_at is not null) then 'terminos' end,
    case when not exists (select 1 from provider_services where provider_id = p_provider and is_active) then 'servicios' end,
    case when not exists (select 1 from pp where base_location is not null) then 'zona' end,
    case when not exists (select 1 from provider_availability where provider_id = p_provider) then 'horario' end,
    case when not (select opc from cfg) and not exists (select 1 from docs where doc_type = 'ine_front') then 'ine_front' end,
    case when not (select opc from cfg) and not exists (select 1 from docs where doc_type = 'ine_back') then 'ine_back' end,
    case when not (select opc from cfg) and not exists (select 1 from docs where doc_type = 'selfie') then 'selfie' end,
    case when not (select opc from cfg) and not exists (select 1 from docs where doc_type = 'proof_of_address') then 'proof_of_address' end,
    case when not (select opc from cfg) and (select req from ninera) and not exists (select 1 from docs where doc_type = 'criminal_record')
         then 'criminal_record' end
  ], null);
$$;
revoke all on function public.faltantes_alta_prestador(uuid) from public, anon, authenticated;

-- La app pregunta si los documentos son opcionales (para mostrar "Opcional" y no pedir selfie)
create or replace function public.modo_beta()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('requiere_invitacion', requiere_invitacion,
                            'registro_sin_verificacion', registro_sin_verificacion,
                            'documentos_opcionales', documentos_opcionales)
  from app_config where id;
$$;
revoke all on function public.modo_beta() from public;
grant execute on function public.modo_beta() to anon, authenticated;

-- Para Studio: prestadores que esperan la videollamada de validación
create or replace view public.prestadores_por_validar as
  select pp.user_id, p.full_name, p.phone as telefono, p.email as correo, pp.verification_status,
         pp.submitted_at, pp.years_experience,
         (select string_agg(c.name, ', ' order by c.name) from provider_services s join categories c on c.id = s.category_id
          where s.provider_id = pp.user_id and s.is_active) as oficios,
         (select count(*) from verification_documents d where d.provider_id = pp.user_id) as documentos
  from provider_profiles pp join profiles p on p.id = pp.user_id
  where pp.verification_status in ('unverified', 'pending')
  order by pp.submitted_at nulls last;
revoke all on public.prestadores_por_validar from public, anon, authenticated;

------------------------------------------------------------------------------
-- 6. PIN de inicio y de cierre
------------------------------------------------------------------------------
-- Al confirmar la cita se crean dos PIN de 4 dígitos. El cliente ve el de inicio mientras la cita
-- está programada y el de cierre mientras el trabajo está en curso. El prestador lo escribe en su
-- app: así queda constancia de que llegó y de que terminó. 5 intentos fallidos → se bloquea y se
-- avisa al cliente y al equipo; entonces el cliente puede iniciar o cerrar desde su app.
create table pines_trabajo (
  request_id    uuid primary key references service_requests(id) on delete cascade,
  pin_inicio    char(4) not null,
  pin_cierre    char(4) not null,
  intentos      smallint not null default 0,
  bloqueado_at  timestamptz,
  created_at    timestamptz not null default now(),
  check (pin_inicio <> pin_cierre)
);
alter table pines_trabajo enable row level security;  -- sin políticas: nadie lo lee directo

create or replace function public.pin_al_azar()
returns char(4) language sql volatile as $$
  select lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint) % 10000)::text, 4, '0')::char(4);
$$;
revoke all on function public.pin_al_azar() from public, anon, authenticated;

create or replace function public.crear_pines()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  a char(4) := pin_al_azar();
  b char(4) := pin_al_azar();
begin
  while a = b loop b := pin_al_azar(); end loop;
  insert into pines_trabajo (request_id, pin_inicio, pin_cierre) values (new.id, a, b)
  on conflict (request_id) do nothing;
  return new;
end $$;
create trigger service_requests_pines after insert or update of status on service_requests
  for each row when (new.status in ('scheduled', 'in_progress')) execute function public.crear_pines();

-- Citas que ya estaban confirmadas o en curso
insert into pines_trabajo (request_id, pin_inicio, pin_cierre)
select id, '1357', '2468' from service_requests where status in ('scheduled', 'in_progress')
on conflict do nothing;
update pines_trabajo set pin_inicio = pin_al_azar(), pin_cierre = pin_al_azar();
update pines_trabajo set pin_cierre = lpad(((pin_cierre::int + 1) % 10000)::text, 4, '0') where pin_inicio = pin_cierre;

------------------------------------------------------------------------------
-- 6b. transition_request con PIN
------------------------------------------------------------------------------
-- Cambios contra el Sprint 1:
--   · El prestador ya no marca "en curso" ni "terminado" solo: lo hace con el PIN (iniciar_trabajo,
--     terminar_trabajo), que llama aquí con oficio.via_pin = 'si'.
--   · El cliente puede marcar "ya llegó" (programada → en curso) y "ya terminó" (en curso → terminada):
--     es el respaldo si el prestador no puede escribir el PIN.
create or replace function public.transition_request(
  p_request_id    uuid,
  p_to            request_status,
  p_quoted_price  numeric       default null,
  p_scheduled_at  timestamptz   default null,
  p_cancel_reason cancel_reason_t default null,
  p_note          text          default null
) returns service_requests
language plpgsql security definer set search_path = public as $$
declare
  r      service_requests;
  me     uuid := auth.uid();
  actor  text;
  v_from request_status;
  v_pin  boolean := coalesce(current_setting('oficio.via_pin', true), '') = 'si';
begin
  select * into r from service_requests where id = p_request_id for update;
  if not found then raise exception 'Solicitud no encontrada' using errcode = 'P0002'; end if;
  v_from := r.status;

  if me = r.client_id then actor := 'client';
  elsif me = r.provider_id then actor := 'provider';
  else raise exception 'No participas en esta solicitud' using errcode = '42501';
  end if;

  if actor = 'provider' and p_to in ('in_progress', 'completed') and not v_pin then
    raise exception 'Pide al cliente su PIN para %', case p_to when 'in_progress' then 'iniciar' else 'terminar' end using errcode = '42501';
  end if;

  if not (
       (actor = 'provider' and r.status = 'pending'     and p_to in ('accepted','declined'))
    or (actor = 'client'   and r.status = 'accepted'    and p_to = 'scheduled')
    or (r.status = 'scheduled'   and p_to = 'in_progress')     -- prestador con PIN, o el cliente
    or (r.status = 'in_progress' and p_to = 'completed')       -- prestador con PIN, o el cliente
    or (r.status in ('pending','accepted','scheduled')  and p_to = 'cancelled')
  ) then
    raise exception 'Transición no permitida: % → % (%)', r.status, p_to, actor using errcode = '22023';
  end if;

  if p_to = 'accepted' then
    if p_quoted_price is null or p_scheduled_at is null then
      raise exception 'Para aceptar hay que indicar precio y hora' using errcode = '22023';
    end if;
    r.quoted_price_mxn := p_quoted_price;
    r.scheduled_at     := p_scheduled_at;
  end if;

  if p_to = 'cancelled' then
    if p_cancel_reason is null then
      raise exception 'Cancelar exige un motivo' using errcode = '22023';
    end if;
    r.cancel_reason := p_cancel_reason;
    r.cancel_note   := p_note;
    r.cancelled_by  := me;
    r.cancelled_at  := now();
  end if;

  update service_requests set
    status           = p_to,
    quoted_price_mxn = r.quoted_price_mxn,
    scheduled_at     = r.scheduled_at,
    cancel_reason    = r.cancel_reason,
    cancel_note      = r.cancel_note,
    cancelled_by     = r.cancelled_by,
    cancelled_at     = r.cancelled_at
  where id = r.id
  returning * into r;

  insert into request_events (request_id, from_status, to_status, actor_id, note)
  values (r.id, v_from, p_to,  me,
          coalesce(p_note, case when p_to in ('in_progress', 'completed') then
                                  case when v_pin then 'con PIN' else 'lo marcó el cliente' end end));
  return r;
end $$;

-- El prestador escribe el PIN. No lanza error si el PIN está mal (para que el intento quede contado):
-- responde { ok, motivo, intentos_restantes } con motivo pin_incorrecto | bloqueado | estado
create or replace function public.usar_pin(p_request_id uuid, p_pin text, p_etapa text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r   service_requests;
  p   pines_trabajo;
  v_esperado text;
  v_resto int;
begin
  select * into r from service_requests where id = p_request_id for update;
  if not found or r.provider_id is distinct from auth.uid() then
    raise exception 'Solicitud no encontrada' using errcode = 'P0002';
  end if;
  if (p_etapa = 'inicio' and r.status <> 'scheduled') or (p_etapa = 'cierre' and r.status <> 'in_progress') then
    return jsonb_build_object('ok', false, 'motivo', 'estado', 'status', r.status);
  end if;
  select * into p from pines_trabajo where request_id = r.id for update;
  if not found then
    raise exception 'Esta cita no tiene PIN' using errcode = 'P0002';
  end if;
  if p.bloqueado_at is not null then
    return jsonb_build_object('ok', false, 'motivo', 'bloqueado', 'intentos_restantes', 0);
  end if;

  v_esperado := case p_etapa when 'inicio' then p.pin_inicio else p.pin_cierre end;
  if coalesce(trim(p_pin), '') <> v_esperado then
    update pines_trabajo set intentos = intentos + 1,
                             bloqueado_at = case when intentos + 1 >= 5 then now() end
    where request_id = r.id returning 5 - intentos into v_resto;
    if v_resto <= 0 then
      perform avisar(r.client_id, 'Se bloqueó el PIN de tu cita',
                     'Hubo 5 intentos con un PIN incorrecto. Si el trabajo ' ||
                     case p_etapa when 'inicio' then 'ya empezó, márcalo tú en la app.' else 'ya terminó, márcalo tú en la app.' end,
                     jsonb_build_object('requestId', r.id, 'ir', 'solicitud'));
      perform avisar_equipo('PIN bloqueado', 'Solicitud ' || left(r.id::text, 8) || ' · 5 intentos fallidos al ' ||
                            case p_etapa when 'inicio' then 'iniciar' else 'terminar' end,
                            jsonb_build_object('requestId', r.id));
      return jsonb_build_object('ok', false, 'motivo', 'bloqueado', 'intentos_restantes', 0);
    end if;
    return jsonb_build_object('ok', false, 'motivo', 'pin_incorrecto', 'intentos_restantes', v_resto);
  end if;

  update pines_trabajo set intentos = 0 where request_id = r.id;
  perform set_config('oficio.via_pin', 'si', true);
  perform transition_request(r.id, case p_etapa when 'inicio' then 'in_progress' else 'completed' end::request_status);
  perform set_config('oficio.via_pin', '', true);
  return jsonb_build_object('ok', true, 'status', case p_etapa when 'inicio' then 'in_progress' else 'completed' end);
end $$;
revoke all on function public.usar_pin(uuid, text, text) from public, anon, authenticated;

create or replace function public.iniciar_trabajo(p_request_id uuid, p_pin text)
returns jsonb language sql security definer set search_path = public as $$
  select usar_pin(p_request_id, p_pin, 'inicio');
$$;
create or replace function public.terminar_trabajo(p_request_id uuid, p_pin text)
returns jsonb language sql security definer set search_path = public as $$
  select usar_pin(p_request_id, p_pin, 'cierre');
$$;
revoke all on function public.iniciar_trabajo(uuid, text) from public, anon;
revoke all on function public.terminar_trabajo(uuid, text) from public, anon;
grant execute on function public.iniciar_trabajo(uuid, text) to authenticated;
grant execute on function public.terminar_trabajo(uuid, text) to authenticated;

------------------------------------------------------------------------------
-- 7. Pago registrado
------------------------------------------------------------------------------
alter table service_requests
  add column pago_registrado_at timestamptz,
  add column pago_forma         payment_method,
  add column recordatorio_at    timestamptz,   -- ya se mandó el recordatorio de la cita
  add column cierre_avisado_at  timestamptz;   -- ya se avisó que el trabajo sigue sin cerrar

comment on column service_requests.pago_registrado_at is 'El cliente registró que pagó (el pago es fuera de la app: efectivo o transferencia)';

create or replace function public.registrar_pago(p_request_id uuid, p_monto numeric, p_forma payment_method)
returns void language plpgsql security definer set search_path = public as $$
declare
  r service_requests;
begin
  select * into r from service_requests where id = p_request_id for update;
  if not found or r.client_id is distinct from auth.uid() then
    raise exception 'Solicitud no encontrada' using errcode = 'P0002';
  end if;
  if r.status <> 'completed' then
    raise exception 'Registra el pago cuando el trabajo esté terminado' using errcode = '22023';
  end if;
  if p_monto is null or p_monto < 0 or p_monto > 100000 then
    raise exception 'Escribe un monto entre $0 y $100,000' using errcode = '22023';
  end if;
  if p_forma is null then raise exception 'Elige cómo pagaste' using errcode = '22023'; end if;
  update service_requests set final_price_mxn = p_monto, pago_forma = p_forma, pago_registrado_at = now()
  where id = r.id;
  perform avisar(r.provider_id, nombre_corto(r.client_id) || ' registró su pago',
                 '$' || to_char(p_monto, 'FM999,999') || ' · ' ||
                 case p_forma when 'cash' then 'efectivo' when 'transfer' then 'transferencia' else 'tarjeta' end,
                 jsonb_build_object('requestId', r.id, 'ir', 'bandeja'));
end $$;
revoke all on function public.registrar_pago(uuid, numeric, payment_method) from public, anon;
grant execute on function public.registrar_pago(uuid, numeric, payment_method) to authenticated;

-- Seguimiento del cliente: ahora con el PIN de la etapa actual y el pago registrado
create or replace function public.seguimiento_solicitud(p_request_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id,
    'status', r.status,
    'provider_id', r.provider_id,
    'provider_name', p.full_name,
    'provider_avatar', p.avatar_url,
    'oficio', c.name,
    'rating_avg', pp.rating_avg,
    'rating_count', pp.rating_count,
    'avg_response_minutes', pp.avg_response_minutes,
    'servicio', coalesce(s.title, c.name),
    'precio_tipo', s.price_type,
    'precio_mxn', s.price_mxn,
    'description', r.description,
    'urgency', r.urgency,
    'preferred_dates', to_jsonb(r.preferred_dates),
    'time_windows', to_jsonb(r.time_windows),
    'formas_pago', to_jsonb(r.preferred_payment_methods),
    'quoted_price_mxn', r.quoted_price_mxn,
    'final_price_mxn', r.final_price_mxn,
    'scheduled_at', r.scheduled_at,
    'viewed_at', r.viewed_at,
    'expires_at', r.expires_at,
    'created_at', r.created_at,
    'cancelled_by', r.cancelled_by,
    'cancel_reason', r.cancel_reason,
    'cancel_note', r.cancel_note,
    'decline_reason', r.decline_reason,
    'direccion', concat_ws(' · ', a.label, concat_ws(', ', concat_ws(' ', a.street, a.ext_number), a.neighborhood)),
    'telefono', case when r.status in ('scheduled', 'in_progress') then p.phone end,
    'mi_calificacion', (select v.rating from reviews v where v.request_id = r.id and v.reviewer_id = auth.uid()),
    'pin', case r.status when 'scheduled' then pin.pin_inicio when 'in_progress' then pin.pin_cierre end,
    'pin_bloqueado', pin.bloqueado_at is not null,
    'pago_registrado_at', r.pago_registrado_at,
    'pago_forma', r.pago_forma,
    'eventos', coalesce((select jsonb_agg(jsonb_build_object('to_status', e.to_status, 'note', e.note, 'created_at', e.created_at, 'por_mi', e.actor_id = auth.uid()) order by e.id)
                         from request_events e where e.request_id = r.id), '[]'::jsonb)
  )
  from service_requests r
  join profiles p on p.id = r.provider_id
  join provider_profiles pp on pp.user_id = r.provider_id
  join categories c on c.id = r.category_id
  left join provider_services s on s.id = r.service_id
  left join addresses a on a.id = r.address_id
  left join pines_trabajo pin on pin.request_id = r.id
  where r.id = p_request_id and r.client_id = auth.uid();
$$;
revoke all on function public.seguimiento_solicitud(uuid) from public, anon;
grant execute on function public.seguimiento_solicitud(uuid) to authenticated;

-- El prestador: ¿el PIN de esta cita está bloqueado? ¿el cliente ya registró el pago?
create or replace function public.estado_trabajo(p_request_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'status', r.status,
    'pin_bloqueado', coalesce(pin.bloqueado_at is not null, false),
    'pago_registrado_at', r.pago_registrado_at,
    'pago_forma', r.pago_forma,
    'final_price_mxn', r.final_price_mxn)
  from service_requests r left join pines_trabajo pin on pin.request_id = r.id
  where r.id = p_request_id and r.provider_id = auth.uid();
$$;
revoke all on function public.estado_trabajo(uuid) from public, anon;
grant execute on function public.estado_trabajo(uuid) to authenticated;

------------------------------------------------------------------------------
-- 6c. Avisos de cambios de estado (ajustados al PIN y a la cancelación del prestador)
------------------------------------------------------------------------------
create or replace function public.avisos_solicitud()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_servicio text;
  v_cliente  text := nombre_corto(new.client_id);
  v_prest    text := split_part((select full_name from profiles where id = new.provider_id), ' ', 1);
  v_cuando   text := case when new.scheduled_at is not null
                          then to_char(new.scheduled_at at time zone 'America/Mexico_City', 'DD/MM HH24:MI') end;
  v_monto    text := '$' || to_char(coalesce(new.final_price_mxn, new.quoted_price_mxn), 'FM999,999');
  v_pin      boolean := coalesce(current_setting('oficio.via_pin', true), '') = 'si';
  v_equipo   boolean := coalesce(current_setting('oficio.via_equipo', true), '') = 'si';
begin
  select coalesce(s.title, c.name) into v_servicio
  from categories c left join provider_services s on s.id = new.service_id where c.id = new.category_id;

  if tg_op = 'INSERT' then
    if new.status = 'pending' then
      perform avisar(new.provider_id, 'Nueva solicitud: ' || v_servicio, v_cliente || ' · tienes 2 horas para responder',
                     jsonb_build_object('requestId', new.id, 'ir', 'bandeja'));
    end if;
    return new;
  end if;
  if new.status is not distinct from old.status then return new; end if;

  case new.status
    when 'accepted' then
      perform avisar(new.client_id, v_prest || ' cotizó ' || v_monto, v_servicio || coalesce(' · ' || v_cuando, '') || '. Confírmala para apartar la cita.',
                     jsonb_build_object('requestId', new.id, 'ir', 'solicitud'));
    when 'declined' then
      perform avisar(new.client_id, v_prest || ' no puede tomar tu solicitud', v_servicio || '. Te sugerimos otros prestadores cerca.',
                     jsonb_build_object('requestId', new.id, 'ir', 'solicitud'));
    when 'scheduled' then
      perform avisar(new.provider_id, v_cliente || ' confirmó la cita', v_servicio || coalesce(' · ' || v_cuando, '') || '. Al llegar, pídele su PIN de inicio.',
                     jsonb_build_object('requestId', new.id, 'ir', 'bandeja'));
    when 'in_progress' then
      if v_pin then
        perform avisar(new.client_id, v_prest || ' empezó el trabajo', v_servicio || '. Al terminar, dale tu PIN de cierre.',
                       jsonb_build_object('requestId', new.id, 'ir', 'solicitud'));
      else
        perform avisar(new.provider_id, v_cliente || ' marcó que ya llegaste', v_servicio || '. El trabajo quedó en curso.',
                       jsonb_build_object('requestId', new.id, 'ir', 'bandeja'));
      end if;
    when 'completed' then
      if v_pin or v_equipo then
        perform avisar(new.client_id, 'Trabajo terminado · págale a ' || v_prest || ' ' || v_monto,
                       v_servicio || '. Registra tu pago y califícalo en la app.',
                       jsonb_build_object('requestId', new.id, 'ir', 'solicitud'));
      end if;
      if not v_pin then
        perform avisar(new.provider_id, case when v_equipo then 'El equipo cerró el trabajo' else v_cliente || ' marcó el trabajo como terminado' end,
                       v_servicio || '. ¡Buen trabajo!', jsonb_build_object('requestId', new.id, 'ir', 'bandeja'));
      end if;
    when 'cancelled' then
      if v_equipo then
        perform avisar(new.client_id, 'Se canceló tu cita con ' || v_prest, v_servicio || '. Lo revisó el equipo de Oficio.',
                       jsonb_build_object('requestId', new.id, 'ir', 'solicitud'));
        perform avisar(new.provider_id, 'Se canceló tu cita con ' || v_cliente, v_servicio || '. Lo revisó el equipo de Oficio.',
                       jsonb_build_object('requestId', new.id, 'ir', 'bandeja'));
      elsif new.cancelled_by = new.client_id then
        perform avisar(new.provider_id, v_cliente || ' canceló la solicitud', v_servicio,
                       jsonb_build_object('requestId', new.id, 'ir', 'bandeja'));
      else
        perform avisar(new.client_id, v_prest || ' canceló la ' || case when old.status = 'scheduled' then 'cita' else 'solicitud' end,
                       v_servicio || coalesce(' · “' || left(new.cancel_note, 120) || '”', '') || '. Busca a alguien más en la app.',
                       jsonb_build_object('requestId', new.id, 'ir', 'solicitud'));
        if old.status = 'scheduled' then
          perform avisar_equipo('Un prestador canceló una cita', v_prest || ' canceló con ' || v_cliente || ' · ' || v_servicio || coalesce(' · ' || v_cuando, ''),
                                jsonb_build_object('requestId', new.id));
        end if;
      end if;
    when 'expired' then
      perform avisar(new.client_id, 'Tu solicitud expiró', v_prest || ' no respondió en 2 horas. Prueba con otro prestador cerca.',
                     jsonb_build_object('requestId', new.id, 'ir', 'solicitud'));
    else null;
  end case;
  return new;
end $$;

------------------------------------------------------------------------------
-- 8. Cierre por el equipo
------------------------------------------------------------------------------
-- Para Studio: citas que ya pasaron y nadie inició, y trabajos en curso de hace más de 24 h
create or replace view public.trabajos_por_cerrar as
  select r.id, r.status, r.scheduled_at,
         (select max(e.created_at) from request_events e where e.request_id = r.id and e.to_status = 'in_progress') as inicio_at,
         cl.full_name as cliente, cl.phone as tel_cliente, pr.full_name as prestador, pr.phone as tel_prestador,
         r.quoted_price_mxn, pin.bloqueado_at is not null as pin_bloqueado
  from service_requests r
  join profiles cl on cl.id = r.client_id
  join profiles pr on pr.id = r.provider_id
  left join pines_trabajo pin on pin.request_id = r.id
  where (r.status = 'scheduled' and r.scheduled_at < now() - interval '24 hours')
     or (r.status = 'in_progress' and coalesce(
           (select max(e.created_at) from request_events e where e.request_id = r.id and e.to_status = 'in_progress'),
           r.updated_at) < now() - interval '24 hours')
  order by r.scheduled_at;
revoke all on public.trabajos_por_cerrar from public, anon, authenticated;

-- En Studio:  select cerrar_trabajo_equipo('<id>', 'completed', 'Confirmado por WhatsApp con ambos');
--             select cerrar_trabajo_equipo('<id>', 'cancelled', 'El prestador no llegó');
create or replace function public.cerrar_trabajo_equipo(p_request_id uuid, p_estado request_status, p_nota text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_quien text := quien_del_equipo();
  r service_requests;
begin
  if p_estado not in ('completed', 'cancelled') then
    raise exception 'El estado es ''completed'' o ''cancelled''' using errcode = '22023';
  end if;
  if coalesce(trim(p_nota), '') = '' then
    raise exception 'Escribe una nota: qué pasó y con quién lo confirmaste' using errcode = '22023';
  end if;
  select * into r from service_requests where id = p_request_id for update;
  if not found then raise exception 'Solicitud no encontrada' using errcode = 'P0002'; end if;
  if r.status not in ('scheduled', 'in_progress') then
    raise exception 'Solo se cierran citas programadas o en curso (esta está en %)', r.status using errcode = '22023';
  end if;

  perform set_config('oficio.via_equipo', 'si', true);
  if p_estado = 'completed' then
    update service_requests set status = 'completed' where id = r.id;
  else
    update service_requests set status = 'cancelled', cancel_reason = 'other', cancel_note = left(p_nota, 500),
                                cancelled_by = r.client_id, cancelled_at = now()
    where id = r.id;
  end if;
  perform set_config('oficio.via_equipo', '', true);

  insert into request_events (request_id, from_status, to_status, actor_id, note)
  values (r.id, r.status, p_estado, null, left('Equipo (' || v_quien || '): ' || p_nota, 500));
  return 'Listo: ' || p_estado;
end $$;
revoke all on function public.cerrar_trabajo_equipo(uuid, request_status, text) from public, anon;
grant execute on function public.cerrar_trabajo_equipo(uuid, request_status, text) to authenticated, service_role;

------------------------------------------------------------------------------
-- 9. Reportar
------------------------------------------------------------------------------
alter table reports add constraint motivo_valido
  check (reason in ('no_se_presento', 'cobro_distinto', 'mal_trato', 'acoso', 'fraude', 'contenido', 'otro'));
alter table reports add constraint detalle_corto check (details is null or length(details) <= 1000);
alter table reports add column atendido_por text, add column atendido_at timestamptz, add column nota_equipo text;

create or replace function public.reportar(p_target uuid, p_motivo text, p_request_id uuid default null, p_detalle text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  v_id uuid;
  v_det text := nullif(trim(coalesce(p_detalle, '')), '');
begin
  if me is null then raise exception 'Sin sesión' using errcode = '42501'; end if;
  if p_target is null or p_target = me or not exists (select 1 from profiles where id = p_target) then
    raise exception 'No encontramos a esa persona' using errcode = 'P0002';
  end if;
  if p_request_id is not null and not exists (
       select 1 from service_requests r where r.id = p_request_id and me in (r.client_id, r.provider_id)
         and p_target in (r.client_id, r.provider_id)) then
    raise exception 'Solicitud no encontrada' using errcode = 'P0002';
  end if;
  if p_motivo = 'otro' and v_det is null then
    raise exception 'Cuéntanos qué pasó' using errcode = '22023';
  end if;
  if (select count(*) from reports where reporter_id = me and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Ya enviaste varios reportes hoy. Escríbenos por WhatsApp si es urgente' using errcode = '54000';
  end if;

  insert into reports (reporter_id, target_user_id, request_id, reason, details)
  values (me, p_target, p_request_id, p_motivo, left(v_det, 1000)) returning id into v_id;

  perform avisar_equipo('Reporte nuevo',
    nombre_corto(me) || ' reportó a ' || nombre_corto(p_target) || ' · ' ||
    case p_motivo when 'no_se_presento' then 'no se presentó' when 'cobro_distinto' then 'cobró distinto'
                  when 'mal_trato' then 'mal trato' when 'acoso' then 'acoso' when 'fraude' then 'fraude'
                  when 'contenido' then 'contenido inapropiado' else 'otro' end,
    jsonb_build_object('reporte', v_id, 'requestId', p_request_id));
  return v_id;
end $$;
revoke all on function public.reportar(uuid, text, uuid, text) from public, anon;
grant execute on function public.reportar(uuid, text, uuid, text) to authenticated;

-- Para Studio
create or replace view public.reportes_abiertos as
  select rp.id, rp.created_at, rp.reason as motivo, rp.details as detalle,
         a.full_name as reporta, a.phone as tel_reporta, b.full_name as reportado, b.phone as tel_reportado,
         rp.request_id, rp.status
  from reports rp join profiles a on a.id = rp.reporter_id join profiles b on b.id = rp.target_user_id
  where rp.status <> 'closed'
  order by rp.created_at;
revoke all on public.reportes_abiertos from public, anon, authenticated;

------------------------------------------------------------------------------
-- 10. Recordatorios y trabajos sin cerrar
------------------------------------------------------------------------------
create or replace function public.enviar_recordatorios()
returns int language plpgsql security definer set search_path = public as $$
declare
  r record;
  n int := 0;
begin
  -- ~2 h antes de la cita (una sola vez)
  for r in
    update service_requests set recordatorio_at = now()
    where status = 'scheduled' and recordatorio_at is null
      and scheduled_at between now() and now() + interval '2 hours'
    returning id, client_id, provider_id, scheduled_at
  loop
    perform avisar(r.client_id, 'Tu cita es a las ' || to_char(r.scheduled_at at time zone 'America/Mexico_City', 'HH24:MI'),
                   'Con ' || split_part((select full_name from profiles where id = r.provider_id), ' ', 1) ||
                   '. Ten a la mano tu PIN de inicio (está en la app).',
                   jsonb_build_object('requestId', r.id, 'ir', 'solicitud'));
    perform avisar(r.provider_id, 'Cita a las ' || to_char(r.scheduled_at at time zone 'America/Mexico_City', 'HH24:MI'),
                   'Con ' || nombre_corto(r.client_id) || '. Al llegar, pídele su PIN de inicio.',
                   jsonb_build_object('requestId', r.id, 'ir', 'bandeja'));
    n := n + 1;
  end loop;

  -- Trabajo en curso hace más de 24 h, o cita que pasó hace 24 h sin iniciar (una sola vez)
  for r in
    update service_requests s set cierre_avisado_at = now()
    where s.cierre_avisado_at is null and (
          (s.status = 'in_progress' and coalesce(
             (select max(e.created_at) from request_events e where e.request_id = s.id and e.to_status = 'in_progress'),
             s.updated_at) < now() - interval '24 hours')
       or (s.status = 'scheduled' and s.scheduled_at < now() - interval '24 hours'))
    returning s.id, s.client_id, s.provider_id, s.status
  loop
    perform avisar(r.client_id,
                   case when r.status = 'in_progress' then '¿Ya terminó el trabajo?' else '¿Se hizo el trabajo?' end,
                   case when r.status = 'in_progress' then 'Si ya terminó, márcalo en la app para registrar tu pago y calificar.'
                        else 'Tu cita ya pasó. Si el trabajo se hizo, márcalo en la app; si no, cancélala.' end,
                   jsonb_build_object('requestId', r.id, 'ir', 'solicitud'));
    perform avisar_equipo('Trabajo sin cerrar',
                          nombre_corto(r.client_id) || ' con ' || nombre_corto(r.provider_id) || ' · ' ||
                          case when r.status = 'in_progress' then 'en curso hace más de 24 h' else 'cita pasada sin iniciar' end ||
                          '. Revisa la vista trabajos_por_cerrar.',
                          jsonb_build_object('requestId', r.id));
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.enviar_recordatorios() from public, anon, authenticated;
grant execute on function public.enviar_recordatorios() to service_role;

------------------------------------------------------------------------------
-- 11. Push desde la base (pg_net → Expo Push)
------------------------------------------------------------------------------
-- Hace lo mismo que apps/api/src/services/push.ts, pero dentro de Supabase. Solo corre si
-- app_config.push_desde_base = true (en la nube). En local lo sigue haciendo la API.
-- pg_net es asíncrono: la petición sale al terminar la transacción y la respuesta llega a
-- net._http_response; revisar_envios_push() la lee en la siguiente vuelta.
create table push_envios (
  http_id     bigint primary key,           -- id de net.http_post
  mensajes    jsonb not null,               -- [{ aviso, token }] en el orden en que se mandaron
  created_at  timestamptz not null default now(),
  revisado_at timestamptz,
  resultado   text
);
alter table push_envios enable row level security;

create or replace function public.revisar_envios_push()
returns int language plpgsql security definer set search_path = public as $$
declare
  e  push_envios;
  h  record;
  tickets jsonb;
  n  int := 0;
  n_fila int;
begin
  if to_regclass('net._http_response') is null then return 0; end if;
  for e in select * from push_envios where revisado_at is null order by http_id for update skip locked loop
    execute 'select status_code, content, timed_out, error_msg from net._http_response where id = $1'
      into h using e.http_id;
    get diagnostics n_fila = row_count;
    if n_fila = 0 then
      -- Sin respuesta todavía; si pasaron 10 min, se da por perdida y se reintenta
      if e.created_at < now() - interval '10 minutes' then
        update avisos a set enviado_at = null, error = 'sin respuesta de Expo'
        where a.id in (select (m->>'aviso')::bigint from jsonb_array_elements(e.mensajes) m) and a.intentos < 5;
        update push_envios set revisado_at = now(), resultado = 'sin respuesta' where http_id = e.http_id;
      end if;
      continue;
    end if;

    begin tickets := h.content::jsonb->'data'; exception when others then tickets := null; end;
    if coalesce(h.timed_out, false) or h.status_code is distinct from 200 or jsonb_typeof(tickets) <> 'array' then
      update avisos a set enviado_at = null, error = left(coalesce(h.error_msg, 'Expo Push respondió ' || h.status_code), 240)
      where a.id in (select (m->>'aviso')::bigint from jsonb_array_elements(e.mensajes) m) and a.intentos < 5;
      update push_envios set revisado_at = now(), resultado = 'error ' || coalesce(h.status_code::text, 'red') where http_id = e.http_id;
      continue;
    end if;

    -- Tokens que Expo ya no reconoce (la app se borró): se olvidan
    delete from push_tokens where token in (
      select m.value->>'token' from jsonb_array_elements(e.mensajes) with ordinality m(value, i)
      where tickets->((m.i - 1)::int)->'details'->>'error' = 'DeviceNotRegistered');
    -- Errores por mensaje: se anotan en el aviso
    update avisos a set error = x.msg
    from (select (m.value->>'aviso')::bigint as aviso, max(tickets->((m.i - 1)::int)->>'message') as msg
          from jsonb_array_elements(e.mensajes) with ordinality m(value, i)
          where tickets->((m.i - 1)::int)->>'status' = 'error' group by 1) x
    where a.id = x.aviso;
    update push_envios set revisado_at = now(), resultado = 'ok' where http_id = e.http_id;
    n := n + 1;
  end loop;
  delete from push_envios where created_at < now() - interval '7 days';
  return n;
end $$;
revoke all on function public.revisar_envios_push() from public, anon, authenticated;

create or replace function public.enviar_avisos_desde_base()
returns int language plpgsql security definer set search_path = public as $$
declare
  cfg app_config := config_beta();
  v_ids bigint[];
  v_msgs jsonb;
  v_body jsonb;
  v_http bigint;
begin
  if not cfg.push_desde_base or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then
    return 0;
  end if;
  perform revisar_envios_push();

  -- Hasta 40 avisos por vuelta: Expo acepta 100 mensajes por petición y una persona puede tener
  -- más de un teléfono. Con el cron cada 30 s alcanza de sobra para la beta.
  select array_agg(id) into v_ids from (
    select id from avisos where enviado_at is null and intentos < 5 and created_at > now() - interval '1 day'
    order by created_at limit 40 for update skip locked) x;
  if v_ids is null then return 0; end if;

  -- Sin teléfono registrado: se marcan como enviados sin más (igual que la API)
  update avisos a set enviado_at = now(), error = 'sin teléfono registrado'
  where a.id = any(v_ids) and not exists (select 1 from push_tokens t where t.user_id = a.user_id);

  select jsonb_agg(jsonb_build_object('aviso', a.id, 'token', t.token) order by a.created_at, t.token),
         jsonb_agg(jsonb_build_object('to', t.token, 'title', a.titulo, 'body', a.cuerpo, 'data', a.datos, 'sound', 'default')
                   order by a.created_at, t.token)
    into v_msgs, v_body
  from avisos a join push_tokens t on t.user_id = a.user_id
  where a.id = any(v_ids) and a.enviado_at is null
    and t.token in (select t2.token from push_tokens t2 where t2.user_id = a.user_id order by t2.updated_at desc limit 2);
  if v_msgs is null then return 0; end if;

  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 10000)'
    into v_http
    using cfg.expo_push_url, v_body, '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb;
  insert into push_envios (http_id, mensajes) values (v_http, v_msgs);
  update avisos set enviado_at = now(), intentos = intentos + 1, error = null
  where id in (select (m->>'aviso')::bigint from jsonb_array_elements(v_msgs) m);
  return jsonb_array_length(v_msgs);
end $$;
revoke all on function public.enviar_avisos_desde_base() from public, anon, authenticated;

------------------------------------------------------------------------------
-- 12. Tareas programadas (pg_cron)
------------------------------------------------------------------------------
-- Supabase (local y nube) trae pg_cron y pg_net. Si no están disponibles (otra base de pruebas),
-- esta parte se salta y nada más cambia.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    execute 'create extension if not exists pg_net with schema extensions';
  end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    execute 'create extension if not exists pg_cron with schema pg_catalog';
    execute $c$select cron.schedule('oficio-expirar-solicitudes', '*/5 * * * *', 'select count(*) from public.expire_requests()')$c$;
    execute $c$select cron.schedule('oficio-recordatorios', '*/5 * * * *', 'select public.enviar_recordatorios()')$c$;
    begin
      -- Cada 30 s (pg_cron 1.5+). Si la versión no lo acepta, cada minuto.
      execute $c$select cron.schedule('oficio-push', '30 seconds', 'select public.enviar_avisos_desde_base()')$c$;
    exception when others then
      execute $c$select cron.schedule('oficio-push', '* * * * *', 'select public.enviar_avisos_desde_base()')$c$;
    end;
  end if;
end $$;

------------------------------------------------------------------------------
-- 13. Métricas de la beta (para Studio)
------------------------------------------------------------------------------
-- Una fila por semana (lunes, hora de Puebla) con las métricas acordadas para evaluar la beta:
--   select * from metricas_beta;
create or replace view public.metricas_beta as
with base as (
  select r.*,
         date_trunc('week', r.created_at at time zone 'America/Mexico_City')::date as semana,
         (select min(e.created_at) from request_events e where e.request_id = r.id and e.to_status in ('accepted', 'declined')) as respondida_at,
         exists (select 1 from request_events e where e.request_id = r.id and e.to_status = 'scheduled') as confirmada,
         exists (select 1 from request_events e where e.request_id = r.id and e.to_status = 'completed' and e.note = 'con PIN') as cierre_con_pin,
         exists (select 1 from request_events e where e.request_id = r.id and e.to_status = 'in_progress' and e.note = 'con PIN') as inicio_con_pin
  from service_requests r
),
fugas as (
  select date_trunc('week', m.created_at at time zone 'America/Mexico_City')::date as semana,
         count(*) as mensajes_con_contacto_tapado,
         count(distinct m.request_id) as conversaciones_con_contacto_tapado
  from messages m where m.datos_ocultos group by 1
)
select b.semana,
       count(*)                                                        as solicitudes,
       count(*) filter (where b.respondida_at is not null)             as respondidas,
       round(avg(extract(epoch from b.respondida_at - b.created_at) / 60) filter (where b.respondida_at is not null)) as minutos_para_responder,
       count(*) filter (where b.confirmada)                            as cotizaciones_confirmadas,
       count(*) filter (where b.status = 'completed')                  as terminadas,
       count(*) filter (where b.status = 'completed' and b.inicio_con_pin and b.cierre_con_pin) as terminadas_con_pin,
       count(*) filter (where b.pago_registrado_at is not null)        as pagos_registrados,
       coalesce(sum(b.final_price_mxn) filter (where b.pago_registrado_at is not null), 0) as pesos_registrados,
       count(*) filter (where b.status = 'cancelled' and b.cancelled_by = b.provider_id) as canceladas_por_prestador,
       count(distinct b.client_id)                                     as clientes,
       count(distinct b.client_id) filter (where exists (
         select 1 from service_requests p where p.client_id = b.client_id and p.status = 'completed' and p.created_at < b.created_at)) as clientes_que_repiten,
       coalesce(max(f.conversaciones_con_contacto_tapado), 0)          as conversaciones_con_contacto_tapado
from base b left join fugas f on f.semana = b.semana
group by b.semana
order by b.semana desc;
revoke all on public.metricas_beta from public, anon, authenticated;
