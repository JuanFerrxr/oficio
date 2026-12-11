# 14 · Moderación y ayuda para cotizar

Segunda parte del Sprint 5 (5B). Lo que se publica en Oficio (mensajes, fotos y reseñas) se revisa con IA y lo que no sigue las reglas se oculta; los teléfonos y correos del chat se tapan hasta que el cliente confirma. Del lado del prestador, **Ayuda para cotizar** le prepara la respuesta a una solicitud nueva.

[← IA: búsqueda y asistente](13-ia-busqueda-y-asistente.md) · [Inicio](README.md)

---

## En corto

| Para | Usa |
|---|---|
| Verlo sin pagar nada | `IA_DEMO=true` en `apps\api\.env` y la API corriendo (`npm run dev`). La moderación oculta insultos por palabras y la ayuda para cotizar responde plantillas, con la etiqueta "Modo demo" |
| De verdad | La misma llave de Claude del 5A (`ANTHROPIC_API_KEY`). No hay llaves nuevas |
| Revisar lo que la IA ocultó | Supabase Studio → SQL Editor → `select * from moderacion_revision;` ([abajo](#revisar-lo-oculto)) |
| Comprobar todo de un jalón | `npm run moderacion` en `apps\api`, con la API apagada (39 comprobaciones, con un Claude de mentira: no gasta nada) |

**Los teléfonos y correos se tapan siempre**, con o sin IA: es una regla de la base.

## Qué ve la gente

| Dónde | Qué cambia |
|---|---|
| **Chat** antes de confirmar | Si alguien escribe un teléfono, correo o enlace de WhatsApp/Telegram, mientras escribe ve *Ocultaremos teléfonos y correos: se comparten cuando el cliente confirma la cita*. El mensaje se publica con el dato tapado (`••••`) y una nota debajo. Con la cita confirmada ya no se tapa nada |
| **Chat** | Un mensaje o foto que la IA oculta desaparece para el otro. Quien lo mandó lo sigue viendo, atenuado, con *Oculto mientras lo revisamos · solo tú lo ves*, y le llega un aviso |
| **Reseñas** (A5.1, B7) | Si la IA oculta un comentario o una foto, las **estrellas siguen contando**; los demás ven *Parte de esta reseña está en revisión* y el autor ve su comentario con *Oculto para los demás mientras lo revisamos* |
| **Fotos de la solicitud** | Si una se oculta, el prestador ya no la ve; el cliente sí |
| **B5 Responder y cotizar** | Recuadro **Ayuda para cotizar → Preparar mi respuesta**: lo que pide el cliente (resumen), qué quizá debe llevar, hasta 3 preguntas (tocar una la agrega al mensaje) y un **mensaje sugerido** (**Usar este mensaje** lo pone en el campo de abajo). Si hay riesgo, un aviso de seguridad |

**La IA nunca pone precio.** Si el modelo menciona uno, la API quita esa frase antes de mandarla a la app. Nada se aplica solo: el prestador decide qué usar.

## Cómo funciona por dentro

```
Datos de contacto   App ──► messages (insert) ──► disparador: tapa teléfono/correo si la cita no está confirmada

Moderación          messages · reviews · review_media · request_media (insert)
                      └──► cola "moderacion" (pendiente) ── la cosa ya está publicada
                    API cada 5 s ──► moderacion_pendientes() ──► Claude (o demo) ──► moderacion_resultado()
                      └──► si no está permitido: se oculta, aviso al autor, queda en moderacion_revision

Ayuda para cotizar  App ──► API /ia/ayuda-cotizar ──► bandeja_prestador() + fotos de Storage ──► Claude ──► API quita precios ──► App
```

- **Se publica primero y se oculta si falla.** Nadie espera a la IA para mandar un mensaje. La revisión tarda unos segundos (`MODERACION_CADA_MS`, 5000 por defecto). En Cloud Run, que se apaga, la dispara Cloud Scheduler con `POST /jobs/moderar`.
- **Qué se revisa:** mensajes de texto, fotos del chat, fotos de la solicitud, comentarios y fotos de reseñas. Notas de voz y videos no (Claude no los ve).
- **Qué no está permitido:** acoso o amenazas, odio o discriminación, contenido sexual, violencia, estafas (pedir contraseñas o datos bancarios) y spam. Las quejas y reseñas negativas honestas **sí** están permitidas, igual que las groserías que no van contra alguien. Si la IA duda, permite.
- **A Claude se le pregunta con una herramienta** (`moderar`, con esquema fijo) y la API valida la respuesta. Si responde algo raro, se permite: nunca se oculta por un error.
- **Si la IA falla**, el contenido sigue publicado y se reintenta hasta 3 veces (estado `error`).
- **Datos de contacto:** la base los tapa al guardar el mensaje (`ocultar_datos_contacto`). No se guarda el texto original. No tapa precios, horas, fechas ni números de casa (menos de 10 dígitos).
- **Ayuda para cotizar** solo la puede pedir el prestador de esa solicitud y solo mientras espera respuesta. Lee la solicitud con `bandeja_prestador()` (con la sesión del prestador) y hasta 3 fotos de Storage. Límite: 30 por prestador cada 24 h (`IA_LIMITE_COTIZAR`).

## Revisar lo oculto

En Supabase Studio (local: http://127.0.0.1:54323) → **SQL Editor**:

```sql
-- Lo que la IA ocultó y nadie ha revisado (texto o ruta del archivo, categoría y motivo)
select * from moderacion_revision;

-- Era un error: vuelve a verse
select moderacion_resolver(12, 'restaurar');

-- Se queda fuera: el mensaje sigue oculto; el comentario de la reseña se borra (las estrellas se quedan);
-- la foto de reseña o solicitud se quita
select moderacion_resolver(12, 'eliminar');
```

Para ver una foto, busca la ruta de la columna `archivo` en **Storage**. También puede resolver un perfil con `is_admin = true` desde la app, en el futuro (pantalla de revisión en el Sprint 6).

## Qué se guarda en la base

La migración `20270106000000_moderacion_cotizar.sql`:

| Cambio | Para qué |
|---|---|
| `messages.datos_ocultos` · `messages.oculto_at` | Se tapó un dato de contacto · la IA lo ocultó |
| `reviews.comentario_oculto_at` · `review_media.oculto_at` · `request_media.oculto_at` | Comentario o foto oculta |
| `ocultar_datos_contacto(texto)` y su disparador | Tapa teléfonos, correos y enlaces de WhatsApp/Telegram antes de confirmar |
| Tabla `moderacion` y sus disparadores | La cola. Solo la API y Studio la leen |
| `moderacion_pendientes` · `moderacion_resultado` · `moderacion_error` | Lo que usa la API (solo service role) |
| Vista `moderacion_revision` · `moderacion_resolver(id, decisión)` | La revisión del equipo |
| Políticas y funciones de lectura | Lo oculto solo lo ve su autor: chat, conversaciones, no leídos, reseñas, perfil y bandeja |

## Probar en tu computadora

```powershell
cd C:\dev\oficio
npx supabase db reset
npm run db:types
cd apps\api
npm run demo
npm run moderacion             # 39 comprobaciones, con la API apagada (no gasta nada)
npm run dev
```

## Lista para el iPhone

Con la API corriendo e `IA_DEMO=true`. Arranca Expo con `npx expo start --clear`. Usa dos sesiones (iPhone y la versión web, o dos teléfonos).

**Datos de contacto** (cliente `mariana@demo.mx`, con una solicitud pendiente con Rogelio)

- [ ] En el chat escribe "mi cel es 222 123 4567": antes de enviar aparece el aviso de que se ocultará
- [ ] Envíalo: se publica como "mi cel es ••••" con la nota debajo
- [ ] Escribe "¿cobras 350?": no se tapa nada
- [ ] Con la cita confirmada, un teléfono ya no se tapa

**Moderación** (modo demo)

- [ ] Mariana escribe "eres un idiota" → en unos segundos se atenúa con *Oculto mientras lo revisamos* y le llega un aviso
- [ ] Rogelio (`rogelio@demo.mx`) ya no lo ve, ni en la conversación ni como último mensaje
- [ ] En Studio, `select * from moderacion_revision;` lo muestra; `select moderacion_resolver(<id>, 'restaurar');` → Rogelio lo vuelve a ver

**Ayuda para cotizar** (prestador `rogelio@demo.mx`)

- [ ] Abre una solicitud nueva → **Aceptar y cotizar** → recuadro **Ayuda para cotizar** con "Modo demo"
- [ ] **Preparar mi respuesta** → resumen, materiales, preguntas y mensaje sugerido
- [ ] Toca una pregunta → se agrega al mensaje de abajo
- [ ] **Usar este mensaje** → el campo de mensaje lo muestra y lo puedes editar
- [ ] El precio sigue siendo el tuyo: la ayuda nunca lo cambia
- [ ] Apaga la API: el recuadro ya no aparece y cotizar funciona igual

En modo demo la moderación solo reconoce algunas palabras y no revisa fotos; la ayuda para cotizar usa plantillas por oficio. Con la llave de Claude, todo sale de verdad del texto y las fotos.

## Pendiente

- [ ] **Pantalla de revisión en la app** para un perfil `is_admin` (Sprint 6, junto con reportar usuarios).
- [ ] Borrar de Storage los archivos de fotos eliminadas (hoy se quita la fila; el archivo de una reseña sigue en el bucket público si alguien tiene el enlace).
- [ ] Aviso de privacidad y términos: mencionar la moderación con IA y el tapado de datos de contacto (Sprint 6).
- [ ] Revisar con datos reales de la beta qué tanto oculta la IA y ajustar las reglas del prompt.
