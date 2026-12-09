// Fila de un sensor dentro de un centro: estado, última lectura y dónde cae respecto de su rango
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { colores } from "../utils/colores";
import {
  ESTADOS_SENSOR,
  formatearNumero,
  formatearProfundidad,
  haceCuanto,
  POSICIONES,
  sinLecturas,
} from "../utils/format";
import BarraRango from "./BarraRango";

export default function FilaSensor({ sensor, nuevo = false, ultima = false, onPress }) {
  const info = ESTADOS_SENSOR[sensor.status] ?? ESTADOS_SENSOR.ok;
  const esperando = sinLecturas(sensor);
  const color = esperando ? colores.brandLight : info.color;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${sensor.sensor_name}, ${esperando ? "sin lecturas aún" : info.label}`}
      className={`flex-row items-center px-4 py-3 active:bg-white/70 ${ultima ? "" : "border-b border-brand-gray/70"} ${nuevo ? "bg-brand-light/20" : ""}`}
    >
      <View className="mr-3 h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: `${color}33` }}>
        <Ionicons name={esperando ? "hourglass-outline" : info.icono} size={20} color={esperando ? colores.brand : color} />
      </View>

      <View className="flex-1 pr-3">
        <View className="flex-row items-center">
          <Text className="shrink text-base font-bold text-brand-dark" numberOfLines={1}>
            {sensor.sensor_name}
          </Text>
          {nuevo ? (
            <View className="ml-2 rounded-full bg-brand px-2 py-0.5">
              <Text className="text-[10px] font-extrabold uppercase text-white">Nuevo</Text>
            </View>
          ) : null}
        </View>
        <Text className="text-xs text-gray-500">
          {POSICIONES[sensor.position] ?? sensor.position} · {formatearProfundidad(sensor.depth)} m ·{" "}
          {esperando ? "sin lecturas aún" : haceCuanto(sensor.last_reading.at)}
        </Text>
        <BarraRango min={sensor.oxygen_min} max={sensor.oxygen_max} valor={sensor.last_reading?.value} color={color} />
      </View>

      <View className="items-end">
        <Text className={`text-xl font-extrabold ${esperando ? "text-gray-400" : info.valorTexto}`}>
          {esperando ? "—" : formatearNumero(sensor.last_reading.value)}
        </Text>
        <Text className="text-[11px] text-gray-500">mg/L</Text>
      </View>
    </Pressable>
  );
}
