// Detalle de una intervención + formulario para cerrarla
// Muestra el centro, el sensor afectado, el motivo, quién la abrió y cuándo.
//
// "Deshacer": la API no permite reabrir una intervención, así que el cierre se envía recién
// SEGUNDOS_PARA_DESHACER después de confirmarlo. Mientras tanto el snackbar ofrece "Deshacer"
// (cancela sin enviar nada). Si el API responde un error, se muestra aquí mismo.
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePreventRemove } from "@react-navigation/native";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AvisoError from "../components/AvisoError";
import BarraRango from "../components/BarraRango";
import Boton from "../components/Boton";
import ChipEstado, { ChipCentroCompleto } from "../components/ChipEstado";
import EstadoVacio from "../components/EstadoVacio";
import { useDatos } from "../context/DatosContext";
import { useSnackbar } from "../context/SnackbarContext";
import { colores, sombraTarjeta } from "../utils/colores";
import {
  ESTADOS_SENSOR,
  formatearFechaLarga,
  formatearOxigeno,
  formatearProfundidad,
  haceCuanto,
  POSICIONES,
  RESULTADOS,
  sinLecturas,
} from "../utils/format";

const MAX_NOTAS = 500;
const SEGUNDOS_PARA_DESHACER = 5;

// Fila con ícono + etiqueta pequeña + contenido, para los datos de la intervención
function Fila({ icono, etiqueta, ultima = false, children }) {
  return (
    <View className={`flex-row py-3 ${ultima ? "" : "border-b border-brand-gray/70"}`}>
      <View className="mr-3 h-9 w-9 items-center justify-center rounded-full bg-white">
        <Ionicons name={icono} size={18} color={colores.brandDark} />
      </View>
      <View className="flex-1">
        <Text className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">{etiqueta}</Text>
        {children}
      </View>
    </View>
  );
}

// Opción del resultado de la visita (outcome), se elige una
function OpcionResultado({ resultado, seleccionada, deshabilitada, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={deshabilitada}
      accessibilityRole="radio"
      accessibilityState={{ checked: seleccionada, disabled: deshabilitada }}
      className={`mb-2 flex-row items-center rounded-xl border-2 p-3 active:opacity-80 ${seleccionada ? "border-brand bg-brand-light/20" : "border-transparent bg-white"} ${deshabilitada ? "opacity-50" : ""}`}
    >
      <View
        className={`mr-3 h-10 w-10 items-center justify-center rounded-full ${seleccionada ? "bg-brand" : "bg-surface"}`}
      >
        <Ionicons name={resultado.icono} size={20} color={seleccionada ? "#ffffff" : colores.brandDark} />
      </View>
      <View className="flex-1">
        <Text className="text-base font-bold text-brand-dark">{resultado.titulo}</Text>
        <Text className="text-sm text-gray-600">{resultado.descripcion}</Text>
      </View>
      <Ionicons
        name={seleccionada ? "radio-button-on" : "radio-button-off"}
        size={22}
        color={seleccionada ? colores.brand : colores.grisClaro}
      />
    </Pressable>
  );
}

// Lo que respondió el API, en palabras para el técnico
function mensajeDeCierre(err) {
  if (err.status === 409) {
    return {
      yaCerrada: true,
      titulo: "Esta intervención ya estaba cerrada",
      mensaje: "Otro técnico (o el panel) la cerró antes que tú. El servidor respondió 409 y se quitó de tus pendientes.",
    };
  }
  if (err.status === 404) {
    return {
      yaCerrada: true,
      titulo: "La intervención ya no existe",
      mensaje: "El servidor respondió 404. Se quitó de tus pendientes.",
    };
  }
  if (err.status === 403) {
    return {
      titulo: "Sin permiso de técnico",
      mensaje: "Tu sesión no tiene el permiso «field», que es necesario para cerrar intervenciones.",
    };
  }
  if (err.status === 400 || err.status === 422) {
    return { titulo: "El servidor rechazó el cierre", mensaje: `Respondió ${err.status}: ${err.message}` };
  }
  if (err.status === 0) {
    return { titulo: "Sin conexión", mensaje: "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo." };
  }
  return { titulo: "No se pudo cerrar", mensaje: "Ocurrió un error en el servidor. Inténtalo de nuevo." };
}

