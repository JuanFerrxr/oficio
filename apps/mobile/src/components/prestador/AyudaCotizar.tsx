import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, Plus, Sparkles, Wrench } from 'lucide-react-native';
import { Badge, Button, Note } from '@/components/ui';
import { pedirAyudaCotizar, type AyudaCotizar as Ayuda, type EstadoIA } from '@/features/ia/ia';
import { colors } from '@/theme/colors';

// Sprint 5B · Ayuda para cotizar (B5). Con la solicitud y sus fotos, la IA le prepara al prestador
// un resumen, lo que probablemente debe llevar, preguntas para el cliente y un borrador del mensaje.
// Nada se aplica solo, y el precio siempre lo pone el prestador.
type Props = {
  estado: EstadoIA | null;
  requestId: string;
  cliente: string;
  mensaje: string;
  onMensaje: (texto: string) => void;
};

export function AyudaCotizar(p: Props) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [a, setA] = useState<Ayuda | null>(null);
  const [modo, setModo] = useState<'real' | 'demo' | null>(null);
  const [usado, setUsado] = useState(false);
  const [agregadas, setAgregadas] = useState<string[]>([]);

  if (!p.estado || p.estado.asistente === 'apagado') return null;

  async function pedir() {
    setCargando(true);
    setError(null);
    const r = await pedirAyudaCotizar(p.requestId);
    setCargando(false);
    if ('error' in r) return setError(r.error);
    setA(r.ayuda);
    setModo(r.modo);
    setUsado(false);
    setAgregadas([]);
  }

  function agregarPregunta(q: string) {
    const base = p.mensaje.trim();
    p.onMensaje((base ? `${base} ${q}` : q).slice(0, 500));
    setAgregadas([...agregadas, q]);
  }

  const preguntas = (a?.preguntas ?? []).filter((q) => !agregadas.includes(q));

  return (
    <View className="gap-3 rounded-2xl border border-primary-soft bg-card p-4" testID="ayuda-cotizar">
      <View className="flex-row items-center gap-2">
        <Sparkles size={18} color={colors.primary} />
        <Text className="flex-1 font-sans-semibold text-base text-foreground">Ayuda para cotizar</Text>
        {(modo ?? p.estado.asistente) === 'demo' ? <Badge tone="warning">Modo demo</Badge> : null}
      </View>

      {!a ? (
        <>
          <Text className="font-sans text-sm text-muted-foreground">
            {`Leemos la solicitud y las fotos de ${p.cliente} y te preparamos un resumen, qué llevar, qué preguntarle y un mensaje. El precio lo pones tú.`}
          </Text>
          <Button size="sm" variant="secondary" icon={Sparkles} onPress={pedir} loading={cargando}>Preparar mi respuesta</Button>
        </>
      ) : (
        <>
          {a.aviso_seguridad ? <Note tone="warning">{a.aviso_seguridad}</Note> : null}

          {a.resumen.length ? (
            <View className="gap-1">
              <Text className="font-sans-semibold text-sm text-foreground">Lo que pide</Text>
              {a.resumen.map((x) => <Text key={x} className="font-sans text-sm text-foreground">{`• ${x}`}</Text>)}
            </View>
          ) : null}

          {a.materiales.length ? (
            <View className="gap-1.5">
              <Text className="font-sans-semibold text-sm text-foreground">Quizá necesites llevar</Text>
              <View className="flex-row flex-wrap gap-2">
                {a.materiales.map((m) => (
                  <View key={m} className="flex-row items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5">
                    <Wrench size={13} color={colors.primary} />
                    <Text className="font-sans text-xs text-foreground">{m}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {preguntas.length ? (
            <View className="gap-2">
              <Text className="font-sans-semibold text-sm text-foreground">{`Para cotizar mejor, pregúntale a ${p.cliente}:`}</Text>
              {preguntas.map((q) => (
                <Pressable key={q} accessibilityRole="button" accessibilityLabel={`Agregar al mensaje: ${q}`} onPress={() => agregarPregunta(q)}
                  className="flex-row items-center gap-2 rounded-xl border border-border px-3 py-2.5 active:opacity-80">
                  <Plus size={16} color={colors.primary} />
                  <Text className="flex-1 font-sans text-sm text-foreground">{q}</Text>
                </Pressable>
              ))}
              <Text className="font-sans text-xs text-muted-foreground">Toca una pregunta para agregarla a tu mensaje.</Text>
            </View>
          ) : null}

          {a.mensaje ? (
            <View className="gap-2">
              <Text className="font-sans-semibold text-sm text-foreground">Mensaje sugerido</Text>
              <View className="rounded-xl bg-background px-3 py-2.5">
                <Text className="font-sans text-sm text-foreground">{a.mensaje}</Text>
              </View>
              {usado ? (
                <View className="flex-row items-center gap-2">
                  <Check size={16} color={colors.success} />
                  <Text className="flex-1 font-sans text-sm text-foreground">Lo pusimos abajo: edítalo como quieras.</Text>
                </View>
              ) : (
                <View className="flex-row">
                  <Button size="sm" variant="secondary" onPress={() => { p.onMensaje(a.mensaje.slice(0, 500)); setUsado(true); }}>Usar este mensaje</Button>
                </View>
              )}
            </View>
          ) : null}

          <View className="flex-row items-center justify-between gap-2">
            <Text className="flex-1 font-sans text-xs text-muted-foreground">Hecho con IA. Revísalo antes de enviar; el precio siempre lo decides tú.</Text>
            <Button size="sm" variant="ghost" onPress={pedir} loading={cargando}>Otra vez</Button>
          </View>
        </>
      )}
      {error ? <Note tone="error">{error}</Note> : null}
    </View>
  );
}
