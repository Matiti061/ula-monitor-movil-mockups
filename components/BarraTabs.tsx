// Barra de pestañas inferior (tab bar) con la estética del panel web:
// fondo verde oscuro y la sección activa resaltada con una píldora, como en la barra lateral
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { Keyboard, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colores } from "../utils/colores";

export const ALTO_BARRA_TABS = 64;

// Ícono de cada pestaña: [activo, inactivo]
const ICONOS = {
  PendientesTab: ["clipboard", "clipboard-outline"],
  CentrosTab: ["location", "location-outline"],
  PerfilTab: ["person-circle", "person-circle-outline"],
};

// En Android el teclado empuja la barra hacia arriba; mejor esconderla mientras se escribe
function useTecladoAbierto() {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const alAbrir = Keyboard.addListener("keyboardDidShow", () => setAbierto(true));
    const alCerrar = Keyboard.addListener("keyboardDidHide", () => setAbierto(false));
    return () => {
      alAbrir.remove();
      alCerrar.remove();
    };
  }, []);
  return abierto;
}

export default function BarraTabs({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const tecladoAbierto = useTecladoAbierto();

  if (tecladoAbierto && Platform.OS === "android") return null;

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row bg-brand-dark"
      style={{ height: ALTO_BARRA_TABS + insets.bottom, paddingBottom: insets.bottom }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const enfocada = state.index === index;
        const etiqueta = options.tabBarLabel ?? options.title ?? route.name;
        const [iconoActivo, iconoInactivo] = ICONOS[route.name] ?? ["ellipse", "ellipse-outline"];
        const insignia = options.tabBarBadge;

        const alPresionar = () => {
          const evento = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!enfocada && !evento.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={alPresionar}
            onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
            accessibilityRole="tab"
            accessibilityState={{ selected: enfocada }}
            accessibilityLabel={insignia ? `${etiqueta}, ${insignia} pendientes` : etiqueta}
            className="flex-1 items-center justify-center"
          >
            <View className={`h-8 w-16 items-center justify-center rounded-full ${enfocada ? "bg-brand" : ""}`}>
              <Ionicons
                name={enfocada ? iconoActivo : iconoInactivo}
                size={22}
                color={enfocada ? "#ffffff" : colores.brandGray}
              />
              {insignia !== undefined && insignia !== null ? (
                <View
                  className="absolute items-center justify-center rounded-full border-2 border-brand-dark bg-danger px-1"
                  style={{ top: -6, right: 6, minWidth: 22, height: 22 }}
                >
                  <Text className="text-[11px] font-bold text-white">{insignia}</Text>
                </View>
              ) : null}
            </View>
            <Text className={`mt-1 text-xs ${enfocada ? "font-bold text-white" : "font-semibold text-brand-gray"}`}>
              {etiqueta}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
