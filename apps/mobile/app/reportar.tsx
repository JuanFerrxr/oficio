import { useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CircleCheck, Flag, ShieldAlert } from 'lucide-react-native';
import { AppBar, BottomBar, Button, Chip, Note, Screen, TextField, Title } from '@/components/ui';
import { MODO_BETA, SOPORTE_WHATSAPP, abrirSoporte } from '@/features/beta';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';

// Sprint 6 · Reportar a alguien (desde su perfil o desde el chat). Llega al equipo como aviso y
// queda en la vista reportes_abiertos de Studio. La otra persona no se entera de quién la reportó.
const MOTIVOS = [
  { value: 'no_se_presento', label: 'No se presentó' },
  { value: 'cobro_distinto', label: 'Cobró distinto a lo acordado' },
  { value: 'mal_trato', label: 'Mal trato' },
  { value: 'acoso', label: 'Acoso o insinuaciones' },
  { value: 'fraude', label: 'Fraude o engaño' },
  { value: 'contenido', label: 'Fotos o mensajes inapropiados' },
  { value: 'otro', label: 'Otro' },
] as const;
type Motivo = (typeof MOTIVOS)[number]['value'];

export default function Reportar() {
  const { target, request, nombre } = useLocalSearchParams<{ target: string; request?: string; nombre?: string }>();
  const [motivo, setMotivo] = useState<Motivo | null>(null);
  const [detalle, setDetalle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const quien = nombre || 'esta persona';

  async function enviar() {
    if (!motivo) return setError('Elige un motivo');
    if (motivo === 'otro' && !detalle.trim()) return setError('Cuéntanos qué pasó');
    setEnviando(true);
    setError(null);
    const { error } = await supabase.rpc('reportar', {
      p_target: target, p_request_id: request || undefined, p_motivo: motivo, p_detalle: detalle.trim() || undefined,
    });
    setEnviando(false);
    if (error) return setError(error.message || 'No se pudo enviar. Intenta de nuevo.');
    setListo(true);
  }

  if (listo) {
    return (
      <Screen header={<AppBar title="Reporte enviado" />} footer={<BottomBar><Button onPress={() => router.back()}>Listo</Button></BottomBar>}>
        <View className="items-center gap-3 pt-10">
          <CircleCheck size={44} color={colors.success} />
          <Text className="text-center font-display text-2xl text-foreground">Gracias por avisarnos</Text>
          <Text className="text-center font-sans text-base text-muted-foreground">
            {`El equipo de Oficio lo va a revisar${MODO_BETA ? ' y, si hace falta, te escribiremos por WhatsApp' : ''}. ${quien === 'esta persona' ? 'Esa persona' : quien} no sabrá que fuiste tú.`}
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      header={<AppBar title={`Reportar a ${quien}`} />}
      footer={<BottomBar><Button variant="destructive" icon={Flag} onPress={enviar} loading={enviando}>Enviar reporte</Button></BottomBar>}
    >
      <Title subtitle={`Solo lo ve el equipo de Oficio. ${quien === 'esta persona' ? 'Esa persona' : quien} no sabrá quién la reportó.`}>¿Qué pasó?</Title>
      <View className="flex-row flex-wrap gap-2">
        {MOTIVOS.map((m) => <Chip key={m.value} selected={motivo === m.value} onPress={() => { setMotivo(m.value); setError(null); }}>{m.label}</Chip>)}
      </View>
      <TextField label={motivo === 'otro' ? 'Cuéntanos qué pasó' : 'Cuéntanos qué pasó (opcional)'} value={detalle}
        onChangeText={(t) => { setDetalle(t); setError(null); }} multiline maxLength={1000}
        placeholder="Cuándo pasó y qué fue lo que pasó. Entre más claro, más rápido lo revisamos." testID="detalle-reporte" />
      {error ? <Note tone="error">{error}</Note> : null}
      <Note tone="warning" icon={ShieldAlert}>Si estás en peligro, llama al 911.</Note>
      {SOPORTE_WHATSAPP ? (
        <Text className="text-center font-sans-semibold text-sm text-primary" onPress={() => abrirSoporte(`Hola, necesito ayuda urgente con un servicio de Oficio (${quien}).`)}>
          ¿Es urgente? Escríbenos por WhatsApp
        </Text>
      ) : null}
    </Screen>
  );
}
