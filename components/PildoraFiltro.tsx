// Botón tipo píldora del encabezado. Muestra el filtro u orden actual y abre su bottom sheet
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text } from "react-native";
import { colores } from "../utils/colores";

export default function PildoraFiltro({ icono, texto, activo = false, onPress }) {
  const colorIcono = activo ? "#ffffff" : colores.brandLight;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Abre las opciones"
      className={`mr-2 flex-row items-center rounded-full px-3.5 py-2 active:opacity-80 ${activo ? "bg-brand" : "bg-white/10"}`}
      style={{ maxWidth: 230 }}
    >
      <Ionicons name={icono} size={16} color={colorIcono} />
      <Text className="mx-1.5 text-sm font-semibold text-white" numberOfLines={1} style={{ flexShrink: 1 }}>
        {texto}
      </Text>
      <Ionicons name="chevron-down" size={14} color={colorIcono} />
    </Pressable>
  );
}
