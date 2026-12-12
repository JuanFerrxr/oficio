# Wiki de Oficio

Plataforma móvil que conecta a prestadores de servicios del hogar (plomeros, electricistas, niñeras…) con clientes de su zona. Piloto en Puebla.

Esta carpeta es la documentación del proyecto. Vive junto al código para que cada cambio importante actualice también su página, en el mismo pull request.

## Páginas

| # | Página | Para qué |
|---|---|---|
| 1 | [Instalar y correr en local](01-instalar-y-correr-local.md) | Primera vez: dejar la base de datos y la API funcionando en tu computadora |
| 2 | [El día a día](02-dia-a-dia.md) | Cómo hacer un cambio: rama, commit, pull request, revisión, unir |
| 3 | [Liberar a producción](03-liberar-a-produccion.md) | Pasar `develop` a `main`, versiones y correcciones urgentes |
| 4 | [Producción: entornos y reglas](04-produccion.md) | Pruebas vs. producción, migraciones seguras, datos personales, cómo regresar |
| 5 | [Revisión automática (CI)](05-revision-automatica.md) | Qué revisa GitHub en cada cambio y qué hacer si sale en rojo |
| 6 | [App móvil](06-app-movil.md) | Correr la app en tu iPhone con Expo Go, cómo está organizada y cómo agregar pantallas |
| 7 | [Acceso](07-acceso.md) | Registro, entrar y recuperar la contraseña: cómo funciona, números de prueba y cómo probarlo |
| 8 | [Alta de prestador](08-alta-prestador.md) | B0.1–B3: servicios, zona y horario, documentos, quién ve qué y cómo probarlo |
| 9 | [Búsqueda y solicitudes](09-busqueda-y-solicitudes.md) | A3–A6 y A3.1: buscar, perfil del prestador, pedir un servicio, direcciones y prestadores de prueba |
| 10 | [Respuestas y reseñas](10-respuestas-y-resenas.md) | B4–B5, B7, A5.1 y A8: bandeja del prestador, cotizar, rechazar, confirmar, terminar y calificar |
| 11 | [Seguimiento y calendario](11-seguimiento-y-calendario.md) | A7–A7.2 y B6.1–B6.4: seguimiento y cancelar del cliente, calendario y bloqueos del prestador |
| 12 | [Chat y notificaciones](12-chat-y-notificaciones.md) | A3.2–A3.3 y B9–B9.3: chat con fotos, video, voz y ubicación; notificaciones push y cómo activarlas |
| 13 | [IA: búsqueda y asistente](13-ia-busqueda-y-asistente.md) | Búsqueda en lenguaje natural (Voyage + pgvector), asistente de solicitud (Claude), modo demo y llaves |
| 14 | [Moderación y ayuda para cotizar](14-moderacion-y-ayuda-para-cotizar.md) | Datos de contacto tapados en el chat, moderación con IA (cola y revisión en Studio), ayuda para cotizar del prestador |
| 15 | [Beta 1](15-beta.md) | Sprint 6: invitaciones, PIN de inicio y cierre, pago registrado, reportes, Supabase en la nube gratis, APK, web para iPhone, tareas del equipo, métricas y respaldos |
| — | [Legal (borradores)](legal/) | Aviso de privacidad y Términos de la beta |

## Las reglas en una línea

- Nada llega a `main` sin pasar antes por `develop`.
- Nunca unir un pull request con la revisión en rojo.
- Nunca editar una migración que ya existe: se crea una nueva.
- Nunca subir llaves ni el archivo `.env`.

## El proyecto

```
oficio/
├── .github/
│   ├── workflows/ci.yml          # revisión automática
│   ├── workflows/reglas.yml      # guardias del proceso de ramas
│   └── pull_request_template.md  # lista de revisión de cada PR
├── apps/api/                     # API Node.js + Hono (irá a Cloud Run): tareas, avisos e IA
├── apps/mobile/                  # App Expo + React Native (iPhone y Android)
├── packages/shared/              # tipos TypeScript generados de la base
├── supabase/
│   ├── config.toml               # configuración local (Auth: SMS, correo, contraseñas, números de prueba)
│   ├── migrations/               # el esquema, en orden. Única fuente de verdad
│   ├── templates/                # correos con código (verificar correo, recuperar contraseña)
│   └── seed.sql                  # 8 oficios + diccionario de búsqueda (solo local)
├── scripts/crear-env.ps1         # arma apps/api/.env con las llaves locales
├── scripts/crear-env-mobile.ps1  # arma apps/mobile/.env con la IP de tu computadora
└── docs/                         # esta wiki
```

## Referencias de diseño

- Prototipo interactivo: https://www.figma.com/design/0MlqQqhAWVo13XUES3fDrK — los códigos de pantalla (A3, B6.2…) son los mismos que usan las rutas y los pull requests.
- Documento de arquitectura v0.2 (stack, modelo de datos, plan): compartido por la dueña del proyecto.
