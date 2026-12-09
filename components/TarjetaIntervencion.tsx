// Tarjeta de una intervención pendiente: dónde es, qué sensor y por qué se abrió
// La franja de la izquierda toma el color del estado del sensor (o verde si es del centro completo)
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { colores, sombraTarjeta } from "../utils/colores";
import { ESTADOS_SENSOR, haceCuanto, POSICIONES, sinLecturas } from "../utils/format";
import ChipEstado, { ChipCentroCompleto } from "./ChipEstado";

export default function TarjetaIntervencion({ intervencion, centro, sensor, onPress }) {
  const colorAcento = sensor ? (ESTADOS_SENSOR[sensor.status]?.color ?? colores.brand) : colores.brand;
  const nombreCentro = centro?.name ?? `Centro ${intervencion.site_id}`;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Intervención ${intervencion.id} en ${nombreCentro}`}
      className="mb-3 overflow-hidden rounded-2xl bg-surface active:opacity-90"
      style={sombraTarjeta}
    >
      <View className="flex-row">
        <View style={{ width: 5, backgroundColor: colorAcento }} />
        <View className="flex-1 p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-bold uppercase tracking-wider text-brand">#{intervencion.id}</Text>
            <View className="flex-row items-center">
              <Ionicons name="time-outline" size={13} color={colores.gris} />
              <Text className="ml-1 text-xs text-gray-500">{haceCuanto(intervencion.created_at)}</Text>
            </View>
          </View>

          <Text className="mt-1 text-lg font-bold text-brand-dark">{nombreCentro}</Text>
          <Text className="text-sm text-gray-600">
            {sensor
              ? `${sensor.sensor_name} · ${POSICIONES[sensor.position] ?? sensor.position}`
              : "Revisión de todo el centro"}
          </Text>

          <Text className="mt-2 text-[15px] leading-5 text-gray-800" numberOfLines={2}>
            {intervencion.reason}
          </Text>

          <View className="mt-3 flex-row items-center justify-between">
            {sensor ? <ChipEstado estado={sensor.status} sinLecturas={sinLecturas(sensor)} /> : <ChipCentroCompleto />}
            <View className="flex-row items-center">
              <Text className="text-sm font-semibold text-brand">Ver detalle</Text>
              <Ionicons name="chevron-forward" size={16} color={colores.brand} />
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
