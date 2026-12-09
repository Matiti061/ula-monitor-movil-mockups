// Insignia con el estado de un sensor (mismos colores del Dashboard web)
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { colores } from "../utils/colores";
import { ESTADOS_SENSOR } from "../utils/format";

export default function ChipEstado({ estado, sinLecturas = false }) {
  // Sensor recién registrado: todavía no manda datos, pero no es una falla
  if (sinLecturas) {
    return (
      <View className="flex-row items-center self-start rounded-full border border-brand-light bg-white px-2.5 py-1">
        <View className="mr-1.5 h-2 w-2 rounded-full bg-brand-light" />
        <Text className="text-xs font-bold text-brand-dark">Esperando primera lectura</Text>
      </View>
    );
  }

  const info = ESTADOS_SENSOR[estado] ?? ESTADOS_SENSOR.ok;
  return (
    <View className={`flex-row items-center self-start rounded-full px-2.5 py-1 ${info.chip}`}>
      <View className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: info.color }} />
      <Text className={`text-xs font-bold ${info.chipTexto}`}>{info.label}</Text>
    </View>
  );
}

// Para intervenciones que no apuntan a un sensor sino al centro completo
export function ChipCentroCompleto() {
  return (
    <View className="flex-row items-center self-start rounded-full bg-brand-dark/10 px-2.5 py-1">
      <Ionicons name="business-outline" size={12} color={colores.brandDark} />
      <Text className="ml-1 text-xs font-bold text-brand-dark">Centro completo</Text>
    </View>
  );
}
