# 15 · Beta 1 (v1.0.0-beta.1)

Sprint 6. Todo lo que hace falta para que Oficio salga a una beta cerrada en Puebla **sin servidor propio y sin pagar nada**: la base vive en Supabase (plan gratis), la app de Android se instala con un APK y el iPhone usa la versión web.

[← Moderación y ayuda para cotizar](14-moderacion-y-ayuda-para-cotizar.md) · [Inicio](README.md)

---

## En corto

| Para | Usa |
|---|---|
| Ver lo nuevo en tu teléfono (local) | En `apps\mobile\.env` descomenta `EXPO_PUBLIC_MODO_BETA=true` y prende los interruptores en tu base local ([abajo](#probarlo-en-tu-computadora)) |
| Comprobar todo de un jalón | `npm run beta` en `apps\api`, con la API apagada |
| Lanzar la beta | Pasos 1 a 7 de esta página, en orden |
| Operar la beta día a día | [Tareas del equipo en Studio](#tareas-del-equipo-en-studio) |
| Ver cómo va | `select * from metricas_beta;` en Studio |

## Qué cambia

| Dónde | Qué ve la gente |
|---|---|
| **Registro** | Pide un **código de invitación** (`OFI-7KQ2MX`). Cada código es para una persona, de un solo tipo (cliente o prestador), de un solo uso y vence en 30 días. Correo y contraseña, **sin SMS ni código de correo**. El teléfono se guarda como dato. El cliente termina en 2 pasos |
| **Entrar** | Solo con correo y contraseña. "¿Olvidaste tu contraseña?" abre WhatsApp con el equipo |
| **Alta de prestador** | Sin selfie. INE y comprobante son **opcionales**. Al enviarla: "Te escribiremos por WhatsApp para agendar una videollamada" |
| **Cita confirmada (cliente)** | Tarjeta **Tu PIN de inicio** (4 dígitos). Se lo da al prestador cuando llega |
| **Trabajo en curso (cliente)** | Tarjeta **Tu PIN de cierre**. Se lo da cuando el trabajo está terminado |
| **Prestador** | **Iniciar trabajo** y **Terminar trabajo** piden el PIN. 5 intentos mal → se bloquea y se avisa al cliente y al equipo |
| **Respaldo** | Si el prestador no puede escribir el PIN, el cliente marca "ya llegó" / "ya terminó" desde su app. Si nadie cierra, el equipo cierra desde Studio |
| **Al terminar** | "**Págale a Rogelio $450**" → el cliente registra cuánto y cómo pagó (efectivo, transferencia, tarjeta) → calificar. El prestador ve "Mariana registró que te pagó $450 · efectivo". Oficio **no cobra** |
| **Prestador cancela** | "Cancelar la cita" (o "Retirar mi cotización") con motivo y mensaje. Le llega al cliente; si la cita estaba confirmada, también al equipo |
| **Recordatorio** | ~2 h antes de la cita, a los dos. Si un trabajo lleva 24 h en curso (o la cita pasó hace 24 h sin iniciar): aviso al cliente y al equipo |
| **Reportar** | En el perfil del prestador, en el chat (bandera arriba a la derecha) y en el detalle de la solicitud del prestador. Avisa al equipo. Nadie sabe quién lo reportó |
| **Legal** | Aviso de privacidad y Términos de la beta dentro de la app (borradores en [`docs/legal`](legal/)) |
| **IA** | Apagada: sin API ni llaves. Los teléfonos y correos del chat **se siguen tapando** (es una regla de la base) y la búsqueda por diccionario sigue igual |

## Cómo funciona por dentro (sin servidor)

```
App ──► Supabase (Postgres + Auth + Storage + Realtime) ── plan gratis
            │
            ├── pg_cron cada 30 s ──► enviar_avisos_desde_base() ──► pg_net ──► Expo Push ──► teléfonos
            ├── pg_cron cada 5 min ─► expire_requests()   (solicitudes sin respuesta en 2 h)
            └── pg_cron cada 5 min ─► enviar_recordatorios() (2 h antes · 24 h sin cerrar)
```

Lo que antes hacía la API (mandar los avisos, expirar solicitudes) ahora lo hace la base. La API sigue existiendo para desarrollo local y para la IA después de la beta.

Los interruptores están en la tabla `app_config` (una sola fila). En local están **apagados** y todo funciona como antes (SMS, verificación de correo, documentos obligatorios, avisos por la API). En la nube se prenden con una línea de SQL (paso 1.6).

| Interruptor | Qué hace |
|---|---|
| `requiere_invitacion` | Sin código válido del tipo correcto, la base rechaza la cuenta (aunque alguien llame a Supabase directo) |
| `registro_sin_verificacion` | El correo queda confirmado al crear la cuenta y el teléfono escrito se guarda sin SMS |
| `documentos_opcionales` | Para enviar el alta a revisión no se exigen INE, selfie ni comprobante |
| `push_desde_base` | Los avisos los manda la base con pg_net (no la API) |

---

## Probarlo en tu computadora

```powershell
cd C:\dev\oficio
npx supabase db reset        # aplica la migración 20270113000000_beta.sql
npm run db:types
cd apps\api
npm run demo
npm run beta                 # con la API apagada
```

Para ver la app como en la beta:

1. En `apps\mobile\.env` descomenta `EXPO_PUBLIC_MODO_BETA=true` (y pon tu WhatsApp en `EXPO_PUBLIC_SOPORTE_WHATSAPP` para probar "¿Olvidaste tu contraseña?").
2. En Studio local (http://127.0.0.1:54323) → **SQL Editor**:
   ```sql
   update app_config set requiere_invitacion = true, registro_sin_verificacion = true, documentos_opcionales = true;
   select * from crear_invitaciones(3, 'cliente', 'Pruebas en mi teléfono');
   select * from crear_invitaciones(1, 'prestador', 'Pruebas en mi teléfono');
   ```
3. `npx expo start` en `apps\mobile` y regístrate con uno de esos códigos.
4. Para regresar a como estaba: `update app_config set requiere_invitacion = false, registro_sin_verificacion = false, documentos_opcionales = false;` y vuelve a comentar la línea del `.env`.

> `push_desde_base` déjalo apagado en local: los avisos los sigue mandando la API (`npm run dev`).

---

## Paso 1 · Proyecto de Supabase en la nube (gratis)

El plan gratis permite **2 proyectos activos**. La beta usa uno nuevo: así sus datos quedan separados de tus pruebas locales.

**Límites del plan gratis** (supabase.com/pricing): base de 500 MB, 1 GB de archivos (fotos, videos y notas de voz), 5 GB de transferencia al mes, 50,000 usuarios al mes, archivos de hasta 50 MB, **sin respaldos automáticos** y **el proyecto se pausa tras 1 semana sin actividad** (se reactiva a mano desde el panel). Para una beta de decenas de personas sobra; lo que más rápido se llena es el GB de archivos (~400 fotos de 2.5 MB).

1. **supabase.com → New project.**
   - Nombre: `oficio-beta`.
   - Región: **East US (North Virginia)** (la más cercana a Puebla con buena conexión; no se puede cambiar después).
   - Contraseña de la base: genérala y guárdala en tu gestor de contraseñas. **No la pegues en el chat ni en el repo.**
2. **Conecta el repo con el proyecto** (desde la raíz, con Docker Desktop abierto):
   ```powershell
   cd C:\dev\oficio
   npx supabase login
   npx supabase link --project-ref TU_REF       # el "Reference ID" de Project Settings → General
   npx supabase db push --include-seed          # todas las migraciones + catálogo de oficios
   ```
   `--include-seed` sube `supabase/seed.sql`, que solo trae el catálogo (oficios y palabras clave), sin usuarios de prueba.
3. **Authentication → Sign In / Providers → Email:**
   - **Enable Email provider:** prendido.
   - **Confirm email:** **apagado.** Importante: el plan gratis solo manda 2 correos por hora; con esto prendido nadie podría registrarse.
   - **Minimum password length:** 8 · **Password requirements:** *Lowercase, uppercase letters and digits* (igual que la app).
4. **Authentication → Sign In / Providers → Phone:** apagado (no hay SMS en la beta).
5. **Database → Integrations → Cron** (o **Database → Cron Jobs**): deben aparecer `oficio-push`, `oficio-expirar-solicitudes` y `oficio-recordatorios`. Las crea la migración.
6. **SQL Editor** → prende la beta:
   ```sql
   update app_config set requiere_invitacion = true, registro_sin_verificacion = true,
                         documentos_opcionales = true, push_desde_base = true;
   ```
7. **Project Settings → API Keys:** copia la **Publishable key** (`sb_publishable_…`) y la **Project URL**. Son públicas por diseño (la seguridad la ponen las reglas RLS). La **Secret key** no va nunca en la app ni en el repo.

## Paso 2 · Notificaciones en Android (Firebase, gratis)

Para que Expo pueda mandar notificaciones a un APK, Google pide credenciales de Firebase Cloud Messaging (FCM). Es gratis (plan Spark).

1. **console.firebase.google.com → Agregar proyecto** → `oficio-beta` (sin Google Analytics).
2. **Agregar app → Android** · nombre del paquete: `mx.oficio.app` → descarga `google-services.json` y guárdalo en `apps\mobile\google-services.json`.
3. En `apps\mobile\app.json`, dentro de `"android"`, agrega `"googleServicesFile": "./google-services.json"`. Este archivo **no es secreto** (solo identifica la app ante Firebase) y va en el commit.
4. **Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada** → descarga el `.json`. **Esta sí es secreta:** no la subas al repo ni la pegues en el chat.
5. Súbela a Expo:
   ```powershell
   cd C:\dev\oficio\apps\mobile
   npx eas-cli credentials
   ```
   Android → `beta` → **Google Service Account → Manage your Google Service Account Key for Push Notifications (FCM V1)** → **Set up** → elige el archivo. Después **borra el archivo** de tu carpeta de Descargas.

## Paso 3 · Variables de la beta en Expo

La app de la beta (APK, actualizaciones y web) toma sus valores del entorno **preview** de Expo. Una sola vez:

```powershell
cd C:\dev\oficio\apps\mobile
npx eas-cli login
npx eas-cli env:create --environment preview --visibility plaintext --name EXPO_PUBLIC_SUPABASE_URL --value https://TU_REF.supabase.co
npx eas-cli env:create --environment preview --visibility plaintext --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value sb_publishable_TU_LLAVE
npx eas-cli env:create --environment preview --visibility plaintext --name EXPO_PUBLIC_MODO_BETA --value true
npx eas-cli env:create --environment preview --visibility plaintext --name EXPO_PUBLIC_SOPORTE_WHATSAPP --value 52XXXXXXXXXX
npx eas-cli env:create --environment preview --visibility plaintext --name EXPO_PUBLIC_NOMBRE_BETA --value "Beta"
npx eas-cli env:list --environment preview
```

- `EXPO_PUBLIC_NOMBRE_BETA` es el nombre visible que decidan en la reunión pre-beta ("Beta Puebla", "Beta Fundadores", "Piloto Oficio"…). Aparece en la bienvenida.
- **No** crees `EXPO_PUBLIC_API_URL`: sin ella (y con `MODO_BETA`), la IA queda apagada.
- Tu `.env` local no se toca: sigue apuntando a tu base local.

Y para las actualizaciones sin reinstalar (EAS Update), una sola vez:

```powershell
npx expo install expo-updates
npx eas-cli update:configure
```

Esto agrega a `app.json` la dirección de actualizaciones. Haz commit de `app.json` y `package.json` en tu rama.

## Paso 4 · APK de Android (EAS Build)

```powershell
cd C:\dev\oficio\apps\mobile
npx eas-cli build --profile beta --platform android
```

- Tarda de 10 a 30 min (en el plan gratis la cola es de prioridad baja). Al terminar te da una **liga y un QR** para descargar el APK. Esa liga es la que se manda a los testers por WhatsApp.
- Al instalar, Android pide permitir "instalar apps de fuentes desconocidas" para Chrome o WhatsApp. Es normal en una beta fuera de Play Store.

**"15 compilaciones al mes"**: el plan gratis de Expo incluye hasta **15 builds de Android y 15 de iOS al mes**, con prioridad baja y un límite de 45 min por build. Cada `eas build` cuenta uno, salga bien o mal. Para la beta alcanza de sobra porque casi todos los cambios se mandan con EAS Update (abajo), que **no** gasta builds.

### Mandar cambios sin reinstalar (EAS Update)

Para cambios de pantallas, textos y lógica (JavaScript):

```powershell
npx eas-cli update --channel beta --environment preview --message "Corrige el PIN en Android"
```

La próxima vez que abran la app, se descarga sola (a veces hay que cerrarla y abrirla dos veces). Plan gratis: 1,000 usuarios activos al mes y 100 GiB de descarga.

**Hace falta un APK nuevo** (y que lo reinstalen) solo si cambias algo nativo: una librería nueva, permisos o plugins en `app.json`, el ícono, o la `version` de `app.json`. Si dudas, haz un build.

## Paso 5 · Versión web para iPhone (EAS Hosting, gratis)

```powershell
cd C:\dev\oficio\apps\mobile
npx eas-cli env:exec preview "npx expo export --platform web --clear"
npx eas-cli deploy --prod
```

- La primera vez te pide un nombre para la dirección: queda como `https://oficio-beta.expo.app` (o el que elijas).
- `env:exec preview` arma la web con los valores de la beta (paso 3) sin tocar tu `.env`.
- Sin `--prod` crea una vista previa con otra dirección, que se borra a los 30 días. Para la beta usa siempre `--prod`.

**En el iPhone:** abrir la dirección en Safari → Compartir → **Agregar a pantalla de inicio**. Se abre como app.

**Limitaciones del plan gratis de EAS Hosting:** 100,000 peticiones al mes, 1,000,000 ms de CPU, 1 GB de almacenamiento, sin dominio propio (siempre `algo.expo.app`). Para una beta cerrada sobra.

**Limitaciones de la web frente al APK (avísenlo a los testers de iPhone):**

- **No hay notificaciones push.** Tienen que abrir la app para ver solicitudes, cotizaciones y mensajes. Para prestadores con iPhone esto pesa: pueden perder solicitudes (expiran en 2 h).
- Las **notas de voz** en Safari: pruébenlas antes de prometerlas.
- La cámara y la ubicación piden permiso cada tanto en Safari.

## Paso 6 · Equipo, primeros códigos y validación

1. **Cuentas del equipo.** Creen 2 códigos de cliente para ustedes (abajo), regístrense en la app (APK) y luego en Studio:
   ```sql
   update profiles set is_admin = true where email in ('correo-1@ejemplo.com', 'correo-2@ejemplo.com');
   ```
   Escriban los correos ahí mismo, en Studio: **no van en el código**. Con `is_admin` reciben en el teléfono los avisos "Equipo · …" (reportes, PIN bloqueados, cancelaciones, trabajos sin cerrar).
2. **Activar solo los oficios de la beta** (cuando los decidan):
   ```sql
   select id, slug, name, is_active from categories order by id;
   update categories set is_active = (slug in ('plomeria', 'electricidad'));   -- los que decidan
   ```
3. **Códigos de invitación**, uno por persona, con una nota de para quién es:
   ```sql
   select * from crear_invitaciones(1, 'prestador', 'Rogelio · plomero · Amalucan');
   select * from crear_invitaciones(5, 'cliente', 'Vecinos de La Paz');
   ```
   Vencen en 30 días (`p_dias` para cambiarlo: `crear_invitaciones(1, 'cliente', 'nota', 60)`).

## Paso 7 · Liberar `v1.0.0-beta.1`

Con todo probado en `develop` (revisión en verde y `npm run beta` pasando en tu computadora), sigue [Liberar a producción](03-liberar-a-produccion.md) con estos datos:

- Título del PR: `Liberación v1.0.0-beta.1`
- Etiqueta: `git tag v1.0.0-beta.1` y `git push origin v1.0.0-beta.1`
- Correcciones urgentes durante la beta: rama `hotfix/…` desde `main` → PR a `main` → `eas update` → y la misma corrección de regreso a `develop`.
- Migraciones nuevas durante la beta: `npx supabase db push` (sin `--include-seed`) **después** de unir a `main`.

### Lista de lanzamiento

- [ ] Proyecto `oficio-beta` creado, migraciones y catálogo subidos (paso 1)
- [ ] "Confirm email" apagado, teléfono apagado, contraseña mínima 8
- [ ] `app_config` con los 4 interruptores en `true`
- [ ] 3 tareas en Cron jobs
- [ ] Firebase y llave FCM V1 en Expo (paso 2)
- [ ] Variables `preview` en Expo; sin `EXPO_PUBLIC_API_URL` (paso 3)
- [ ] APK instalado en un Android del equipo: registro con código, PIN, pago, reporte y **una notificación de verdad** (p. ej. una solicitud nueva)
- [ ] Web en `https://….expo.app` probada en un iPhone (agregar a inicio, registro, PIN, nota de voz)
- [ ] Cuentas del equipo con `is_admin`
- [ ] Oficios de la beta activos, los demás apagados
- [ ] Aviso de privacidad y Términos revisados, sin [CORCHETES] (`apps/mobile/src/features/legal/textos.ts` y `docs/legal`)
- [ ] WhatsApp del equipo listo para soporte
- [ ] Primer respaldo hecho (abajo)
- [ ] Etiqueta `v1.0.0-beta.1` en `main`

---

## Tareas del equipo en Studio

Todo en **SQL Editor** del proyecto `oficio-beta`.

| Para | SQL |
|---|---|
| Códigos y quién los usó | `select * from invitaciones;` |
| Crear códigos | `select * from crear_invitaciones(1, 'prestador', 'para quién');` |
| Prestadores que esperan videollamada | `select * from prestadores_por_validar;` |
| Aprobar después de la videollamada | `update provider_profiles set verification_status = 'verified', verified_at = now() where user_id = 'ID';` |
| Pedirle cambios | `update provider_profiles set verification_status = 'rejected' where user_id = 'ID';` |
| Reportes abiertos | `select * from reportes_abiertos;` |
| Cerrar un reporte | `update reports set status = 'closed', atendido_por = 'Fati', atendido_at = now(), nota_equipo = 'Hablamos con los dos' where id = 'ID';` |
| Trabajos sin cerrar | `select * from trabajos_por_cerrar;` |
| Cerrarlo como terminado | `select cerrar_trabajo_equipo('ID', 'completed', 'Confirmado por WhatsApp con los dos');` |
| Cancelarlo | `select cerrar_trabajo_equipo('ID', 'cancelled', 'El prestador no llegó');` |
| Contraseña olvidada | Confirma por WhatsApp que es la persona, luego `select restablecer_contrasena_equipo('correo@ejemplo.com');` y mándale la contraseña temporal. Al entrar, la app le pide crear una nueva |
| Corregir un teléfono | La persona lo cambia en Perfil → Editar mis datos. O: `update profiles set phone = '522221234567' where email = '…';` |
| Métricas por semana | `select * from metricas_beta;` |
| Avisos que no salieron | `select * from avisos where error is not null order by id desc limit 50;` |
| Revisar las tareas programadas | `select jobname, status, start_time, return_message from cron.job_run_details order by start_time desc limit 20;` |

### Validar a un prestador (videollamada)

Criterios a acordar en la reunión pre-beta. Sugerencia de 10 minutos:

1. Que muestre su INE a la cámara y coincida con su nombre y su cara.
2. Que explique un trabajo típico de su oficio y cuánto cobra.
3. Contarle cómo funciona el PIN, el pago directo y la cancelación.
4. Aprobar en Studio (tabla de arriba) y avisarle por WhatsApp.

No guarden capturas de la INE fuera de Supabase.

## Métricas

`select * from metricas_beta;` da una fila por semana:

| Columna | Qué es |
|---|---|
| `solicitudes` | Solicitudes enviadas |
| `respondidas` · `minutos_para_responder` | Cuántas cotizó o rechazó el prestador, y en cuánto tiempo (promedio) |
| `cotizaciones_confirmadas` | El cliente confirmó la cita |
| `terminadas` · `terminadas_con_pin` | Trabajos terminados, y cuántos con PIN de inicio y de cierre |
| `pagos_registrados` · `pesos_registrados` | Pagos que registraron los clientes y su suma |
| `canceladas_por_prestador` | Citas o cotizaciones que canceló el prestador |
| `clientes` · `clientes_que_repiten` | Clientes con solicitudes esa semana, y cuántos ya tenían un trabajo terminado antes |
| `conversaciones_con_contacto_tapado` | Chats donde alguien intentó pasar teléfono o correo antes de confirmar (señal de que el trato se quiere ir a WhatsApp) |

## Respaldo semanal

El plan gratis no tiene respaldos automáticos. Una vez por semana (por ejemplo los lunes), con Docker Desktop abierto:

```powershell
cd C:\dev\oficio
$f = Get-Date -Format yyyy-MM-dd
npx supabase db dump --linked -f "C:\Respaldos\oficio-beta\$f-estructura.sql"
npx supabase db dump --linked --data-only -f "C:\Respaldos\oficio-beta\$f-datos.sql"
```

- Pide la contraseña de la base (paso 1.1).
- **El respaldo de datos tiene datos personales** (nombres, teléfonos, direcciones, chats). Guárdalo en una carpeta cifrada o en una unidad con acceso solo del equipo. **Nunca** en el repo, en Drive compartido ni por WhatsApp.
- Las fotos y videos (Storage) no van en el dump. Si hace falta, se descargan desde **Storage** en el panel.
- Si el proyecto se pausó por inactividad, reactívalo desde el panel antes de respaldar.

## Si algo falla

| Síntoma | Qué revisar |
|---|---|
| "No pudimos crear tu cuenta con ese código" | El código ya se usó, venció o es del otro tipo: `select * from invitaciones where codigo = 'OFI-…';` |
| Se registró pero no puede entrar | "Confirm email" quedó prendido (paso 1.3). Mientras: `update auth.users set email_confirmed_at = now() where email = '…';` |
| No llegan notificaciones (Android) | ¿Dio permiso? Perfil → Notificaciones. ¿Está la llave FCM V1 en Expo (paso 2)? `select * from avisos where error is not null order by id desc;` y `select * from push_envios order by created_at desc limit 5;` |
| No llegan notificaciones (iPhone) | Es la web: no hay push (paso 5) |
| Las solicitudes no expiran / no hay recordatorios | `select * from cron.job;` y el SQL de "Revisar las tareas programadas" |
| La app no se actualizó tras `eas update` | Cerrarla y abrirla dos veces. Si cambiaste algo nativo, hace falta APK nuevo |
| "Proyecto pausado" | 1 semana sin actividad en el plan gratis: Supabase → el proyecto → **Restore** |
