// Snackbar: aviso corto en la parte de abajo después de un cambio (cerrar, registrar, deshacer...)
// Puede traer una acción como "Deshacer" por si el técnico se equivocó, y se esconde solo a los pocos segundos.
// Se usa desde cualquier pantalla con: const { mostrar } = useSnackbar()
// Con cuentaRegresiva: true muestra una barra que se vacía: el tiempo que queda para tocar "Deshacer"
import Ionicons from "@expo/vector-icons/Ionicons";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Pressable, Text, View } from "react-native";
import { colores, NATIVO, sombraFlotante } from "../utils/colores";

// Con "Deshacer" se da más tiempo, para alcanzar a reaccionar
const DURACION_MS = 4000;
const DURACION_CON_ACCION_MS = 7000;

const ICONOS = {
  exito: "checkmark-circle",
  info: "information-circle",
  error: "alert-circle",
};

const SnackbarContext = createContext(null);

// margenInferior: alto de la barra de pestañas, para que el aviso quede justo encima
export function SnackbarProvider({ children, margenInferior = 0 }) {
  const [aviso, setAviso] = useState(null);
  // false mientras el aviso se esconde: así deja pasar los toques (por ejemplo al FAB)
  const [activo, setActivo] = useState(false);
  const visible = useRef(new Animated.Value(0)).current;
  // Cuánto se levanta el FAB mientras hay un aviso (para que no quede tapado)
  const elevacionFab = useRef(new Animated.Value(0)).current;
  const altoAviso = useRef(56);
  // 1 -> 0 durante la cuenta regresiva
  const restante = useRef(new Animated.Value(1)).current;
  const temporizador = useRef(null);
  const temporizadorSalida = useRef(null);
  // id del aviso que se está mostrando (para poder esconderlo desde una pantalla)
  const avisoActual = useRef(null);

  const ocultar = useCallback(
    (id) => {
      clearTimeout(temporizador.current);
      setActivo(false);
      Animated.parallel([
        Animated.timing(visible, { toValue: 0, duration: 180, useNativeDriver: NATIVO }),
        Animated.timing(elevacionFab, { toValue: 0, duration: 180, useNativeDriver: NATIVO }),
      ]).start();
      // Se borra al terminar la salida (solo si no apareció otro aviso mientras tanto)
      clearTimeout(temporizadorSalida.current);
      temporizadorSalida.current = setTimeout(() => {
        if (avisoActual.current === id) avisoActual.current = null;
        setAviso((actual) => (actual && actual.id === id ? null : actual));
      }, 200);
    },
    [visible, elevacionFab]
  );

  // mostrar({ mensaje, tipo: "exito" | "info" | "error", accion: { etiqueta, alPresionar }, duracion, cuentaRegresiva })
  const mostrar = useCallback(
    ({
      mensaje,
      tipo = "exito",
      accion = null,
      duracion = accion ? DURACION_CON_ACCION_MS : DURACION_MS,
      cuentaRegresiva = false,
    }) => {
      clearTimeout(temporizador.current);
      clearTimeout(temporizadorSalida.current);
      const id = Date.now() + Math.random();
      avisoActual.current = id;
      setAviso({ id, mensaje, tipo, accion, cuentaRegresiva });
      restante.stopAnimation();
      restante.setValue(1);
      if (cuentaRegresiva) {
        Animated.timing(restante, {
          toValue: 0,
          duration: duracion,
          easing: Easing.linear,
          useNativeDriver: false,
        }).start();
      }
      setActivo(true);
      Animated.parallel([
        Animated.timing(visible, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: NATIVO,
        }),
        Animated.timing(elevacionFab, {
          toValue: -(altoAviso.current + 8),
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: NATIVO,
        }),
      ]).start();
      temporizador.current = setTimeout(() => ocultar(id), duracion);
    },
    [visible, elevacionFab, ocultar, restante]
  );

  useEffect(
    () => () => {
      clearTimeout(temporizador.current);
      clearTimeout(temporizadorSalida.current);
    },
    []
  );

  // Esconde el aviso actual (por ejemplo, cuando ya no se puede deshacer)
  const ocultarAviso = useCallback(() => {
    if (avisoActual.current) ocultar(avisoActual.current);
  }, [ocultar]);

  const valor = useMemo(() => ({ mostrar, ocultarAviso, elevacionFab }), [mostrar, ocultarAviso, elevacionFab]);

  const esError = aviso?.tipo === "error";

  return (
    <SnackbarContext.Provider value={valor}>
      <View style={{ flex: 1 }}>
        {children}

        {aviso ? (
          <Animated.View
            onLayout={(e) => {
              altoAviso.current = e.nativeEvent.layout.height;
            }}
            style={{
              position: "absolute",
              left: 12,
              right: 12,
              bottom: margenInferior + 8,
              pointerEvents: activo ? "box-none" : "none",
              opacity: visible,
              transform: [{ translateY: visible.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
            }}
          >
            <View
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              className={`flex-row items-center rounded-2xl px-4 py-3 ${esError ? "bg-danger-dark" : "bg-brand-dark"}`}
              style={sombraFlotante}
            >
              <Ionicons
                name={ICONOS[aviso.tipo] ?? ICONOS.info}
                size={22}
                color={esError ? "#fecaca" : colores.brandLight}
              />
              <Text className="ml-3 flex-1 text-[15px] font-medium leading-5 text-white">{aviso.mensaje}</Text>
              {aviso.accion ? (
                <Pressable
                  onPress={() => {
                    ocultar(aviso.id);
                    aviso.accion.alPresionar();
                  }}
                  hitSlop={10}
                  accessibilityRole="button"
                  className="-mr-1 ml-2 rounded-lg px-2 py-1.5 active:bg-white/10"
                >
                  <Text
                    className={`text-sm font-extrabold uppercase tracking-wider ${esError ? "text-white" : "text-brand-light"}`}
                  >
                    {aviso.accion.etiqueta}
                  </Text>
                </Pressable>
              ) : null}
              {aviso.cuentaRegresiva ? (
                <View
                  className="absolute bottom-1.5 left-4 right-4 h-1 overflow-hidden rounded-full bg-white/15"
                  style={{ pointerEvents: "none" }}
                >
                  {/* Animated.View no acepta className: el estilo va en style */}
                  <Animated.View
                    style={{
                      height: 4,
                      borderRadius: 999,
                      backgroundColor: colores.brandLight,
                      width: restante.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
                    }}
                  />
                </View>
              ) : null}
            </View>
          </Animated.View>
        ) : null}
      </View>
    </SnackbarContext.Provider>
  );
}

export function useSnackbar() {
  return useContext(SnackbarContext);
}
