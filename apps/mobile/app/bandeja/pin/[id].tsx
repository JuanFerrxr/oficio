import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { KeyRound } from 'lucide-react-native';
import { AppBar, BottomBar, Button, Note, OTPInput, Screen, Title } from '@/components/ui';
import { primerNombre } from '@/features/cliente/formato';
import { type Entrada } from '@/features/prestador/bandeja';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';

// Sprint 6 · PIN de inicio y de cierre (prestador). El cliente ve el PIN en su app y se lo dicta:
// así queda constancia de que el prestador llegó y de que el trabajo terminó. Con 5 intentos
// incorrectos se bloquea y se avisa al cliente y al equipo; entonces el cliente lo marca él.
type Resultado = { ok: boolean; motivo?: 'pin_incorrecto' | 'bloqueado' | 'estado'; intentos_restantes?: number; status?: string };

export default function PinTrabajo() {
  const { id, etapa } = useLocalSearchParams<{ id: string; etapa: 'inicio' | 'cierre' }>();
  const [e, setE] = useState<Entrada | null | undefined>(undefined);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [bloqueado, setBloqueado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const inicio = etapa !== 'cierre';

  useEffect(() => {
    supabase.rpc('bandeja_prestador').then(({ data }) => setE((data ?? []).find((r) => r.id === id) ?? null));
  }, [id]);

  if (e === undefined) return <Screen header={<AppBar title="PIN" />}><View className="items-center py-10"><ActivityIndicator color={colors.primary} /></View></Screen>;
  const esperado = inicio ? 'scheduled' : 'in_progress';
  if (e === null || e.status !== esperado) {
    return (
      <Screen header={<AppBar title="PIN" />}>
        <Note tone="warning">{e?.status === 'in_progress' && inicio ? 'Este trabajo ya está en curso.' : e?.status === 'completed' ? 'Este trabajo ya terminó.' : 'Esta cita ya no está en ese paso.'}</Note>
        <Button variant="secondary" onPress={() => router.back()}>Volver</Button>
      </Screen>
    );
  }
  const nombre = primerNombre(e.cliente);

  async function enviar(valor = pin) {
    if (valor.length !== 4 || enviando) return;
    setEnviando(true);
    setError(null);
    const { data, error } = await supabase.rpc(inicio ? 'iniciar_trabajo' : 'terminar_trabajo', { p_request_id: id, p_pin: valor });
    setEnviando(false);
    if (error) return setError(error.code === 'P0002' ? `Esta cita no tiene PIN. Pide a ${nombre} que lo marque desde su app, o escríbenos.` : 'No hay conexión con el servidor. Intenta de nuevo.');
    const r = data as Resultado;
    if (r.ok) {
      return router.dismissTo({
        pathname: '/prestador',
        params: { aviso: inicio ? `Iniciaste el trabajo con ${nombre}.` : `¡Listo! Terminaste el trabajo con ${nombre}. Le pedimos que registre su pago y te califique.`, pestana: inicio ? 'activas' : 'historial' },
      });
    }
    setPin('');
    if (r.motivo === 'bloqueado') {
      setBloqueado(true);
      return setError(`Se bloqueó por intentos incorrectos. Avisamos a ${nombre}: puede marcarlo desde su app.`);
    }
    if (r.motivo === 'estado') return setError('Esta cita ya cambió. Vuelve a abrirla.');
    setError(`Ese no es el PIN. ${r.intentos_restantes === 1 ? 'Te queda 1 intento.' : `Te quedan ${r.intentos_restantes} intentos.`}`);
  }

  return (
    <Screen
      header={<AppBar title={inicio ? 'Iniciar trabajo' : 'Terminar trabajo'} />}
      footer={
        <BottomBar>
          <Button onPress={() => enviar()} disabled={pin.length !== 4 || bloqueado} loading={enviando}>{inicio ? 'Iniciar trabajo' : 'Terminar trabajo'}</Button>
        </BottomBar>
      }
    >
      <View className="h-14 w-14 items-center justify-center rounded-full bg-primary-soft"><KeyRound size={26} color={colors.primary} /></View>
      <Title subtitle={inicio
        ? `${nombre} lo ve en su app, en el detalle de la cita. Así queda registrado que llegaste y empezaste.`
        : `Pídeselo cuando el trabajo esté terminado. ${nombre} lo ve en su app; al escribirlo, le pediremos que registre su pago y te califique.`}>
        {inicio ? `Pide a ${nombre} su PIN de inicio` : `Pide a ${nombre} su PIN de cierre`}
      </Title>
      <OTPInput value={pin} length={4} onChange={(v) => { setPin(v.replace(/\D/g, '')); setError(null); }} onComplete={enviar} error={!!error} />
      {error ? <Note tone={bloqueado ? 'warning' : 'error'}>{error}</Note> : null}
      <Text className="font-sans text-xs text-muted-foreground">Nunca le pidas el PIN por adelantado ni por mensaje: solo en persona.</Text>
    </Screen>
  );
}
