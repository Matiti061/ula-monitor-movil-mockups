// Mensaje para listas vacías o cargas fallidas, con un ícono grande y una acción opcional
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { colores } from "../utils/colores";

export default function EstadoVacio({ icono = null, titulo, mensaje = null, accion = null, error = false }) {
  return (
    <View className="items-center px-6 py-12">
      <View className={`h-20 w-20 items-center justify-center rounded-full ${error ? "bg-red-100" : "bg-surface"}`}>
        <Ionicons
          name={icono || "checkmark-done-outline"}
          size={38}
          color={error ? colores.dangerDark : colores.brand}
        />
      </View>
      <Text className="mt-4 text-center text-lg font-bold text-brand-dark">{titulo}</Text>
      {mensaje ? <Text className="mt-1 text-center text-[15px] leading-5 text-gray-600">{mensaje}</Text> : null}
      {accion ? <View className="mt-5">{accion}</View> : null}
    </View>
  );
}
