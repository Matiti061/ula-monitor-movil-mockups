// Perfil del centro: cada jaula o pontón se dibuja como una columna de agua y sus sensores
// aparecen a la profundidad real donde están instalados, con el color de su estado.
// Es la misma idea del "Perfil del centro" del panel web: se ve al tiro si el problema está arriba o en el fondo
import { Pressable, ScrollView, Text, View } from "react-native";
import { colores } from "../utils/colores";
import { ESTADOS_SENSOR, formatearProfundidad, nombreEstructura, POSICIONES, sinLecturas } from "../utils/format";

const ALTO = 200;

// Posición vertical de una profundidad dentro de la columna, dejando un poco de aire arriba y abajo
function alturaEn(profundidad, maxima) {
  return (profundidad / maxima) * ALTO * 0.84 + ALTO * 0.08;
}

export default function PerfilProfundidad({ sensores, onElegir }) {
  const maxima = Math.max(15, ...sensores.map((s) => s.depth ?? 0));
  const marcas = [0, 5, 10, 15, 20, 25, 30].filter((m) => m <= maxima);

  // Agrupa los sensores por estructura: primero las jaulas y luego los pontones
  const grupos = new Map();
  sensores.forEach((s) => {
    const nombre = nombreEstructura(s.sensor_name);
    if (!grupos.has(nombre)) grupos.set(nombre, []);
    grupos.get(nombre).push(s);
  });
  const estructuras = [...grupos.entries()].sort(([a, sa], [b, sb]) => {
    if (sa[0].position !== sb[0].position) return sa[0].position === "jaula" ? -1 : 1;
    return a.localeCompare(b);
  });

  return (
    <View className="flex-row">
      {/* Eje de profundidad */}
      <View style={{ width: 34, height: ALTO, marginTop: 22 }}>
        {marcas.map((m) => (
          <Text
            key={m}
            className="absolute right-1 text-[10px] font-semibold text-gray-500"
            style={{ top: alturaEn(m, maxima) - 7 }}
          >
            {m} m
          </Text>
        ))}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 4 }}>
        {estructuras.map(([nombre, lista]) => (
          <View key={nombre} className="mr-2.5" style={{ width: 86 }}>
            <Text className="mb-1.5 text-center text-xs font-bold text-brand-dark" numberOfLines={1}>
              {nombre}
            </Text>

            {/* Columna de agua: más oscura mientras más profundo */}
            <View className="overflow-hidden rounded-2xl" style={{ height: ALTO }}>
              <View style={{ flex: 1, backgroundColor: "#dcebe7" }} />
              <View style={{ flex: 1, backgroundColor: "#c3dcd5" }} />
              <View style={{ flex: 1, backgroundColor: "#a7cac0" }} />
              <View className="absolute left-0 right-0 bg-white/80" style={{ top: alturaEn(0, maxima) - 1, height: 3 }} />

              {lista.map((s) => {
                const color = sinLecturas(s) ? colores.brandLight : ESTADOS_SENSOR[s.status]?.color;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => onElegir(s)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`${s.sensor_name}, ${ESTADOS_SENSOR[s.status]?.label ?? ""}`}
                    className="absolute flex-row items-center"
                    style={{ top: alturaEn(s.depth, maxima) - 10, left: 8 }}
                  >
                    <View
                      className="h-5 w-5 rounded-full border-2 border-white"
                      style={{ backgroundColor: color }}
                    />
                    <Text className="ml-1 text-[11px] font-bold text-brand-dark">
                      {formatearProfundidad(s.depth)} m
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text className="mt-1 text-center text-[11px] text-gray-500">
              {POSICIONES[lista[0].position] ?? lista[0].position}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
