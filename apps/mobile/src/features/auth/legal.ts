import { router } from 'expo-router';

// Sprint 6 · El Aviso de privacidad y los Términos de la beta se leen dentro de la app
// (app/legal/[doc].tsx). Los Términos de la beta incluyen la parte para prestadores (sección 6).
export function abrirLegal(cual: 'aviso' | 'terminos' | 'terminos-prestador') {
  router.push({ pathname: '/legal/[doc]', params: { doc: cual === 'aviso' ? 'aviso' : 'terminos' } });
}
