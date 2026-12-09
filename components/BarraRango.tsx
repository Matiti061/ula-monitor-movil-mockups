// Barra del rango aceptable de oxígeno (tramo verde claro) con un punto en la última lectura
// Así se ve de un vistazo si el sensor está dentro, bajo o sobre su rango
import { Text, View } from "react-native";
import { colores } from "../utils/colores";
import { formatearNumero } from "../utils/format";

export default function BarraRango({ min, max, valor = null, color = colores.brand, conTexto = true }) {
  const hayValor = valor !== null && valor !== undefined;
  const tope = Math.max(12, max + 3, hayValor ? valor + 1 : 0);
  const porcentaje = (v) => Math.min(100, Math.max(0, (v / tope) * 100));

  return (
    <View className="mt-2">
      <View className="h-2 rounded-full bg-brand-gray">
        <View
          className="absolute h-2 rounded-full bg-brand-light"
          style={{ top: 0, left: `${porcentaje(min)}%`, width: `${porcentaje(max) - porcentaje(min)}%` }}
        />
        {hayValor ? (
          <View
            className="absolute h-4 w-4 rounded-full border-2 border-white"
            style={{ top: -4, left: `${porcentaje(valor)}%`, marginLeft: -8, backgroundColor: color }}
          />
        ) : null}
      </View>
      {conTexto ? (
        <Text className="mt-1.5 text-[11px] text-gray-500">
          Rango {formatearNumero(min)}–{formatearNumero(max)} mg/L
        </Text>
      ) : null}
    </View>
  );
}
