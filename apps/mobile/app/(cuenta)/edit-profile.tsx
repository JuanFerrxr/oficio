import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { AppBar, BottomBar, Button, Note, Screen, TextField, Title } from '@/components/ui';
import { useSession } from '@/features/auth/session';
import { diezDigitos, mientrasEscribe } from '@/features/auth/telefono';
import { MODO_BETA } from '@/features/beta';
import { supabase } from '@/lib/supabase';

// A9 · Editar mis datos. Por ahora solo el nombre: el teléfono y el correo cambian con código
// (el correo desde Perfil → Correo electrónico; el teléfono, después de la beta).
// RLS: cada quien solo puede cambiar full_name y avatar_url de su propio perfil.
// Beta (Sprint 6): sin SMS, el teléfono también se corrige aquí (cambiar_telefono_beta).
export default function EditarDatos() {
  const { session } = useSession();
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [telOriginal, setTelOriginal] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('profiles').select('full_name, phone').single().then(({ data }) => {
      setNombre(data?.full_name ?? '');
      const t = mientrasEscribe(diezDigitos(data?.phone ?? '') ?? '');
      setTelefono(t);
      setTelOriginal(t);
      setCargando(false);
    });
  }, []);

  async function guardar() {
    if (!session) return;
    setGuardando(true);
    setError(null);
    const full_name = nombre.trim();
    if (MODO_BETA && telefono !== telOriginal) {
      if (!diezDigitos(telefono)) {
        setGuardando(false);
        return setError('Escribe un celular de 10 dígitos');
      }
      const t = await supabase.rpc('cambiar_telefono_beta', { p_telefono: telefono });
      if (t.error) {
        setGuardando(false);
        return setError(t.error.code === '23505' ? 'Ese teléfono ya está en otra cuenta.' : 'No pudimos guardar tu teléfono. Intenta de nuevo.');
      }
    }
    // .select() devuelve la fila guardada. Si las reglas RLS no dejaran editar, Supabase no da
    // error: simplemente no cambia nada. Sin fila de regreso, avisamos en lugar de fingir que se guardó.
    const { data, error } = await supabase.from('profiles').update({ full_name }).eq('id', session.user.id).select('full_name');
    if (error || !data?.length) {
      setGuardando(false);
      return setError('No pudimos guardar tu nombre. Intenta de nuevo.');
    }
    // El nombre "de verdad" está en profiles. Supabase Auth guarda además una copia del registro
    // (auth.users → user_metadata.full_name, la columna "Display name" de Studio); la actualizamos
    // para que no quede el nombre viejo ahí.
    await supabase.auth.updateUser({ data: { full_name } });
    setGuardando(false);
    router.back();
  }

  return (
    <Screen
      header={<AppBar title="Editar mis datos" />}
      footer={
        <BottomBar>
          <Button onPress={guardar} disabled={cargando || nombre.trim().length < 2} loading={guardando}>Guardar</Button>
        </BottomBar>
      }
    >
      <Title subtitle={MODO_BETA ? 'Tu nombre es como te verán los demás. Tu teléfono solo se comparte cuando hay una cita confirmada.' : 'Así te verán los prestadores.'}>{MODO_BETA ? 'Tus datos' : 'Tu nombre'}</Title>
      {error ? <Note tone="error">{error}</Note> : null}
      <TextField label="Nombre completo" value={nombre} onChangeText={setNombre} autoCapitalize="words"
        textContentType="name" autoComplete="name" editable={!cargando} testID="nombre-completo" />
      {MODO_BETA ? (
        <TextField label="Teléfono celular" prefix="+52" value={telefono} onChangeText={(t) => setTelefono(mientrasEscribe(t))}
          keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel-national" editable={!cargando}
          placeholder="222 418 0937" testID="telefono" />
      ) : null}
    </Screen>
  );
}