export default function IntervencionScreen({ route, navigation }) {
  const { id } = route.params;
  const { intervenciones, centroPorId, sensorPorId, cerrarIntervencion, quitarDePendientes } = useDatos();
  const { mostrar, ocultarAviso } = useSnackbar();
  const insets = useSafeAreaInsets();

  // Se guarda una copia por si la intervención sale de pendientes mientras se está viendo (ej. tras un 409)
  const enLista = intervenciones.find((i) => i.id === id);
  const [copia] = useState(enLista);
  const intervencion = enLista ?? copia;

  const [resultado, setResultado] = useState(null);
  const [notas, setNotas] = useState("");
  const [errorResultado, setErrorResultado] = useState(null);
  const [errorApi, setErrorApi] = useState(null);
  // editando -> esperando (se puede deshacer) -> enviando -> listo
  const [fase, setFase] = useState("editando");
  const temporizador = useRef(null);

  // Título del header con el número de la intervención
  useLayoutEffect(() => {
    navigation.setOptions({ title: `Intervención #${id}` });
  }, [navigation, id]);

  // Mientras se puede deshacer o se está enviando, no se puede salir de la pantalla
  usePreventRemove(fase === "esperando" || fase === "enviando", () => {});

  // Si la pantalla se cierra por otra razón (ej. la sesión expiró), el envío pendiente se cancela
  useEffect(() => () => clearTimeout(temporizador.current), []);

  // Cerrada con éxito: se vuelve a la lista
  useEffect(() => {
    if (fase !== "listo") return;
    navigation.goBack();
    mostrar({ mensaje: `Intervención #${id} cerrada` });
  }, [fase, navigation, mostrar, id]);

  if (!intervencion) {
    return (
      <View className="flex-1 bg-brand-gray">
        <EstadoVacio
          icono="search-outline"
          titulo="Intervención no encontrada"
          mensaje="Puede que ya no esté pendiente."
          accion={<Boton titulo="Volver" variante="secundario" onPress={() => navigation.goBack()} />}
        />
      </View>
    );
  }

  const centro = centroPorId(intervencion.site_id);
  const sensor = intervencion.sensor_id ? sensorPorId(intervencion.sensor_id) : null;
  const yaCerrada = Boolean(errorApi?.yaCerrada);
  const ocupado = fase !== "editando";

  const enviar = async () => {
    temporizador.current = null;
    // Ya no se puede deshacer: se quita el aviso con el botón
    ocultarAviso();
    setFase("enviando");
    try {
      await cerrarIntervencion(id, { outcome: resultado, outcome_notes: notas.trim() || null });
      setFase("listo");
    } catch (err) {
      const aviso = mensajeDeCierre(err);
      if (aviso.yaCerrada) quitarDePendientes(id);
      setErrorApi(aviso);
      setFase("editando");
      // Si el técnico se cambió de pestaña mientras se enviaba, igual se entera
      if (!navigation.isFocused()) mostrar({ tipo: "error", mensaje: `#${id}: ${aviso.titulo}` });
    }
  };

  const deshacer = () => {
    // Si el envío ya partió, ya no hay nada que deshacer
    if (!temporizador.current) return;
    clearTimeout(temporizador.current);
    temporizador.current = null;
    setFase("editando");
    mostrar({ tipo: "info", mensaje: "Cierre cancelado: la intervención sigue abierta." });
  };

  const cerrar = () => {
    if (fase !== "editando") return;
    setErrorApi(null);
    if (!resultado) {
      setErrorResultado("Elige el resultado de la visita para poder cerrarla.");
      return;
    }
    setFase("esperando");
    mostrar({
      mensaje: `Cerrando la intervención #${id}…`,
      accion: { etiqueta: "Deshacer", alPresionar: deshacer },
      duracion: SEGUNDOS_PARA_DESHACER * 1000,
      cuentaRegresiva: true,
    });
    temporizador.current = setTimeout(enviar, SEGUNDOS_PARA_DESHACER * 1000);
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-brand-gray"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={insets.top + 44}
    >
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {/* Resumen de la intervención */}
        <View className="rounded-2xl bg-surface px-4 pb-1 pt-4" style={sombraTarjeta}>
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-bold uppercase tracking-wider text-brand">Intervención #{intervencion.id}</Text>
            <View className={`rounded-full px-2.5 py-1 ${yaCerrada ? "bg-gray-300" : "bg-ambar-chip"}`}>
              <Text className={`text-xs font-bold ${yaCerrada ? "text-gray-700" : "text-ambar-texto"}`}>
                {yaCerrada ? "Cerrada" : "Abierta"}
              </Text>
            </View>
          </View>
          <Text className="mt-1 text-2xl font-bold text-brand-dark">{centro?.name ?? `Centro ${intervencion.site_id}`}</Text>
          <Text className="mb-1 text-sm text-gray-600">
            {centro?.area} · abierta {haceCuanto(intervencion.created_at)}
          </Text>

          <Fila icono="hardware-chip-outline" etiqueta="Sensor afectado">
            {sensor ? (
              <>
                <Text className="text-base font-bold text-brand-dark">{sensor.sensor_name}</Text>
                <Text className="text-sm text-gray-600">
                  {POSICIONES[sensor.position] ?? sensor.position} · {formatearProfundidad(sensor.depth)} m de profundidad
                </Text>
                <View className="mt-2 flex-row flex-wrap items-center justify-between">
                  <ChipEstado estado={sensor.status} sinLecturas={sinLecturas(sensor)} />
                  {!sinLecturas(sensor) ? (
                    <Text className="text-sm font-bold text-brand-dark">
                      {formatearOxigeno(sensor.last_reading.value)}
                      <Text className="font-normal text-gray-500"> · {haceCuanto(sensor.last_reading.at)}</Text>
                    </Text>
                  ) : null}
                </View>
                <BarraRango
                  min={sensor.oxygen_min}
                  max={sensor.oxygen_max}
                  valor={sensor.last_reading?.value}
                  color={ESTADOS_SENSOR[sensor.status]?.color}
                />
              </>
            ) : (
              <>
                <Text className="text-base font-bold text-brand-dark">Ninguno en particular</Text>
                <View className="mt-1.5">
                  <ChipCentroCompleto />
                </View>
              </>
            )}
          </Fila>

          <Fila icono="chatbox-ellipses-outline" etiqueta="Motivo">
            <Text className="text-[15px] leading-6 text-gray-800">{intervencion.reason}</Text>
          </Fila>

          <Fila icono="person-outline" etiqueta="Abierta por" ultima>
            <Text className="text-base font-bold text-brand-dark">{intervencion.opened_by ?? "—"}</Text>
            <Text className="text-sm text-gray-600">{formatearFechaLarga(intervencion.created_at)}</Text>
          </Fila>
        </View>

        <Boton
          titulo="Ver el centro y sus sensores"
          variante="secundario"
          icono="location-outline"
          className="mt-3"
          deshabilitado={ocupado}
          onPress={() => navigation.navigate("Centro", { siteId: intervencion.site_id })}
        />

        {/* Formulario de cierre */}
        <View className="mt-4 rounded-2xl bg-surface p-4" style={sombraTarjeta}>
          <Text className="text-lg font-bold text-brand-dark">Cerrar intervención</Text>
          <Text className="mb-3 mt-0.5 text-sm text-gray-600">¿Cuál fue el resultado de la visita?</Text>

          {RESULTADOS.map((r) => (
            <OpcionResultado
              key={r.valor}
              resultado={r}
              seleccionada={resultado === r.valor}
              deshabilitada={yaCerrada || ocupado}
              onPress={() => {
                setResultado(r.valor);
                setErrorResultado(null);
              }}
            />
          ))}
          {errorResultado ? (
            <View className="mt-1 flex-row items-center">
              <Ionicons name="alert-circle" size={15} color={colores.danger} />
              <Text className="ml-1 flex-1 text-sm font-medium text-danger">{errorResultado}</Text>
            </View>
          ) : null}

          <Text className="mt-4 text-sm font-semibold text-brand-dark">Notas (opcional)</Text>
          <TextInput
            value={notas}
            onChangeText={setNotas}
            multiline
            maxLength={MAX_NOTAS}
            editable={!ocupado && !yaCerrada}
            placeholder="Ej: se limpió la membrana y se recalibró con sonda portátil."
            placeholderTextColor={colores.grisClaro}
            textAlignVertical="top"
            className={`mt-1 min-h-[96px] rounded-xl border border-brand-light bg-white p-3 text-base text-brand-dark ${ocupado || yaCerrada ? "opacity-60" : ""}`}
          />
          <Text className="mt-1 self-end text-xs text-gray-500">
            {notas.length}/{MAX_NOTAS}
          </Text>

          {errorApi ? (
            <View className="mt-3">
              <AvisoError titulo={errorApi.titulo} mensaje={errorApi.mensaje}>
                {yaCerrada ? (
                  <Boton titulo="Volver" variante="secundario" className="mt-3" onPress={() => navigation.goBack()} />
                ) : null}
              </AvisoError>
            </View>
          ) : null}

          {fase === "esperando" ? (
            // Ventana para deshacer: todavía no se envió nada al servidor
            <View className="mt-4 flex-row items-center rounded-xl border border-brand-light bg-white p-3">
              <ActivityIndicator color={colores.brand} />
              <Text className="ml-3 flex-1 text-sm text-brand-dark">
                Se enviará en unos segundos. ¿Te equivocaste?
              </Text>
              <Pressable
                onPress={deshacer}
                accessibilityRole="button"
                className="ml-2 rounded-lg bg-brand-dark px-3 py-2 active:bg-brand"
              >
                <Text className="text-sm font-extrabold uppercase tracking-wider text-white">Deshacer</Text>
              </Pressable>
            </View>
          ) : (
            <Boton
              titulo={fase === "enviando" ? "Cerrando…" : "Cerrar intervención"}
              icono="checkmark-circle-outline"
              cargando={fase === "enviando"}
              deshabilitado={yaCerrada}
              onPress={cerrar}
              className="mt-4"
            />
          )}
          <Text className="mt-2 text-center text-xs text-gray-500">El servidor registra quién la cerró y a qué hora.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
