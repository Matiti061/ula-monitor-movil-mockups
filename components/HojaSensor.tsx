// Detalle rápido de un sensor, dentro de un bottom sheet (se abre al tocar un sensor en el centro)
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { colores } from "../utils/colores";
import {
  ESTADOS_SENSOR,
  formatearFecha,
  formatearNumero,
  formatearOxigeno,
  formatearProfundidad,
  haceCuanto,
  POSICIONES,
  sinLecturas,
} from "../utils/format";
import BarraRango from "./BarraRango";
import ChipEstado from "./ChipEstado";

function Dato({ titulo, valor, detalle = null }) {
  return (
    <View className="flex-1 rounded-xl bg-surface p-3">
      <Text className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">{titulo}</Text>
      <Text className="mt-0.5 text-lg font-bold text-brand-dark">{valor}</Text>
      {detalle ? <Text className="text-xs text-gray-500">{detalle}</Text> : null}
    </View>
  );
}

export default function HojaSensor({ sensor, pendientes = [], onVerIntervencion }) {
  if (!sensor) return null;

  const esperando = sinLecturas(sensor);
  const color = esperando ? colores.brandLight : (ESTADOS_SENSOR[sensor.status]?.color ?? colores.brand);

  return (
    <View className="px-2 pb-2">
      <ChipEstado estado={sensor.status} sinLecturas={esperando} />

      <View className="mt-3 flex-row gap-2">
        <Dato
          titulo="Última lectura"
          valor={esperando ? "—" : formatearOxigeno(sensor.last_reading.value)}
          detalle={
            esperando
              ? "Todavía no transmite"
              : `${haceCuanto(sensor.last_reading.at)} · ${formatearFecha(sensor.last_reading.at)}`
          }
        />
        <Dato
          titulo="Rango aceptable"
          valor={`${formatearNumero(sensor.oxygen_min)}–${formatearNumero(sensor.oxygen_max)}`}
          detalle="mg/L"
        />
      </View>
      <View className="mt-2 flex-row gap-2">
        <Dato titulo="Profundidad" valor={`${formatearProfundidad(sensor.depth)} m`} />
        <Dato titulo="Posición" valor={POSICIONES[sensor.position] ?? sensor.position} />
      </View>

      <View className="mt-2 rounded-xl bg-surface px-3 pb-3 pt-2">
        <BarraRango min={sensor.oxygen_min} max={sensor.oxygen_max} valor={sensor.last_reading?.value} color={color} />
      </View>

      {pendientes.length > 0 ? (
        <View className="mt-4">
          <Text className="mb-2 text-sm font-bold text-brand-dark">Intervenciones abiertas de este sensor</Text>
          {pendientes.map((i) => (
            <Pressable
              key={i.id}
              onPress={() => onVerIntervencion(i)}
              accessibilityRole="button"
              className="mb-2 flex-row items-center rounded-xl border border-brand-light bg-white p-3 active:bg-surface"
            >
              <View className="flex-1 pr-2">
                <Text className="text-xs font-bold text-brand">
                  #{i.id} · {haceCuanto(i.created_at)}
                </Text>
                <Text className="text-sm text-gray-800" numberOfLines={2}>
                  {i.reason}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colores.brand} />
            </Pressable>
          ))}
        </View>
      ) : (
        <Text className="mt-4 text-sm text-gray-500">No hay intervenciones abiertas para este sensor.</Text>
      )}
    </View>
  );
}
