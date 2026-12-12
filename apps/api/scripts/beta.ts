// Comprueba el Sprint 6 · Beta 1 contra tu Supabase LOCAL: invitaciones, registro sin verificación,
// PIN de inicio y cierre, pago registrado, cancelación del prestador, reportes, recordatorios,
// cierre por el equipo, contraseña temporal y (si Docker alcanza tu computadora) el envío de
// notificaciones desde la base con pg_net, contra un Expo de mentira.
// Corre después de "npm run demo" y con la API apagada (su envío de avisos se cruzaría).
//
//   npm run beta
//
// Prende los interruptores de la beta (app_config) solo mientras corre y los deja como estaban.
// Lo que crea (solicitudes "PRUEBA 6", cuentas beta-*@prueba.mx y sus códigos) lo borra al terminar.
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL_SB = process.env.SUPABASE_URL!;
if (!/127\.0\.0\.1|localhost/.test(URL_SB)) {
  console.error('Este script solo corre contra Supabase local. SUPABASE_URL =', URL_SB);
  process.exit(1);
}
const apiPrendida = await fetch(`http://localhost:${process.env.PORT ?? 8080}/health`).then((r) => r.ok).catch(() => false);
if (apiPrendida) {
  console.error('La API está corriendo (npm run dev). Apágala con Ctrl+C antes de "npm run beta": su envío de avisos se cruzaría con esta prueba.');
  process.exit(1);
}

const admin = createClient(URL_SB, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const nuevoCliente = () => createClient(URL_SB, process.env.SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
const PASS = 'Oficio2026!';
const MARCA = 'PRUEBA 6';
const CORREOS = ['beta-cliente@prueba.mx', 'beta-prestador@prueba.mx', 'beta-sincodigo@prueba.mx', 'beta-repetido@prueba.mx', 'beta-equipo@prueba.mx'];

let paso = 0;
const check = (cond: unknown, msg: string, detalle?: unknown) => {
  if (!cond) throw new Error(`FALLÓ: ${msg}${detalle !== undefined ? ` (${JSON.stringify(detalle)})` : ''}`);
  console.log(`  ✔ ${++paso}. ${msg}`);
};
const aviso = (msg: string) => console.log(`  ⚠ ${msg}`);
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
const enDias = (n: number) => new Date(Date.now() + n * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });

async function entrar(email: string, password = PASS): Promise<{ db: SupabaseClient; id: string }> {
  const db = nuevoCliente();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`No pude entrar como ${email}. ¿Corriste "npm run demo"? (${error.message})`);
  return { db, id: data.user!.id };
}

const { db: mariana, id: marianaId } = await entrar('mariana@demo.mx');
const { db: rogelio, id: rogelioId } = await entrar('rogelio@demo.mx');
const { data: svc } = await admin.from('provider_services').select('id, category_id').eq('provider_id', rogelioId).eq('title', 'Visita de diagnóstico').single();
const { data: dir } = await admin.from('addresses').select('id').eq('user_id', marianaId).eq('is_default', true).single();
const { data: configAntes, error: errConfig } = await admin.from('app_config').select('*').single();
if (errConfig || !configAntes) throw new Error('No encontré app_config. ¿Corriste "npx supabase db reset" con la migración del Sprint 6?');

async function limpiar() {
  const { data: reqs } = await admin.from('service_requests').select('id').like('description', `${MARCA}%`);
  const ids = (reqs ?? []).map((r) => r.id);
  if (ids.length) {
    await admin.from('reports').delete().in('request_id', ids);
    for (const id of ids) await admin.from('avisos').delete().eq('datos->>requestId', id);
    await admin.from('service_requests').delete().in('id', ids);
  }
  await admin.from('reports').delete().like('details', `${MARCA}%`);
  const { data: usuarios } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of usuarios?.users ?? []) if (u.email && CORREOS.includes(u.email)) await admin.auth.admin.deleteUser(u.id);
  await admin.from('codigos_invitacion').delete().like('nota', `${MARCA}%`);
  await admin.from('push_tokens').delete().like('token', 'ExponentPushToken[prueba-6%');
}

