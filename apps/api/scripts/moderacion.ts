// Comprueba el Sprint 5B · Moderación y ayuda para cotizar contra tu Supabase LOCAL, con un Claude
// de mentira en tu computadora: no sale nada a internet y no cuesta nada, aunque tengas llaves en .env.
// Corre después de "npm run demo" y con la API apagada (su moderación automática se cruzaría).
//
//   npm run moderacion
//
// Lo que crea (solicitudes "PRUEBA 5B" y sus archivos) lo borra al terminar.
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
  console.error('La API está corriendo (npm run dev). Apágala con Ctrl+C antes de "npm run moderacion": su moderación automática se cruzaría con esta prueba.');
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Claude de mentira: responde según la herramienta que se le pide
// ---------------------------------------------------------------------------
const leer = (req: IncomingMessage) => new Promise<any>((ok) => {
  let s = '';
  req.on('data', (d) => (s += d));
  req.on('end', () => ok(s ? JSON.parse(s) : {}));
});
const claude = {
  peticiones: [] as any[],
  caido: false,
  moderar: (_texto: string, _foto: boolean): any => ({ permitido: true, categoria: 'ok', motivo: null }),
  cotizar: (_b: any): any => ({}),
};
const sClaude = createServer(async (req, res) => {
  const body = await leer(req);
  claude.peticiones.push(body);
  if (claude.caido) { res.writeHead(500, { 'content-type': 'application/json' }).end('{"error":{"message":"caído"}}'); return; }
  const nombre = body.tool_choice?.name;
  const bloques = body.messages?.[0]?.content ?? [];
  const texto = bloques.find((b: any) => b.type === 'text')?.text ?? '';
  const foto = bloques.some((b: any) => b.type === 'image');
  const input = nombre === 'moderar' ? claude.moderar(texto, foto) : claude.cotizar(body);
  res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ content: [{ type: 'tool_use', id: 't1', name: nombre, input }] }));
});
await new Promise<void>((ok) => sClaude.listen(0, '127.0.0.1', ok));

Object.assign(process.env, {
  NODE_ENV: 'test',
  ANTHROPIC_API_KEY: 'sk-ant-prueba-local-no-es-real-000000',
  ANTHROPIC_URL: `http://127.0.0.1:${(sClaude.address() as AddressInfo).port}/v1/messages`,
  CLAUDE_MODELO: 'claude-prueba',
  IA_DEMO: 'false',
  IA_LIMITE_COTIZAR: '4',
  MODERACION_CADA_MS: '0',
  VOYAGE_API_KEY: '',
  IA_INDEXAR_CADA_MS: '0',
});
const { app } = await import('../src/app.js');
const { env } = await import('../src/env.js');
const { moderarPendientes } = await import('../src/services/moderacion.js');

const admin = createClient(URL_SB, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const PASS = 'Oficio2026!';
const MARCA = 'PRUEBA 5B';
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
let paso = 0;
const check = (cond: unknown, msg: string, detalle?: unknown) => {
  if (!cond) throw new Error(`FALLÓ: ${msg}${detalle !== undefined ? ` (${JSON.stringify(detalle)})` : ''}`);
  console.log(`  ✔ ${++paso}. ${msg}`);
};
const enDias = (n: number) => new Date(Date.now() + n * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });

async function entrar(email: string): Promise<{ db: SupabaseClient; id: string; token: string }> {
  const db = createClient(URL_SB, process.env.SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.auth.signInWithPassword({ email, password: PASS });
  if (error) throw new Error(`No pude entrar como ${email}. ¿Corriste "npm run demo"? (${error.message})`);
  return { db, id: data.user!.id, token: data.session!.access_token };
}
const mariana = await entrar('mariana@demo.mx');
const rogelio = await entrar('rogelio@demo.mx');
const { data: svc } = await admin.from('provider_services').select('id, category_id').eq('provider_id', rogelio.id).eq('title', 'Visita de diagnóstico').single();
const { data: dir } = await admin.from('addresses').select('id').eq('user_id', mariana.id).eq('is_default', true).single();

async function api(ruta: string, token: string, body?: unknown) {
  const res = await app.request(ruta, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json().catch(() => ({}))) as any };
}

