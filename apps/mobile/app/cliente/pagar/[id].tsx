import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Banknote, CircleCheck } from 'lucide-react-native';
import { AppBar, Avatar, BottomBar, Button, Chip, Note, Screen, TextField } from '@/components/ui';
import { ORDEN_PAGOS, PAGO_DETALLE, pesos, primerNombre, type FormaPago } from '@/features/cliente/formato';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';
import type { Seguimiento } from '../solicitud/[id]';

// Sprint 6 · "Págale a X $monto". El trabajo ya terminó (con el PIN de cierre, o lo marcó el
// cliente). El pago sigue fuera de la app: aquí solo se registra cuánto y cómo se pagó, para
// que ambos tengan constancia. Después, a calificar.
const NOMBRE_CORTO: Record<FormaPago, string> = { cash: 'Efectivo', transfer: 'Transferencia', card: 'Tarjeta' };

export default function Pagar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [s, setS] = useState<Seguimiento | null | undefined>(undefined);
  const [monto, setMonto] = useState('');
  const [forma, setForma] = useState<FormaPago | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => {
    const { data } = await supabase.rpc('seguimiento_solicitud', { p_request_id: id });
    const x = (data as Seguimiento | null) ?? null;
    setS(x);
    if (x) {
      const acordado = x.final_price_mxn ?? x.quoted_price_mxn;
      if (acordado != null) setMonto(String(Math.round(Number(acordado))));
      setForma(x.pago_forma ?? ORDEN_PAGOS.find((p) => x.formas_pago?.includes(p)) ?? 'cash');
    }
  }, [id]);
  useEffect(() => { cargar(); }, [cargar]);

  const irACalificar = () => router.replace({ pathname: '/cliente/calificar/[id]', params: { id } });

  if (s === undefined) return <Screen header={<AppBar title="Pagar" />}><View className="items-center py-10"><ActivityIndicator color={colors.primary} /></View></Screen>;
  if (s === null || s.status !== 'completed') {
    return (
      <Screen header={<AppBar title="Pagar" />}>
        <Note tone="warning">Podrás registrar tu pago cuando el trabajo esté terminado.</Note>
        <Button variant="secondary" onPress={() => router.back()}>Volver</Button>
      </Screen>
    );
  }

  const nombre = primerNombre(s.provider_name);
  const acordado = s.quoted_price_mxn;

  if (s.pago_registrado_at) {
    return (
      <Screen header={<AppBar title="Pago registrado" />}
        footer={!s.mi_calificacion ? <BottomBar><Button variant="accent" onPress={irACalificar}>{`Calificar a ${nombre}`}</Button></BottomBar> : undefined}>
        <View className="items-center gap-3 pt-8">
          <CircleCheck size={44} color={colors.success} />
          <Text className="text-center font-display text-2xl text-foreground">{`Registraste ${pesos(s.final_price_mxn)}`}</Text>
          <Text className="text-center font-sans text-base text-muted-foreground">{`${s.pago_forma ? NOMBRE_CORTO[s.pago_forma] : ''} · ${nombre} ya tiene la constancia.`}</Text>
        </View>
      </Screen>
    );
  }

  async function registrar() {
    const n = Number(monto);
    if (!monto || !Number.isFinite(n) || n < 0 || n > 100000) return setError('Escribe un monto entre $0 y $100,000');
    if (!forma) return setError('Elige cómo le pagaste');
    setError(null);
    setEnviando(true);
    const { error } = await supabase.rpc('registrar_pago', { p_request_id: s!.id, p_monto: n, p_forma: forma });
    setEnviando(false);
    if (error) return setError(error.message || 'No se pudo guardar. Intenta de nuevo.');
    if (s!.mi_calificacion) return router.back();
    irACalificar();
  }

  const distinto = acordado != null && monto !== '' && Number(monto) !== Math.round(Number(acordado));

  return (
    <Screen
      header={<AppBar title="Pagar" />}
      footer={
        <BottomBar helper="Oficio no cobra comisión durante la beta.">
          <Button onPress={registrar} loading={enviando} icon={Banknote}>Ya le pagué</Button>
        </BottomBar>
      }
    >
      <View className="items-center gap-2 rounded-2xl border border-border bg-card p-5" testID="pagale">
        <Avatar name={s.provider_name} id={s.provider_id} uri={s.provider_avatar} size="lg" />
        <Text className="font-sans text-base text-muted-foreground">{`Págale a ${nombre}`}</Text>
        <Text className="font-display text-4xl text-foreground">{pesos(acordado)}</Text>
        <Text className="text-center font-sans text-sm text-muted-foreground">{`Es lo que acordaron por ${s.servicio.toLowerCase()}. El pago es directo con ${nombre}.`}</Text>
      </View>

      <View className="gap-2">
        <Text className="font-sans-semibold text-sm text-foreground">¿Cómo le pagaste?</Text>
        <View className="flex-row flex-wrap gap-2">
          {ORDEN_PAGOS.map((p) => <Chip key={p} selected={forma === p} onPress={() => { setForma(p); setError(null); }}>{NOMBRE_CORTO[p]}</Chip>)}
        </View>
        {forma ? <Text className="font-sans text-xs text-muted-foreground">{PAGO_DETALLE[forma].detalle(nombre)}</Text> : null}
      </View>

      <TextField label="¿Cuánto le pagaste?" prefix="$" value={monto} onChangeText={(t) => { setMonto(t.replace(/\D/g, '').slice(0, 6)); setError(null); }}
        keyboardType="number-pad" testID="monto-pagado" />
      {distinto ? <Note tone="warning">{`Es distinto a lo que cotizó (${pesos(acordado)}). Si te cobró de más sin acordarlo, puedes reportarlo desde su perfil.`}</Note> : null}
      {error ? <Note tone="error">{error}</Note> : null}

      <Pressable onPress={irACalificar} className="items-center py-2" accessibilityRole="button">
        <Text className="font-sans-semibold text-sm text-muted-foreground">Registrarlo después</Text>
      </Pressable>
    </Screen>
  );
}
