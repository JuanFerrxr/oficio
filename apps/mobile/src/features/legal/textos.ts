// BORRADOR para revisión legal antes de la beta (Sprint 6). Los textos entre [CORCHETES] se
// llenan en la reunión pre-beta. La misma versión está en docs/legal/*.md (se generan juntos:
// si cambias uno, cambia el otro) y en VERSION_TERMINOS (features/auth/flujo.ts).
export type DocumentoLegal = {
  titulo: string;
  version: string;
  actualizado: string;
  intro: string;
  secciones: { titulo: string; parrafos: string[] }[];
};

export const LEGAL: Record<'aviso' | 'terminos', DocumentoLegal> = {
  aviso: {
    titulo: "Aviso de privacidad · Beta",
    version: "2027-01-beta1",
    actualizado: "enero de 2027",
    intro: "Este aviso explica qué datos personales trata Oficio durante la beta, para qué y cómo puedes ejercer tus derechos. Se emite conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (DOF 20-03-2025).",
    secciones: [
      { titulo: "1. Quién es responsable de tus datos", parrafos: [
      "[NOMBRE O RAZÓN SOCIAL DEL RESPONSABLE] (\"Oficio\"), con domicilio en [DOMICILIO COMPLETO], Puebla, México, es responsable del tratamiento de tus datos personales.",
      "Contacto para temas de privacidad: [CORREO DE PRIVACIDAD] · WhatsApp del equipo: [NÚMERO].",
    ] },
      { titulo: "2. Qué datos tratamos", parrafos: [
      "Identificación y contacto: nombre, correo electrónico, teléfono celular y foto de perfil.",
      "Del servicio: dirección donde se hará el trabajo y su ubicación en el mapa, descripción del trabajo, fotos, videos, notas de voz, mensajes del chat, citas, cotizaciones, montos de pago que registras, calificaciones, reseñas y reportes.",
      "Si eres prestador: oficios, años de experiencia, zona y horario de trabajo, formas de pago que aceptas y, solo si decides subirlos, tu INE y comprobante de domicilio. Para ofrecer cuidado de niños se pide constancia de antecedentes no penales.",
      "Del uso de la app: fechas y horas de tus acciones, código de invitación que usaste y el identificador de tu teléfono para mandarte notificaciones.",
      "No te pedimos datos personales sensibles. Te pedimos no compartirlos en el chat ni en las fotos.",
    ] },
      { titulo: "3. Para qué los usamos", parrafos: [
      "Finalidades necesarias para darte el servicio: crear y administrar tu cuenta; validar tu invitación; mostrar perfiles y conectar a clientes con prestadores; enviar solicitudes, cotizaciones, citas y mensajes; compartir con la otra persona solo lo necesario y en el momento indicado (tu dirección y teléfono se comparten hasta que el cliente confirma la cita); validar la identidad de los prestadores por videollamada; generar los PIN de inicio y cierre y guardar el pago que registras; mandarte notificaciones; atender reportes, prevenir fraudes y cuidar la seguridad de la comunidad; y cumplir obligaciones legales.",
      "Finalidades adicionales (no son necesarias y puedes negarte): medir cómo funciona la beta con estadísticas y contactarte para encuestas o entrevistas sobre tu experiencia.",
      "Para negarte a las finalidades adicionales, escríbenos al correo o WhatsApp de la sección 1. Negarte no afecta tu uso de Oficio.",
    ] },
      { titulo: "4. Con quién los compartimos", parrafos: [
      "Con la otra parte del servicio (cliente o prestador), solo los datos necesarios para la cita.",
      "Con proveedores que tratan datos por cuenta de Oficio y bajo sus instrucciones: Supabase (base de datos y almacenamiento de archivos; sus servidores pueden estar fuera de México) y Expo, Google y Apple (envío de notificaciones al teléfono).",
      "Con autoridades competentes, cuando una ley o una orden lo exija.",
      "Oficio no vende tus datos ni los comparte con anunciantes.",
    ] },
      { titulo: "5. Tus derechos (ARCO) y cómo revocar tu consentimiento", parrafos: [
      "Puedes acceder a tus datos, rectificarlos, cancelarlos u oponerte a su tratamiento, y revocar tu consentimiento. Manda tu solicitud al correo de privacidad con: tu nombre, el correo de tu cuenta, el derecho que quieres ejercer y una identificación que acredite que eres tú (o tu representante).",
      "Te responderemos en los plazos que marca la ley. También puedes borrar tu cuenta desde Perfil → Eliminar mi cuenta.",
      "Si consideras que tu derecho no fue atendido, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno.",
    ] },
      { titulo: "6. Cuánto tiempo los guardamos", parrafos: [
      "Mientras tu cuenta exista y hasta [12] meses después de que termine la beta, salvo que una ley obligue a conservarlos más tiempo. Después se eliminan o se anonimizan.",
    ] },
      { titulo: "7. Tecnologías en la app y en la web", parrafos: [
      "La app y la versión web guardan tu sesión en tu teléfono o navegador para que no tengas que entrar cada vez. No usamos cookies de publicidad.",
    ] },
      { titulo: "8. Cambios a este aviso", parrafos: [
      "Si cambia, te avisaremos en la app y actualizaremos la versión y la fecha de arriba.",
    ] },
    ],
  },
  terminos: {
    titulo: "Términos de la beta",
    version: "2027-01-beta1",
    actualizado: "enero de 2027",
    intro: "Al crear tu cuenta aceptas estos términos. Son cortos a propósito: si algo no está claro, escríbenos antes de usar Oficio.",
    secciones: [
      { titulo: "1. Qué es la beta", parrafos: [
      "Una prueba cerrada y gratuita de Oficio, solo por invitación, en [ZONA] durante aproximadamente [4 a 6] semanas. Puede tener errores, cambiar o terminar en cualquier momento, avisándote en la app.",
    ] },
      { titulo: "2. Qué hace Oficio y qué no", parrafos: [
      "Oficio es una herramienta que conecta a personas que necesitan un servicio en su hogar con prestadores independientes. Oficio no presta los servicios, no es empleador ni representante de los prestadores y no garantiza el resultado de los trabajos.",
      "El acuerdo sobre el trabajo (alcance, precio, horario y garantía) es entre el cliente y el prestador.",
    ] },
      { titulo: "3. Tu cuenta", parrafos: [
      "Tu código de invitación es personal y de un solo uso. Debes ser mayor de edad, dar datos verdaderos y cuidar tu contraseña. Eres responsable de lo que se haga con tu cuenta.",
    ] },
      { titulo: "4. Pagos", parrafos: [
      "Durante la beta el pago es directo entre cliente y prestador (efectivo, transferencia o lo que acuerden). Oficio no procesa pagos ni cobra comisiones.",
      "\"Registrar pago\" sirve como constancia para ambos; no es un comprobante fiscal.",
    ] },
      { titulo: "5. PIN de inicio y de cierre", parrafos: [
      "El cliente ve en su app un PIN de 4 dígitos para el inicio y otro para el cierre. Se lo da al prestador en persona: al llegar y cuando el trabajo esté terminado. No compartas tu PIN por adelantado ni por mensaje.",
    ] },
      { titulo: "6. Si ofreces servicios", parrafos: [
      "Validamos tu identidad en una videollamada antes de que tu perfil aparezca en las búsquedas. Ofrece solo los oficios que dominas, respeta las citas que confirmas (si no puedes ir, cancela desde la app y avisa cuanto antes) y usa los datos de tus clientes solo para el trabajo. Tus obligaciones fiscales y de seguridad en el trabajo son tuyas.",
    ] },
      { titulo: "7. Conducta", parrafos: [
      "No se permite acoso, discriminación, amenazas, fraude, contenido sexual o ilegal, ni sacar a la otra persona de la app para evadir estos términos. Puedes reportar a alguien desde su perfil o el chat. Oficio puede ocultar contenido, suspender o cerrar cuentas que incumplan.",
    ] },
      { titulo: "8. Tu contenido", parrafos: [
      "Lo que publicas (fotos, reseñas, mensajes) sigue siendo tuyo. Nos das permiso de guardarlo y mostrarlo dentro de Oficio para que el servicio funcione. Las reseñas deben ser honestas y sobre un trabajo real.",
    ] },
      { titulo: "9. Responsabilidad", parrafos: [
      "Oficio se esfuerza por validar a los prestadores y mantener la app funcionando, pero no responde por los trabajos, daños o acuerdos entre cliente y prestador, salvo en lo que la ley no permita excluir. Nada de esto limita tus derechos como consumidor.",
    ] },
      { titulo: "10. Tus comentarios", parrafos: [
      "La beta existe para aprender. Si nos mandas sugerencias, podemos usarlas para mejorar Oficio sin obligación de pago.",
    ] },
      { titulo: "11. Fin de la beta o de tu cuenta", parrafos: [
      "Puedes borrar tu cuenta cuando quieras desde tu perfil. Si la beta termina, te avisaremos con anticipación y te diremos qué pasa con tus datos (ver el Aviso de privacidad).",
    ] },
      { titulo: "12. Ley aplicable", parrafos: [
      "Se aplican las leyes de México. Para cualquier controversia, los tribunales competentes de Puebla, Puebla, sin perjuicio de tu derecho a acudir a la Procuraduría Federal del Consumidor.",
    ] },
      { titulo: "13. Contacto", parrafos: [
      "[CORREO DE CONTACTO] · WhatsApp del equipo: [NÚMERO].",
    ] },
    ],
  },
};