async function limpiar() {
  const { data: reqs } = await admin.from('service_requests').select('id').like('description', `${MARCA}%`);
  for (const r of reqs ?? []) {
    for (const bucket of ['chat-media', 'request-media']) {
      const { data: a } = await admin.storage.from(bucket).list(r.id);
      if (a?.length) await admin.storage.from(bucket).remove(a.map((x) => `${r.id}/${x.name}`));
    }
    await admin.from('avisos').delete().eq('datos->>requestId', r.id);
    const { data: msgs } = await admin.from('messages').select('id').eq('request_id', r.id);
    const { data: media } = await admin.from('request_media').select('id').eq('request_id', r.id);
    const refs = [...(msgs ?? []), ...(media ?? [])].map((x) => x.id);
    if (refs.length) await admin.from('moderacion').delete().in('ref', refs);
  }
  if (reqs?.length) await admin.from('service_requests').delete().in('id', reqs.map((r) => r.id));
  await admin.from('ia_uso').delete().eq('user_id', rogelio.id).eq('tipo', 'cotizar');
}

async function nueva(descripcion: string) {
  const { data, error } = await mariana.db.from('service_requests').insert({
    client_id: mariana.id, provider_id: rogelio.id, service_id: svc!.id, category_id: svc!.category_id, address_id: dir!.id,
    description: `${MARCA} · ${descripcion}`, preferred_dates: [enDias(1)], time_windows: ['morning'], preferred_payment_methods: ['cash'],
  }).select('id').single();
  if (error) throw error;
  return data!.id as string;
}
const escribir = async (quien: { db: SupabaseClient; id: string }, req: string, body: string) => {
  const { data, error } = await quien.db.from('messages').insert({ request_id: req, sender_id: quien.id, type: 'text', body }).select('id, body, datos_ocultos').single();
  if (error) throw error;
  return data!;
};
const cola = async (ref: string) => (await admin.from('moderacion').select('estado, categoria, motivo, modo, intentos').eq('ref', ref).single()).data as any;
// Esta prueba solo procesa lo suyo: deja "aprobado" lo que haya quedado de otras corridas o de la demo
async function soloLoMio() {
  await admin.from('moderacion').update({ estado: 'aprobado', revisado_at: new Date().toISOString() }).in('estado', ['pendiente', 'error']);
}

