// Botones con la misma estructura del panel web (.btn-primary, .btn-secondary, .btn-danger)
import Ionicons from "@expo/vector-icons/Ionicons";
import { ActivityIndicator, Pressable, Text } from "react-native";
import { colores } from "../utils/colores";

const VARIANTES = {
  primario: { caja: "bg-brand active:bg-brand-dark", texto: "text-white", color: "#ffffff" },
  secundario: {
    caja: "border border-brand-light bg-white active:bg-surface",
    texto: "text-brand-dark",
    color: colores.brandDark,
  },
  peligro: { caja: "bg-danger active:bg-danger-dark", texto: "text-white", color: "#ffffff" },
  peligroSuave: {
    caja: "border border-red-300 bg-red-50 active:bg-red-100",
    texto: "text-danger-dark",
    color: colores.dangerDark,
  },
};

export default function Boton({
  titulo,
  onPress,
  variante = "primario",
  icono = null,
  cargando = false,
  deshabilitado = false,
  className = "",
}) {
  const estilo = VARIANTES[variante] ?? VARIANTES.primario;
  const inactivo = deshabilitado || cargando;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      className={`h-12 flex-row items-center justify-center rounded-xl px-5 ${estilo.caja} ${deshabilitado ? "opacity-50" : ""} ${className}`}
    >
      {cargando ? (
        <ActivityIndicator size="small" color={estilo.color} />
      ) : icono ? (
        <Ionicons name={icono} size={20} color={estilo.color} />
      ) : null}
      <Text className={`text-base font-bold ${estilo.texto} ${cargando || icono ? "ml-2" : ""}`}>{titulo}</Text>
    </Pressable>
  );
}
