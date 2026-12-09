// Tarjeta "fantasma" que late mientras llegan los datos (primera carga)
import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { NATIVO } from "../utils/colores";

export default function TarjetaEsqueleto() {
  const opacidad = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const latido = Animated.loop(
      Animated.sequence([
        Animated.timing(opacidad, { toValue: 1, duration: 650, useNativeDriver: NATIVO }),
        Animated.timing(opacidad, { toValue: 0.45, duration: 650, useNativeDriver: NATIVO }),
      ])
    );
    latido.start();
    return () => latido.stop();
  }, [opacidad]);

  return (
    <Animated.View style={{ opacity: opacidad }} accessibilityLabel="Cargando">
      <View className="mb-3 rounded-2xl bg-surface p-4">
        <View className="h-3 w-16 rounded bg-brand-gray" />
        <View className="mt-3 h-5 w-40 rounded bg-brand-gray" />
        <View className="mt-2 h-3 w-56 rounded bg-brand-gray" />
        <View className="mt-4 h-3 w-full rounded bg-brand-gray" />
        <View className="mt-2 h-3 w-3/4 rounded bg-brand-gray" />
      </View>
    </Animated.View>
  );
}