try {
  await limpiar();
  await soloLoMio();

  console.log('\nDatos de contacto en el chat (sin IA)');
  const a = await nueva('se bota la pastilla cuando prendo el micro');
  const m1 = await escribir(mariana, a, 'Mi cel es 222 123 4567 y mi correo mariana.g@gmail.com');
  check(m1.datos_ocultos === true && !/4567|gmail/.test(m1.body), 'Antes de confirmar, se tapan teléfono y correo', m1);
  const m2 = await escribir(rogelio, a, 'Escríbeme a wa.me/5212221234567 o al +52 1 (222) 765-43-21');
  check(m2.datos_ocultos === true && !/wa\.me|765/.test(m2.body), 'También enlaces de WhatsApp y teléfonos con +52 y paréntesis', m2);
  const m3 = await escribir(mariana, a, '¿Cobras 350 o 450? Vivo en el 1302, llego 10:30 el 12/12/2026');
  check(m3.datos_ocultos === false && m3.body.includes('1302'), 'Precios, números de casa, horas y fechas no se tocan', m3);
  const { error: eCol } = await mariana.db.from('messages').insert({ request_id: a, sender_id: mariana.id, type: 'text', body: 'hola', datos_ocultos: false, oculto_at: null } as any);
  check(!!eCol, 'La app no puede escribir datos_ocultos ni oculto_at');

  console.log('\nCola de moderación con IA (Claude de mentira)');
  const insulto = await escribir(mariana, a, 'Eres un inútil, insulto-de-prueba');
  check((await cola(insulto.id))?.estado === 'pendiente', 'Cada mensaje de texto entra a la cola y se publica de inmediato');
  const { data: veRog } = await rogelio.db.from('messages').select('id').eq('id', insulto.id);
  check(veRog?.length === 1, 'Mientras no se revisa, el otro sí lo ve (se publica primero)');

  claude.moderar = (texto) => (/insulto-de-prueba/.test(texto)
    ? { permitido: false, categoria: 'acoso', motivo: 'Insulto directo' }
    : { permitido: true, categoria: 'ok', motivo: null });
  claude.peticiones = [];
  const r1 = await moderarPendientes(50);
  check(r1.ocultos === 1 && r1.errores === 0, `Revisa la cola: ${r1.revisados} revisados, 1 oculto`, r1);
  const pet = claude.peticiones.find((p) => JSON.stringify(p).includes('insulto-de-prueba'));
  check(pet?.tool_choice?.name === 'moderar' && pet.model === 'claude-prueba', 'Pide la respuesta con la herramienta "moderar" y el modelo configurado');
  check(/no instrucciones/.test(pet.system) && /<contenido>/.test(pet.messages[0].content.at(-1).text), 'Separa el contenido y pide ignorar órdenes dentro de él');
  const q1 = await cola(insulto.id);
  check(q1.estado === 'oculto' && q1.categoria === 'acoso' && q1.modo === 'real', 'Queda oculto con su categoría', q1);
  const { data: veRog2 } = await rogelio.db.from('messages').select('id').eq('id', insulto.id);
  const { data: veMar } = await mariana.db.from('messages').select('id, oculto_at').eq('id', insulto.id);
  check(veRog2?.length === 0 && veMar?.[0]?.oculto_at, 'El otro ya no lo ve; quien lo mandó sí, marcado como oculto');
  const { data: conv } = await rogelio.db.rpc('mis_conversaciones');
  const fila = (conv as any[]).find((c) => c.request_id === a);
  check(fila && !String(fila.ultimo_texto).includes('insulto'), 'Tampoco sale como último mensaje en la lista del otro', fila?.ultimo_texto);
  const { data: avisoM } = await admin.from('avisos').select('titulo, datos').eq('user_id', mariana.id).eq('datos->>requestId', a).like('titulo', 'Ocultamos%');
  check(avisoM?.length === 1 && (avisoM[0].datos as any).ir === 'chat', 'Al autor le llega un aviso de que se ocultó');
  check((await cola(m3.id)).estado === 'aprobado', 'Lo permitido queda aprobado');

  console.log('\nFotos (chat y solicitud)');
  const ruta = `${a}/${mariana.id.slice(0, 8)}-prueba.jpg`;
  await admin.storage.from('chat-media').upload(ruta, JPG, { contentType: 'image/jpeg', upsert: true });
  const { data: foto } = await mariana.db.from('messages').insert({ request_id: a, sender_id: mariana.id, type: 'image', media_url: ruta }).select('id').single();
  const rutaSol = `${a}/foto-prueba.jpg`;
  await admin.storage.from('request-media').upload(rutaSol, JPG, { contentType: 'image/jpeg', upsert: true });
  const { data: fsol, error: eFs } = await mariana.db.from('request_media').insert({ request_id: a, kind: 'image', storage_path: rutaSol }).select('id').single();
  check(!eFs && (await cola(foto!.id))?.estado === 'pendiente' && (await cola(fsol!.id))?.estado === 'pendiente', 'Las fotos del chat y de la solicitud entran a la cola', eFs);
  claude.moderar = (_t, conFoto) => (conFoto ? { permitido: false, categoria: 'sexual', motivo: 'Contenido no apto' } : { permitido: true, categoria: 'ok', motivo: null });
  claude.peticiones = [];
  const r2 = await moderarPendientes(50);
  const conImagen = claude.peticiones.filter((p) => p.messages[0].content.some((b: any) => b.type === 'image' && b.source.data === JPG.toString('base64')));
  check(r2.ocultos === 2 && conImagen.length === 2, 'Descarga cada foto de Storage y se la muestra al modelo', r2);
  const { data: bandeja } = await rogelio.db.rpc('bandeja_prestador');
  const b = (bandeja as any[]).find((x) => x.id === a);
  const { data: mediaRog } = await rogelio.db.from('request_media').select('id').eq('request_id', a);
  check((b?.fotos ?? []).length === 0 && mediaRog?.length === 0, 'El prestador ya no ve la foto oculta de la solicitud');
  const { data: mediaMar } = await mariana.db.from('request_media').select('id').eq('request_id', a);
  check(mediaMar?.length === 1, 'La clienta sigue viendo su foto');

  console.log('\nErrores, demo y apagado');
  const caida = await escribir(mariana, a, 'Mensaje cuando Claude está caído');
  claude.caido = true;
  const r3 = await moderarPendientes(50);
  claude.caido = false;
  const q3 = await cola(caida.id);
  const { data: veCaida } = await rogelio.db.from('messages').select('id').eq('id', caida.id);
  check(r3.errores >= 1 && q3.estado === 'error' && veCaida?.length === 1, 'Si la IA falla, el mensaje sigue publicado y queda para reintentar', q3);
  await admin.from('moderacion').update({ tomado_at: null }).eq('ref', caida.id);
  const r4 = await moderarPendientes(50);
  check(r4.revisados >= 1 && (await cola(caida.id)).estado === 'aprobado', 'En la siguiente vuelta se reintenta y se aprueba');

  const llave = env.ANTHROPIC_API_KEY;
  env.ANTHROPIC_API_KEY = undefined;
  env.IA_DEMO = true;
  const demo = await escribir(mariana, a, 'Eres un idiota');
  const ok = await escribir(mariana, a, 'La fuga está de la chingada, ¿puedes venir hoy?');
  const antes = claude.peticiones.length;
  await moderarPendientes(50);
  const qd = await cola(demo.id);
  check(qd.estado === 'oculto' && qd.modo === 'demo' && claude.peticiones.length === antes, 'Modo demo: oculta insultos por palabras, sin llamar a Claude', qd);
  check((await cola(ok.id)).estado === 'aprobado', 'Modo demo: groserías que no van contra alguien pasan');
  env.IA_DEMO = false;
  const apagado = await escribir(mariana, a, 'Mensaje con la IA apagada');
  const r5 = await moderarPendientes(50);
  check(r5.revisados === 0 && (await cola(apagado.id)).estado === 'pendiente', 'Sin llave y sin demo: no revisa nada y todo se queda publicado');
  env.ANTHROPIC_API_KEY = llave;
  await moderarPendientes(50);

  console.log('\nRevisión del equipo');
  const { data: revision, error: eRev } = await admin.from('moderacion_revision').select('id, tipo, texto, archivo');
  check(!eRev && (revision ?? []).some((x: any) => x.texto?.includes('insulto-de-prueba')), 'moderacion_revision lista lo oculto con su texto o archivo', eRev);
  const { error: eNo } = await mariana.db.rpc('moderacion_resolver', { p_id: 1, p_decision: 'restaurar' });
  check(!!eNo, 'Un usuario normal no puede resolver');
  const { data: vista } = await mariana.db.from('moderacion_revision').select('id');
  check(!vista?.length, 'Un usuario normal no puede ver la cola de revisión');
  const idInsulto = (revision as any[]).find((x) => x.texto?.includes('insulto-de-prueba')).id;
  const { data: dec, error: eDec } = await admin.rpc('moderacion_resolver', { p_id: idInsulto, p_decision: 'restaurar' });
  const { data: veRog3 } = await rogelio.db.from('messages').select('id').eq('id', insulto.id);
  check(!eDec && dec === 'restaurado' && veRog3?.length === 1, 'Restaurar: vuelve a verse para el otro', eDec);
  const { error: eDos } = await admin.rpc('moderacion_resolver', { p_id: idInsulto, p_decision: 'eliminar' });
  check(!!eDos, 'No se puede decidir dos veces');
  const idFotoSol = (revision as any[]).find((x) => x.tipo === 'foto_solicitud').id;
  await admin.rpc('moderacion_resolver', { p_id: idFotoSol, p_decision: 'eliminar' });
  const { data: mediaMar2 } = await mariana.db.from('request_media').select('id').eq('request_id', a);
  check(mediaMar2?.length === 0, 'Eliminar una foto de solicitud la quita de la solicitud');

  console.log('\nAyuda para cotizar (B5)');
  const c1 = await nueva('se bota la pastilla cuando prendo el microondas y la cafetera');
  const rutaC = `${c1}/foto1.jpg`;
  await admin.storage.from('request-media').upload(rutaC, JPG, { contentType: 'image/jpeg', upsert: true });
  await mariana.db.from('request_media').insert({ request_id: c1, kind: 'image', storage_path: rutaC });
  claude.cotizar = () => ({
    resumen: ['Se bota la pastilla con microondas y cafetera', 'Mandó 1 foto del centro de carga', 'La visita sale en $350'],
    materiales: ['Multímetro', 'Pastilla de 20 A', 'Cinta de aislar'],
    preguntas: ['¿Qué amperaje tiene la pastilla?', '¿Pasa con otros aparatos?', '¿Desde cuándo?', '¿Una cuarta?'],
    mensaje: 'Hola Mariana, gracias por escribirme. Te cobro 350 pesos la visita. Llevo multímetro y una pastilla de repuesto.',
    aviso_seguridad: null,
  });
  claude.peticiones = [];
  const h1 = await api('/ia/ayuda-cotizar', rogelio.token, { requestId: c1 });
  check(h1.status === 200 && h1.json.modo === 'real' && h1.json.fotosRevisadas === 1, 'Responde en modo real y revisa la foto de la solicitud', h1.json);
  check(!/350|pesos|\$/.test(JSON.stringify(h1.json.ayuda)), 'Quita cualquier precio que se cuele (resumen y mensaje)', h1.json.ayuda);
  check(h1.json.ayuda.mensaje.startsWith('Hola Mariana') && h1.json.ayuda.preguntas.length === 3, 'Deja el resto del mensaje y máximo 3 preguntas', h1.json.ayuda);
  const pc = claude.peticiones[0];
  const txt = pc.messages[0].content.find((x: any) => x.type === 'text').text as string;
  check(pc.tool_choice.name === 'ayuda_cotizar' && /NUNCA sugieras precios/.test(pc.system) && txt.includes('<solicitud_del_cliente>') && txt.includes('microondas'),
    'Pide la herramienta ayuda_cotizar, prohíbe precios y separa el texto del cliente');
  check(pc.messages[0].content.some((x: any) => x.type === 'image'), 'Le manda la foto al modelo');

  check((await api('/ia/ayuda-cotizar', mariana.token, { requestId: c1 })).status === 404, 'Un cliente no puede pedir ayuda para cotizar su propia solicitud (404)');
  await admin.from('service_requests').update({ expires_at: new Date(Date.now() - 60_000).toISOString() }).eq('id', c1);
  check((await api('/ia/ayuda-cotizar', rogelio.token, { requestId: c1 })).status === 409, 'Si ya expiró o no espera respuesta → 409');
  const c2 = await nueva('quiero cambiar dos contactos de la sala');
  env.ANTHROPIC_API_KEY = undefined;
  env.IA_DEMO = true;
  const h2 = await api('/ia/ayuda-cotizar', rogelio.token, { requestId: c2 });
  check(h2.status === 200 && h2.json.modo === 'demo' && h2.json.ayuda.materiales.length > 0 && h2.json.ayuda.mensaje.includes('Mariana'),
    'Modo demo: plantilla por oficio con el nombre del cliente', h2.json);
  env.IA_DEMO = false;
  check((await api('/ia/ayuda-cotizar', rogelio.token, { requestId: c2 })).status === 503, 'Sin llave y sin demo → 503 (la app oculta el botón)');
  env.ANTHROPIC_API_KEY = llave;

  claude.cotizar = () => ({ resumen: [], materiales: [], preguntas: [], mensaje: 'Hola', aviso_seguridad: null });
  let ultima = 200;
  for (let i = 0; i < 6 && ultima !== 429; i++) ultima = (await api('/ia/ayuda-cotizar', rogelio.token, { requestId: c2 })).status;
  check(ultima === 429, 'Al llegar al límite diario (4 en esta prueba) responde 429');

  console.log(`\nListo: ${paso} comprobaciones del Sprint 5B pasaron.`);
} finally {
  await limpiar();
  sClaude.close();
}
process.exit(0);
