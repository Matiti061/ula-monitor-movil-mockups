// Aviso rojo para mostrar en pantalla lo que respondió el API (409, 400, 403...)
// Mismo estilo que .alert-error del panel web
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { colores } from "../utils/colores";

export default function AvisoError({ titulo, mensaje = null, children = null }) {
  return (
    <View accessibilityRole="alert" className="flex-row rounded-xl border border-red-300 bg-red-50 p-3">
      <Ionicons name="alert-circle" size={20} color={colores.dangerDark} />
      <View className="ml-2.5 flex-1">
        <Text className="font-bold text-red-800">{titulo}</Text>
        {mensaje ? <Text className="mt-0.5 text-sm leading-5 text-red-700">{mensaje}</Text> : null}
        {children}
      </View>
    </View>
  );
}
