// Tarjeta de un centro de cultivo: cuántos sensores tiene, en qué estado están y cuánto trabajo pendiente hay
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { colores, sombraTarjeta } from "../utils/colores";
import { contarEstados, plural } from "../utils/format";

function Leyenda({ color, texto }) {
  return (
    <View className="mr-4 mt-1 flex-row items-center">
      <View className="mr-1.5 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
      <Text className="text-xs font-medium text-gray-600">{texto}</Text>
    </View>
  );
}

export default function TarjetaCentro({ centro, sensores, pendientes, onPress }) {
  const { ok, fuera, sinDatos, nuevos } = contarEstados(sensores);
  const total = sensores.length;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Centro ${centro.name}, ${plural(pendientes, "intervención pendiente", "intervenciones pendientes")}`}
      className={`mb-3 rounded-2xl bg-surface p-4 active:opacity-90 ${centro.active ? "" : "opacity-70"}`}
      style={sombraTarjeta}
    >
      <View className="flex-row items-start">
        <View
          className={`mr-3 h-11 w-11 items-center justify-center rounded-full ${centro.active ? "bg-brand-dark" : "bg-gray-400"}`}
        >
          <Ionicons name="location" size={20} color="#ffffff" />
        </View>
        <View className="flex-1">
          <View className="flex-row flex-wrap items-center">
            <Text className="mr-2 text-lg font-bold text-brand-dark">{centro.name}</Text>
            {!centro.active ? (
              <View className="rounded-full bg-gray-300 px-2 py-0.5">
                <Text className="text-[11px] font-bold text-gray-700">Inactivo</Text>
              </View>
            ) : null}
          </View>
          <Text className="text-sm text-gray-600">
            {centro.area} · {plural(total, "sensor", "sensores")}
          </Text>
        </View>
        {pendientes > 0 ? (
          <View className="flex-row items-center rounded-full bg-brand-dark px-2.5 py-1">
            <Ionicons name="clipboard-outline" size={12} color="#ffffff" />
            <Text className="ml-1 text-xs font-bold text-white">{plural(pendientes, "pendiente")}</Text>
          </View>
        ) : null}
      </View>

      {total > 0 ? (
        <>
          {/* Proporción de sensores en cada estado */}
          <View className="mt-3 h-2.5 flex-row overflow-hidden rounded-full bg-brand-gray">
            {fuera > 0 ? <View style={{ flex: fuera, backgroundColor: colores.ambar }} /> : null}
            {sinDatos > 0 ? <View style={{ flex: sinDatos, backgroundColor: colores.coral }} /> : null}
            {ok > 0 ? <View style={{ flex: ok, backgroundColor: colores.brand }} /> : null}
            {nuevos > 0 ? <View style={{ flex: nuevos, backgroundColor: colores.brandLight }} /> : null}
          </View>
          <View className="mt-2 flex-row flex-wrap">
            <Leyenda color={colores.brand} texto={`${ok} OK`} />
            {fuera > 0 ? <Leyenda color={colores.ambar} texto={`${fuera} fuera de rango`} /> : null}
            {sinDatos > 0 ? <Leyenda color={colores.coral} texto={`${sinDatos} sin transmitir`} /> : null}
            {nuevos > 0 ? <Leyenda color={colores.brandLight} texto={plural(nuevos, "nuevo")} /> : null}
          </View>
        </>
      ) : (
        <Text className="mt-3 text-sm text-gray-500">Todavía no tiene sensores registrados.</Text>
      )}
    </Pressable>
  );
}
