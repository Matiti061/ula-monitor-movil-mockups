// Hoja inferior (bottom sheet) para filtros, orden y detalles rápidos
// Sube desde abajo sobre un fondo oscuro. Se cierra tocando el fondo, arrastrando la manija hacia abajo
// o con el botón "atrás" de Android
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NATIVO } from "../utils/colores";

export default function BottomSheet({ visible, onClose, titulo = null, subtitulo = null, children }) {
  const insets = useSafeAreaInsets();
  // Alto actual de la pantalla: cambia al girar el teléfono o redimensionar la ventana
  const { height: altoPantalla } = useWindowDimensions();
  // Se mantiene montada mientras termina la animación de salida
  const [montada, setMontada] = useState(visible);
  const progreso = useRef(new Animated.Value(0)).current; // 0 = escondida, 1 = arriba
  const arrastre = useRef(new Animated.Value(0)).current; // cuánto la bajó el dedo
  const alCerrar = useRef(onClose);
  alCerrar.current = onClose;

  const traslado = useMemo(
    () => Animated.add(progreso.interpolate({ inputRange: [0, 1], outputRange: [altoPantalla, 0] }), arrastre),
    [progreso, arrastre, altoPantalla]
  );

  useEffect(() => {
    if (visible) {
      setMontada(true);
      arrastre.setValue(0);
      Animated.timing(progreso, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVO,
      }).start();
      return;
    }
    Animated.timing(progreso, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: NATIVO,
    }).start();
    // Se desmonta con un temporizador (y no al terminar la animación) para que una animación
    // interrumpida nunca deje una hoja invisible tapando la pantalla
    const salida = setTimeout(() => setMontada(false), 220);
    return () => clearTimeout(salida);
  }, [visible, progreso, arrastre]);

  // Arrastre de la manija: si baja lo suficiente (o rápido), se cierra; si no, vuelve a su lugar
  const gestos = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderMove: (_, g) => arrastre.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 100 || g.vy > 1.1) {
          alCerrar.current?.();
        } else {
          Animated.spring(arrastre, { toValue: 0, bounciness: 4, useNativeDriver: NATIVO }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(arrastre, { toValue: 0, useNativeDriver: NATIVO }).start();
      },
    })
  ).current;

  if (!montada) return null;

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      {/* Mientras se esconde ya no recibe toques */}
      <View style={{ flex: 1, justifyContent: "flex-end", pointerEvents: visible ? "auto" : "none" }}>
        {/* Fondo oscuro: tocarlo cierra la hoja */}
        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(6, 26, 29, 0.55)",
            opacity: progreso,
          }}
        >
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" />
        </Animated.View>

        <Animated.View style={{ maxHeight: altoPantalla * 0.88, transform: [{ translateY: traslado }] }}>
          <View className="rounded-t-3xl bg-white" style={{ flexShrink: 1, paddingBottom: insets.bottom + 12 }}>
            {/* Manija + título: desde aquí se arrastra para cerrar */}
            <View {...gestos.panHandlers} className="px-5 pb-2 pt-3">
              <View className="mb-3 h-1.5 w-12 self-center rounded-full bg-brand-gray" />
              {titulo ? (
                <Text className="text-lg font-bold text-brand-dark" accessibilityRole="header">
                  {titulo}
                </Text>
              ) : null}
              {subtitulo ? <Text className="mt-0.5 text-sm text-gray-500">{subtitulo}</Text> : null}
            </View>

            <ScrollView
              style={{ flexShrink: 1 }}
              contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 4, paddingBottom: 8 }}
              bounces={false}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