async function nueva(horas = 24) {
  const { data, error } = await mariana.from('service_requests').insert({
    client_id: marianaId, provider_id: rogelioId, service_id: svc!.id, category_id: svc!.category_id, address_id: dir!.id,
    description: `${MARCA} · revisar contactos que chispean`, preferred_dates: [enDias(1)], time_windows: ['morning'],
    preferred_payment_methods: ['cash'],
  }).select('id').single();
  if (error) throw error;
  const id = data!.id as string;
  const c = await rogelio.rpc('cotizar_solicitud', { p_request_id: id, p_precio: 450, p_hora: new Date(Date.now() + horas * 3_600_000).toISOString() });
  if (c.error) throw c.error;
  const s = await mariana.rpc('transition_request', { p_request_id: id, p_to: 'scheduled' });
  if (s.error) throw s.error;
  return id;
}
const seguimiento = async (id: string) => (await mariana.rpc('seguimiento_solicitud', { p_request_id: id })).data as any;
const avisosDe = async (user: string, desde: string) =>
  ((await admin.from('avisos').select('titulo, cuerpo, datos').eq('user_id', user).gte('created_at', desde).order('id')).data ?? []) as any[];

// Expo de mentira para el envío desde la base (pg_net corre dentro de Docker y llega a tu
// computadora por host.docker.internal)
const expo = { peticiones: [] as any[] };
const sExpo = createServer((req: IncomingMessage, res) => {
  let s = '';
  req.on('data', (d) => (s += d));
  req.on('end', () => {
    const body = s ? JSON.parse(s) : [];
    expo.peticiones.push(body);
    const tickets = (body as any[]).map((m) => (m.to.includes('muerto')
      ? { status: 'error', message: '"ExponentPushToken[prueba-6-muerto]" is not a registered push notification recipient', details: { error: 'DeviceNotRegistered' } }
      : { status: 'ok', id: 'ticket-prueba' }));
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ data: tickets }));
  });
});
await new Promise<void>((ok) => sExpo.listen(0, '0.0.0.0', ok));
const puertoExpo = (sExpo.address() as AddressInfo).port;

