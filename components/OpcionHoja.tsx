// Fila seleccionable dentro de un bottom sheet (funciona como un radio button)
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { colores } from "../utils/colores";

export default function OpcionHoja({
  titulo,
  detalle = null,
  icono = null,
  contador = null,
  seleccionada = false,
  deshabilitada = false,
  onPress,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={deshabilitada}
      accessibilityRole="radio"
      accessibilityState={{ checked: seleccionada, disabled: deshabilitada }}
      className={`mb-1 flex-row items-center rounded-xl px-3 py-3 active:bg-surface ${seleccionada ? "bg-brand-light/20" : ""} ${deshabilitada ? "opacity-40" : ""}`}
    >
      {icono ? (
        <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-surface">
          <Ionicons name={icono} size={20} color={colores.brandDark} />
        </View>
      ) : null}
      <View className="flex-1">
        <Text className="text-base font-semibold text-brand-dark">{titulo}</Text>
        {detalle ? <Text className="text-sm text-gray-500">{detalle}</Text> : null}
      </View>
      {contador !== null ? (
        <View className="mr-3 min-w-[28px] items-center rounded-full bg-surface px-2 py-0.5">
          <Text className="text-sm font-bold text-brand-dark">{contador}</Text>
        </View>
      ) : null}
      <Ionicons
        name={seleccionada ? "radio-button-on" : "radio-button-off"}
        size={22}
        color={seleccionada ? colores.brand : colores.grisClaro}
      />
    </Pressable>
  );
}
