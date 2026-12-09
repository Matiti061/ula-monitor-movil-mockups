// Botón flotante (FAB) para agregar: el "+" deja claro que agrega algo y la etiqueta dice qué
// Se levanta solo cuando aparece un snackbar, para no quedar tapado
import Ionicons from "@expo/vector-icons/Ionicons";
import { Animated, Pressable, Text } from "react-native";
import { useSnackbar } from "../context/SnackbarContext";
import { sombraFlotante } from "../utils/colores";

export default function Fab({ etiqueta = null, icono = null, onPress, descripcion = null }) {
  const { elevacionFab } = useSnackbar();
  const nombreIcono = icono || "add";

  return (
    <Animated.View style={{ position: "absolute", right: 16, bottom: 16, transform: [{ translateY: elevacionFab }] }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={descripcion ?? etiqueta ?? "Agregar"}
        className={`h-14 flex-row items-center justify-center rounded-2xl bg-brand-dark active:bg-brand ${etiqueta ? "pl-4 pr-5" : "w-14"}`}
        style={sombraFlotante}
      >
        <Ionicons name={nombreIcono} size={28} color="#ffffff" />
        {etiqueta ? <Text className="ml-1.5 text-base font-bold text-white">{etiqueta}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}
