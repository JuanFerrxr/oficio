import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AppBar, Note, Screen } from '@/components/ui';
import { LEGAL } from '@/features/legal/textos';

// Sprint 6 · Aviso de privacidad y Términos de la beta, dentro de la app (también sin sesión,
// porque se aceptan al registrarse). El texto vive en features/legal/textos.ts.
export default function DocumentoLegal() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const d = LEGAL[doc === 'terminos' ? 'terminos' : 'aviso'];
  return (
    <Screen header={<AppBar title={d.titulo} />}>
      <Text className="font-sans text-xs text-muted-foreground">{`Versión ${d.version} · actualizado ${d.actualizado}`}</Text>
      {/\[[A-ZÁÉÍÓÚ0-9 ,]+\]/.test(JSON.stringify(d)) && __DEV__ ? <Note tone="warning">Borrador: faltan datos entre [corchetes] antes de publicar.</Note> : null}
      <Text className="font-sans text-base leading-6 text-foreground">{d.intro}</Text>
      {d.secciones.map((s) => (
        <View key={s.titulo} className="gap-2">
          <Text className="font-sans-bold text-base text-foreground">{s.titulo}</Text>
          {s.parrafos.map((p, i) => <Text key={i} className="font-sans text-sm leading-5 text-foreground">{p}</Text>)}
        </View>
      ))}
    </Screen>
  );
}
