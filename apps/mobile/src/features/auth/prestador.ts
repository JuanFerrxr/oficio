import { actualizarFlujo, VERSION_TERMINOS, type Registro } from './flujo';
import { guardarFotoDePerfil } from '@/features/prestador/archivos';
import { supabase } from '@/lib/supabase';

// Prestador: con la sesión ya abierta se crea su perfil de prestador (años y Términos para
// prestadores) y se sube la foto. Si algo falla, al terminar el registro se le manda a repetir
// B0.1 en /alta/datos en lugar de B1. Lo usan verify-phone (registro normal) y register-password (beta).
export async function prepararPrestador(r: Registro, uid: string) {
  let siguiente = '/alta/servicios';
  const alta = await supabase.rpc('iniciar_alta_prestador', { p_years: r.anos ?? 0, p_terms_version: VERSION_TERMINOS });
  if (alta.error) siguiente = '/alta/datos';
  if (r.foto) await guardarFotoDePerfil(uid, r.foto).catch(() => { siguiente = '/alta/datos'; });
  actualizarFlujo({ despues: siguiente });
}