try {
  await limpiar();
  await admin.from('app_config').update({ requiere_invitacion: true, registro_sin_verificacion: true, documentos_opcionales: true, push_desde_base: false }).eq('id', true);
  const inicio = new Date(Date.now() - 1000).toISOString();

  // -------------------------------------------------------------------------
  console.log('\nInvitaciones');
  let r: any = await admin.rpc('crear_invitaciones', { p_cantidad: 2, p_tipo: 'cliente', p_nota: `${MARCA} · clientes` });
  check(!r.error && r.data.length === 2 && r.data.every((c: any) => /^OFI-[A-HJKMNP-Z2-9]{6}$/.test(c.codigo)), 'El equipo crea 2 códigos de cliente (OFI- y 6 letras sin 0/O ni 1/I/L)', r.error ?? r.data);
  const [codCliente, codCliente2] = r.data.map((c: any) => c.codigo);
  r = await admin.rpc('crear_invitaciones', { p_cantidad: 1, p_tipo: 'prestador', p_nota: `${MARCA} · plomero` });
  const codPrest = r.data[0].codigo;
  r = await mariana.rpc('crear_invitaciones', { p_cantidad: 1, p_tipo: 'cliente' });
  check(r.error?.message.includes('equipo'), 'Una clienta cualquiera no puede crear códigos', r.error?.message);
  check(!(await mariana.from('codigos_invitacion').select('codigo')).data?.length, 'Nadie lee los códigos desde la app');

  const anon = nuevoCliente();
  r = await anon.rpc('revisar_registro_beta', { p_codigo: 'OFI-NOEXST', p_tipo: 'cliente' });
  check(r.data?.ok === false && r.data.motivo === 'codigo_invalido', 'Código inventado → "codigo_invalido"', r.data);
  r = await anon.rpc('revisar_registro_beta', { p_codigo: codPrest, p_tipo: 'cliente' });
  check(r.data?.motivo === 'codigo_otro_tipo', 'Código de prestador en registro de cliente → "codigo_otro_tipo"', r.data);
  r = await anon.rpc('revisar_registro_beta', { p_codigo: codCliente.toLowerCase(), p_tipo: 'cliente', p_telefono: '+52 222 600 1001' });
  check(r.data?.ok === true, 'Código válido (aunque lo escriba en minúsculas) y teléfono libre → ok', r.data);

  console.log('\nRegistro de la beta (correo y contraseña, sin SMS ni código de correo)');
  r = await nuevoCliente().auth.signUp({ email: CORREOS[2], password: PASS, options: { data: { full_name: 'Sin Código', intended_role: 'client' } } });
  check(r.error, 'Sin código de invitación no se crea la cuenta', r.error?.message);
  const yo = nuevoCliente();
  r = await yo.auth.signUp({
    email: CORREOS[0], password: PASS,
    options: { data: { full_name: 'Bety Beta', intended_role: 'client', accepted_terms: true, terms_version: '2027-01-beta1', telefono: '+522226001001', codigo_invitacion: codCliente } },
  });
  check(!r.error && r.data.user, 'Con su código, Bety crea su cuenta', r.error?.message);
  if (!r.data.session) {
    const e = await yo.auth.signInWithPassword({ email: CORREOS[0], password: PASS });
    check(!e.error, 'Entra enseguida con correo y contraseña (la base confirmó el correo)', e.error?.message);
  } else check(true, 'La cuenta queda con sesión abierta');
  const betyId = (await yo.auth.getUser()).data.user!.id;
  const { data: perfilBety } = await admin.from('profiles').select('full_name, phone, email, terms_version').eq('id', betyId).single();
  check(perfilBety?.phone === '522226001001' && perfilBety.email === CORREOS[0] && perfilBety.terms_version === '2027-01-beta1', 'Su perfil guarda teléfono (sin SMS), correo y versión de términos', perfilBety);
  const { data: inv } = await admin.from('invitaciones').select('estado, usado_por, correo').eq('codigo', codCliente).single();
  check(inv?.estado === 'usado' && inv.usado_por === 'Bety Beta', 'El equipo ve en "invitaciones" quién usó el código', inv);
  r = await nuevoCliente().auth.signUp({ email: CORREOS[3], password: PASS, options: { data: { full_name: 'Repetido', intended_role: 'client', codigo_invitacion: codCliente } } });
  check(r.error, 'El mismo código no sirve dos veces', r.error?.message);
  r = await anon.rpc('revisar_registro_beta', { p_codigo: codCliente2, p_tipo: 'cliente', p_telefono: '2226001001' });
  check(r.data?.motivo === 'telefono_registrado', 'Un teléfono ya registrado se avisa antes de crear la cuenta', r.data);
  r = await yo.rpc('cambiar_telefono_beta', { p_telefono: '222 600 1002' });
  check(!r.error, 'Bety corrige su teléfono desde Editar perfil (sin SMS)', r.error?.message);

  const pres = nuevoCliente();
  r = await pres.auth.signUp({ email: CORREOS[1], password: PASS, options: { data: { full_name: 'Pablo Prueba', intended_role: 'provider', telefono: '+522226001003', codigo_invitacion: codPrest } } });
  if (!r.data.session) await pres.auth.signInWithPassword({ email: CORREOS[1], password: PASS });
  r = await pres.rpc('iniciar_alta_prestador', { p_years: 8, p_terms_version: '2027-01-beta1' });
  check(!r.error, 'Pablo se registra con su código de prestador e inicia su alta', r.error?.message);
  r = await pres.rpc('mis_faltantes_alta');
  check(Array.isArray(r.data) && !r.data.some((f: string) => ['selfie', 'ine_front', 'proof_of_address'].includes(f)), 'En la beta no le faltan documentos (sin selfie; INE y comprobante opcionales)', r.data);
  const { data: porValidar } = await admin.from('prestadores_por_validar').select('full_name, telefono');
  check(porValidar?.some((p: any) => p.full_name === 'Pablo Prueba' && p.telefono === '522226001003'), 'Aparece en "prestadores_por_validar" con su teléfono para la videollamada');

  // Una cuenta del equipo para recibir los avisos del equipo
  const { data: eq } = await admin.auth.admin.createUser({ email: CORREOS[4], password: PASS, email_confirm: true, user_metadata: { full_name: 'Equipo Prueba', codigo_invitacion: codCliente2 } });
  const equipoId = eq.user!.id;
  await admin.from('profiles').update({ is_admin: true }).eq('id', equipoId);

  // -------------------------------------------------------------------------
  console.log('\nPIN de inicio y de cierre');
  const a = await nueva(1.5);
  let s = await seguimiento(a);
  check(/^\d{4}$/.test(s.pin) && s.pin_bloqueado === false, 'Al confirmar, Mariana ve un PIN de inicio de 4 dígitos', s.pin);
  const pinInicio = s.pin;
  r = await rogelio.rpc('transition_request', { p_request_id: a, p_to: 'in_progress' });
  check(r.error?.message.includes('PIN'), 'Rogelio no puede iniciar sin el PIN', r.error?.message);
  check(!(await rogelio.from('pines_trabajo').select('pin_inicio')).data?.length, 'Rogelio no puede leer los PIN de la base');
  const malo = pinInicio === '0000' ? '1111' : '0000';
  r = await rogelio.rpc('iniciar_trabajo', { p_request_id: a, p_pin: malo });
  check(r.data?.ok === false && r.data.motivo === 'pin_incorrecto' && r.data.intentos_restantes === 4, 'PIN equivocado: quedan 4 intentos', r.data);
  r = await rogelio.rpc('iniciar_trabajo', { p_request_id: a, p_pin: pinInicio });
  check(r.data?.ok === true, 'Con el PIN de Mariana, Rogelio inicia', r.data ?? r.error);
  s = await seguimiento(a);
  check(s.status === 'in_progress' && /^\d{4}$/.test(s.pin) && s.pin !== pinInicio, 'Ahora Mariana ve el PIN de cierre (distinto)', s.pin);
  check(s.eventos.at(-1).note === 'con PIN', 'El historial dice que inició "con PIN"');
  r = await mariana.rpc('registrar_pago', { p_request_id: a, p_monto: 450, p_forma: 'cash' });
  check(r.error?.message.includes('terminado'), 'No se registra el pago antes de terminar', r.error?.message);
  r = await rogelio.rpc('terminar_trabajo', { p_request_id: a, p_pin: s.pin });
  check(r.data?.ok === true && (await seguimiento(a)).status === 'completed', 'Con el PIN de cierre, Rogelio termina el trabajo', r.data ?? r.error);
  let av = await avisosDe(marianaId, inicio);
  check(av.some((x) => x.titulo === 'Rogelio empezó el trabajo') && av.some((x) => x.titulo === 'Trabajo terminado · págale a Rogelio $450'), 'Mariana recibe "empezó" y "Trabajo terminado · págale a Rogelio $450"', av.map((x) => x.titulo));

  console.log('\nPago registrado');
  r = await mariana.rpc('registrar_pago', { p_request_id: a, p_monto: 500, p_forma: 'transfer' });
  check(!r.error, 'Mariana registra que pagó $500 por transferencia', r.error?.message);
  r = await rogelio.rpc('estado_trabajo', { p_request_id: a });
  check(r.data?.pago_forma === 'transfer' && Number(r.data.final_price_mxn) === 500 && r.data.pago_registrado_at, 'Rogelio ve el pago registrado', r.data);
  av = await avisosDe(rogelioId, inicio);
  check(av.some((x) => x.titulo === 'Mariana G. registró su pago' && x.cuerpo.includes('$500') && x.cuerpo.includes('transferencia')), 'Rogelio recibe el aviso "registró su pago · $500 · transferencia"');
  r = await rogelio.rpc('registrar_pago', { p_request_id: a, p_monto: 1, p_forma: 'cash' });
  check(r.error, 'Rogelio no puede registrar el pago por ella');
  r = await mariana.rpc('calificar_solicitud', { p_request_id: a, p_rating: 5 });
  check(!r.error, 'Después, Mariana califica como siempre', r.error?.message);

  console.log('\nPIN bloqueado y respaldo del cliente');
  const b = await nueva(26);
  for (let i = 0; i < 5; i++) r = await rogelio.rpc('iniciar_trabajo', { p_request_id: b, p_pin: 'x' + i });
  check(r.data?.motivo === 'bloqueado', 'Al quinto intento se bloquea', r.data);
  r = await rogelio.rpc('iniciar_trabajo', { p_request_id: b, p_pin: (await seguimiento(b)).pin });
  check(r.data?.motivo === 'bloqueado', 'Bloqueado, ni con el PIN correcto', r.data);
  check((await seguimiento(b)).pin_bloqueado === true, 'Mariana ve que se bloqueó');
  av = await avisosDe(marianaId, inicio);
  check(av.some((x) => x.titulo === 'Se bloqueó el PIN de tu cita'), 'Mariana recibe el aviso del bloqueo');
  check((await avisosDe(equipoId, inicio)).some((x) => x.titulo === 'Equipo · PIN bloqueado'), 'El equipo también');
  r = await mariana.rpc('transition_request', { p_request_id: b, p_to: 'in_progress' });
  check(!r.error, 'Mariana marca ella misma que Rogelio ya llegó', r.error?.message);
  check((await avisosDe(rogelioId, inicio)).some((x) => x.titulo === 'Mariana G. marcó que ya llegaste'), 'Rogelio recibe "marcó que ya llegaste"');
  r = await mariana.rpc('transition_request', { p_request_id: b, p_to: 'completed' });
  check(!r.error && (await seguimiento(b)).eventos.at(-1).note === 'lo marcó el cliente', 'Y que ya terminó (queda como "lo marcó el cliente")', r.error?.message);

  console.log('\nEl prestador cancela una cita confirmada');
  const c = await nueva(30);
  r = await rogelio.rpc('transition_request', { p_request_id: c, p_to: 'cancelled', p_cancel_reason: 'schedule', p_note: 'Se me ponchó la camioneta' });
  check(!r.error, 'Rogelio cancela con motivo y mensaje', r.error?.message);
  av = await avisosDe(marianaId, inicio);
  check(av.some((x) => x.titulo === 'Rogelio canceló la cita' && x.cuerpo.includes('Se me ponchó la camioneta')), 'Mariana recibe el aviso con su mensaje');
  check((await avisosDe(equipoId, inicio)).some((x) => x.titulo === 'Equipo · Un prestador canceló una cita'), 'El equipo se entera (cuenta para evaluar la beta)');

  console.log('\nRecordatorio y cierre por el equipo');
  r = await admin.rpc('enviar_recordatorios');
  check(!r.error, 'Corre la revisión de recordatorios', r.error?.message);
  const d = await nueva(1);
  await admin.rpc('enviar_recordatorios');
  av = await avisosDe(marianaId, inicio);
  check(av.some((x) => x.titulo.startsWith('Tu cita es a las') && x.datos.requestId === d), 'Mariana recibe el recordatorio ~2 h antes de su cita');
  check((await avisosDe(rogelioId, inicio)).some((x) => x.titulo.startsWith('Cita a las') && x.datos.requestId === d), 'Rogelio también');
  await admin.rpc('enviar_recordatorios');
  check((await avisosDe(marianaId, inicio)).filter((x) => x.titulo.startsWith('Tu cita es a las') && x.datos.requestId === d).length === 1, 'El recordatorio llega una sola vez');
  r = await mariana.rpc('cerrar_trabajo_equipo', { p_request_id: d, p_estado: 'completed', p_nota: 'x' });
  check(r.error, 'Mariana no puede cerrar como equipo');
  r = await admin.rpc('cerrar_trabajo_equipo', { p_request_id: d, p_estado: 'completed', p_nota: 'Confirmado por WhatsApp con los dos' });
  check(!r.error && (await seguimiento(d)).status === 'completed', 'El equipo cierra el trabajo con una nota', r.error?.message);
  check((await seguimiento(d)).eventos.at(-1).note.startsWith('Equipo (service_role): Confirmado'), 'Queda en el historial quién y por qué');

  console.log('\nReportar');
  r = await mariana.rpc('reportar', { p_target: rogelioId, p_request_id: a, p_motivo: 'cobro_distinto', p_detalle: `${MARCA} · cobró 500 y eran 450` });
  check(!r.error && r.data, 'Mariana reporta a Rogelio desde el chat', r.error?.message);
  r = await mariana.rpc('reportar', { p_target: rogelioId, p_motivo: 'otro' });
  check(r.error?.message.includes('Cuéntanos'), '"Otro" pide contar qué pasó', r.error?.message);
  r = await mariana.rpc('reportar', { p_target: rogelioId, p_request_id: c.replace(/.$/, '0'), p_motivo: 'fraude' });
  check(r.error, 'No se reporta con una solicitud ajena o inventada');
  check((await avisosDe(equipoId, inicio)).some((x) => x.titulo === 'Equipo · Reporte nuevo' && x.cuerpo.includes('cobró distinto')), 'El equipo recibe "Reporte nuevo"');
  const { data: abiertos } = await admin.from('reportes_abiertos').select('motivo, reportado').eq('request_id', a);
  check(abiertos?.[0]?.motivo === 'cobro_distinto', 'Y lo ve en "reportes_abiertos"');
  check(!(await rogelio.from('reports').select('id').eq('target_user_id', rogelioId)).data?.length, 'Rogelio no puede ver quién lo reportó');

  console.log('\nContraseña temporal (recuperación por WhatsApp)');
  r = await admin.rpc('restablecer_contrasena_equipo', { p_correo: CORREOS[0].toUpperCase() });
  check(!r.error && /^Oficio-[A-Z0-9]{6}-\d{2}$/.test(r.data), 'El equipo genera una contraseña temporal', r.error?.message ?? r.data);
  const temporal = r.data as string;
  const tmp = nuevoCliente();
  r = await tmp.auth.signInWithPassword({ email: CORREOS[0], password: temporal });
  check(!r.error && r.data.user.app_metadata.cambiar_contrasena === true, 'Bety entra con ella y la app sabe que debe crear una nueva', r.error?.message);
  r = await tmp.auth.updateUser({ password: 'Nueva2027!' });
  await tmp.rpc('ya_cambie_contrasena');
  const { data: u } = await admin.auth.admin.getUserById(betyId);
  check(!r.error && !u.user?.app_metadata.cambiar_contrasena, 'Al guardar la nueva, se quita la marca', r.error?.message);
  r = await mariana.rpc('restablecer_contrasena_equipo', { p_correo: 'rogelio@demo.mx' });
  check(r.error, 'Una clienta no puede restablecer contraseñas de otros');

  // -------------------------------------------------------------------------
  console.log('\nNotificaciones desde la base (pg_net → Expo de mentira)');
  await admin.from('push_tokens').insert([
    { token: 'ExponentPushToken[prueba-6-bety]', user_id: betyId, platform: 'android' },
    { token: 'ExponentPushToken[prueba-6-muerto]', user_id: betyId, platform: 'ios' },
  ]);
  await admin.from('avisos').insert({ user_id: betyId, titulo: 'Prueba del Sprint 6', cuerpo: 'Aviso mandado desde la base', datos: { ir: 'solicitud' } });
  await admin.from('app_config').update({ push_desde_base: true, expo_push_url: `http://host.docker.internal:${puertoExpo}/` }).eq('id', true);
  r = await admin.rpc('enviar_avisos_desde_base');
  if (r.error) aviso(`No se pudo llamar enviar_avisos_desde_base: ${r.error.message}`);
  // pg_net manda la petición al terminar la transacción; el cron de cada 30 s también puede tomarla
  for (let i = 0; i < 45 && !expo.peticiones.some((p) => p.some((m: any) => m.title === 'Prueba del Sprint 6')); i++) await esperar(1000);
  const llego = expo.peticiones.flat().find((m: any) => m.title === 'Prueba del Sprint 6');
  if (!llego) {
    aviso('Docker no alcanzó tu computadora (host.docker.internal) o pg_net no está disponible: se salta esta parte. En la nube no hace falta.');
  } else {
    check(llego.body === 'Aviso mandado desde la base' && llego.data.ir === 'solicitud' && llego.sound === 'default', 'Expo recibe el aviso con título, cuerpo y datos (como lo mandaba la API)');
    await esperar(1500);
    await admin.rpc('revisar_envios_push');
    const { data: tokens } = await admin.from('push_tokens').select('token').eq('user_id', betyId);
    check(tokens?.length === 1 && tokens[0].token.includes('bety'), 'El teléfono que Expo ya no reconoce (DeviceNotRegistered) se olvida', tokens);
    const { data: enviado } = await admin.from('avisos').select('enviado_at').eq('user_id', betyId).eq('titulo', 'Prueba del Sprint 6').single();
    check(!!enviado?.enviado_at, 'El aviso queda marcado como enviado');
  }

  console.log('\nTodo en orden: la beta funciona como la diseñamos.\n');
} finally {
  const { id: _id, updated_at: _u, ...antes } = configAntes as any;
  await admin.from('app_config').update(antes).eq('id', true);
  sExpo.close();
  await limpiar().catch((e) => console.warn('No se pudo limpiar todo:', e));
}
