import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppBar, BottomBar, Button, Chip, Note, Screen, TextField } from '@/components/ui';
import { diaRelativo, hora, isoDe, primerNombre } from '@/features/cliente/formato';
import { type Entrada } from '@/features/prestador/bandeja';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';

// Sprint 6 · El prestador cancela una cita confirmada (o retira su cotización). El motivo y el
// mensaje le llegan al cliente en un aviso, y si la cita ya estaba confirmada se avisa también al
// equipo: cancelar citas confirmadas cuenta en la evaluación de la beta.
// Los motivos usan los valores que ya acepta la base (cancel_reason_t).
const MOTIVOS = [
  { value: 'schedule', label: 'Ya no puedo a esa hora', nota: 'Me surgió otro compromiso a esa hora.' },
  { value: 'price', label: 'El trabajo es distinto a lo que coticé', nota: 'Por lo que me contaste, el trabajo es más grande de lo que coticé.' },
  { value: 'other', label: 'Tuve un imprevisto', nota: '' },
] as const;
type Motivo = (typeof MOTIVOS)[number]['value'];

export default function CancelarCita() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [e, setE] = useState<Entrada | null | undefined>(undefined);
  const [motivo, setMotivo] = useState<Motivo | null>(null);
  const [nota, setNota] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    supabase.rpc('bandeja_prestador').then(({ data }) => setE((data ?? []).find((r) => r.id === id) ?? null));
  }, [id]);

  if (e === undefined) return <Screen header={<AppBar title="Cancelar" />}><View className="items-center py-10"><ActivityIndicator color={colors.primary} /></View></Screen>;
  if (e === null || !['accepted', 'scheduled'].includes(e.status)) {
    return (
      <Screen header={<AppBar title="Cancelar" />}>
        <Note tone="warning">Esta cita ya no se puede cancelar desde aquí. Si el trabajo ya empezó, escríbenos.</Note>
        <Button variant="secondary" onPress={() => router.back()}>Volver</Button>
      </Screen>
    );
  }
  const nombre = primerNombre(e.cliente);
  const confirmada = e.status === 'scheduled';

  async function cancelar() {
    if (!motivo) return setError('Elige un motivo');
    if (!nota.trim()) return setError(`Escribe un mensaje para ${nombre}: lo va a recibir en su aviso`);
    setEnviando(true);
    setError(null);
    const { error } = await supabase.rpc('transition_request', {
      p_request_id: e!.id, p_to: 'cancelled', p_cancel_reason: motivo, p_note: nota.trim().slice(0, 500),
    });
    setEnviando(false);
    if (error) return setError('No se pudo cancelar. Intenta de nuevo.');
    router.dismissTo({ pathname: '/prestador', params: { aviso: `Cancelaste ${confirmada ? 'la cita' : 'tu cotización'} con ${nombre}. Ya le avisamos.`, pestana: 'historial' } });
  }

  return (
    <Screen
      header={<AppBar title={confirmada ? `Cancelar la cita con ${nombre}` : 'Retirar mi cotización'} />}
      footer={<BottomBar><Button variant="destructive" onPress={cancelar} loading={enviando}>{confirmada ? 'Cancelar la cita' : 'Retirar cotización'}</Button></BottomBar>}
    >
      <Text className="font-sans text-sm text-muted-foreground">
        {[e.servicio ?? e.categoria, e.scheduled_at ? `${diaRelativo(isoDe(e.scheduled_at))} ${hora(e.scheduled_at)}` : null].filter(Boolean).join(' · ')}
      </Text>
      {confirmada ? (
        <Note tone="warning">{`${nombre} ya apartó ese horario. Cancela solo si de verdad no puedes ir, y avísale cuanto antes.`}</Note>
      ) : null}
      <View className="gap-2">
        <Text className="font-sans-semibold text-sm text-foreground">¿Qué pasó?</Text>
        <View className="flex-row flex-wrap gap-2">
          {MOTIVOS.map((m) => (
            <Chip key={m.value} selected={motivo === m.value} onPress={() => { setMotivo(m.value); setError(null); if (!nota.trim() && m.nota) setNota(m.nota); }}>{m.label}</Chip>
          ))}
        </View>
      </View>
      <TextField label={`Mensaje para ${nombre}`} value={nota} onChangeText={(t) => { setNota(t); setError(null); }}
        multiline maxLength={500} placeholder="Lo siento, se me descompuso la camioneta. ¿Te parece si lo vemos el jueves?" testID="nota-cancelacion" />
      {error ? <Note tone="error">{error}</Note> : null}
    </Screen>
  );
}
