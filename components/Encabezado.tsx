// Encabezado de las pantallas principales: franja verde oscura, como la barra lateral del panel web
// "derecha" recibe botones (ej. ordenar) y "children" lo que va debajo del título (ej. filtros)
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Encabezado({ titulo, subtitulo = null, derecha = null, children = null }) {
  const insets = useSafeAreaInsets();

  return (
    <View className="rounded-b-3xl bg-brand-dark px-5 pb-5" style={{ paddingTop: insets.top + 14 }}>
      {/* Círculos decorativos, igual que en el login del panel web (en una capa recortada aparte) */}
      <View className="absolute inset-0 overflow-hidden rounded-b-3xl" style={{ pointerEvents: "none" }}>
        <View className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand/20" />
        <View className="absolute -left-12 top-24 h-32 w-32 rounded-full bg-brand-light/10" />
      </View>

      <View className="flex-row items-center">
        <View className="flex-1 pr-3">
          <Text className="text-3xl font-extrabold text-white" accessibilityRole="header">
            {titulo}
          </Text>
          {subtitulo ? <Text className="mt-1 text-sm text-brand-light">{subtitulo}</Text> : null}
        </View>
        {derecha}
      </View>

      {children ? <View className="mt-4">{children}</View> : null}
    </View>
  );
}
