import { Linking } from 'react-native';
import { supabase } from '@/lib/supabase';

// Sprint 6 · Beta 1 (v1.0.0-beta.1). Lo que cambia cuando la app se arma para la beta:
//   · Registro con código de invitación, correo y contraseña (sin SMS ni verificación de correo).
//   · Entrar solo con correo; recuperar la contraseña por WhatsApp con el equipo.
//   · Alta de prestador sin selfie y con documentos opcionales (se valida por videollamada).
// Se prende con EXPO_PUBLIC_MODO_BETA=true (perfil "beta" de eas.json o el .env de la versión web).
// Las reglas de verdad están en la base (app_config): esto solo cambia lo que se ve.
export const MODO_BETA = process.env.EXPO_PUBLIC_MODO_BETA === 'true';

/** WhatsApp del equipo, solo dígitos con lada de país: 522221234567 */
export const SOPORTE_WHATSAPP = (process.env.EXPO_PUBLIC_SOPORTE_WHATSAPP ?? '').replace(/\D/g, '');

/** Nombre visible de la beta (se decide en la reunión pre-beta) */
export const NOMBRE_BETA = process.env.EXPO_PUBLIC_NOMBRE_BETA || 'Beta';

export function abrirSoporte(texto: string) {
  if (!SOPORTE_WHATSAPP) return false;
  Linking.openURL(`https://wa.me/${SOPORTE_WHATSAPP}?text=${encodeURIComponent(texto)}`).catch(() => undefined);
  return true;
}

/** Teléfono del equipo para mostrarlo como texto si WhatsApp no abre */
export const soporteLegible = () =>
  SOPORTE_WHATSAPP.length === 12 ? `${SOPORTE_WHATSAPP.slice(2, 5)} ${SOPORTE_WHATSAPP.slice(5, 8)} ${SOPORTE_WHATSAPP.slice(8)}` : SOPORTE_WHATSAPP;

export type MotivoRegistro = 'codigo_invalido' | 'codigo_usado' | 'codigo_vencido' | 'codigo_otro_tipo' | 'telefono_invalido' | 'telefono_registrado';

const MENSAJES: Record<MotivoRegistro, { campo: 'codigo' | 'telefono'; texto: string }> = {
  codigo_invalido: { campo: 'codigo', texto: 'Ese código no existe. Revísalo con quien te invitó.' },
  codigo_usado: { campo: 'codigo', texto: 'Ese código ya se usó. Cada código es para una sola persona.' },
  codigo_vencido: { campo: 'codigo', texto: 'Ese código ya venció. Pide uno nuevo al equipo de Oficio.' },
  codigo_otro_tipo: { campo: 'codigo', texto: 'Ese código es para otro tipo de cuenta (cliente o prestador).' },
  telefono_invalido: { campo: 'telefono', texto: 'Escribe un celular de 10 dígitos' },
  telefono_registrado: { campo: 'telefono', texto: 'Ese teléfono ya tiene una cuenta. Entra con tu correo.' },
};

/** Revisa código y teléfono antes de crear la cuenta. Devuelve el error para el campo, o null si todo bien. */
export async function revisarRegistroBeta(codigo: string, rol: 'client' | 'provider', telefono: string):
  Promise<{ campo: 'codigo' | 'telefono' | 'general'; texto: string } | null> {
  const { data, error } = await supabase.rpc('revisar_registro_beta', {
    p_codigo: codigo.trim().toUpperCase(), p_tipo: rol === 'provider' ? 'prestador' : 'cliente', p_telefono: telefono,
  });
  if (error) return { campo: 'general', texto: 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.' };
  const r = data as { ok: boolean; motivo: MotivoRegistro | null };
  if (r.ok) return null;
  return r.motivo ? MENSAJES[r.motivo] : { campo: 'codigo', texto: 'Revisa tu código de invitación' };
}

/** OFI-7KQ2MX mientras se escribe (acepta minúsculas, con o sin guion) */
export function formatoCodigo(t: string) {
  const limpio = t.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if ('OFI'.startsWith(limpio)) return limpio; // va escribiendo el prefijo
  const sinPrefijo = limpio.startsWith('OFI') ? limpio.slice(3) : limpio;
  return sinPrefijo ? `OFI-${sinPrefijo.slice(0, 6)}` : '';
}
