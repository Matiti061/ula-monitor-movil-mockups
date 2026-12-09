// Registrar un sensor nuevo en un centro: nombre, posición, profundidad y rango de oxígeno
// Que el mínimo sea menor que el máximo lo valida el API (responde 422; el enunciado dice 400): se muestra aquí.
//
// "Deshacer": la API no permite borrar sensores, así que el registro se envía recién
// SEGUNDOS_PARA_DESHACER después de confirmarlo. Mientras tanto el snackbar ofrece "Deshacer".
import Ionicons from "@expo/vector-icons/Ionicons";
import { usePreventRemove } from "@react-navigation/native";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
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
import BottomSheet from "../components/BottomSheet";
import Boton from "../components/Boton";
import OpcionHoja from "../components/OpcionHoja";
import { useDatos } from "../context/DatosContext";
import { useSnackbar } from "../context/SnackbarContext";
import { colores, sombraTarjeta } from "../utils/colores";
import { formatearProfundidad, leerNumero } from "../utils/format";

const POSICIONES_FORM = [
  { valor: "jaula", texto: "Jaula" },
  { valor: "ponton", texto: "Pontón" },
];

const SEGUNDOS_PARA_DESHACER = 5;

// Mensajes de validación de cada campo (null = sin error)
const SIN_ERRORES = { centro: null, nombre: null, profundidad: null, minimo: null, maximo: null };

function Etiqueta({ children }) {
  return <Text className="mb-1.5 mt-4 text-sm font-semibold text-brand-dark">{children}</Text>;
}

function ErrorCampo({ children }) {
  if (!children) return null;
  return (
    <View className="mt-1 flex-row items-center">
      <Ionicons name="alert-circle" size={14} color={colores.danger} />
      <Text className="ml-1 flex-1 text-xs font-medium text-danger">{children}</Text>
    </View>
  );
}

// Campo de texto con borde rojo cuando tiene error
function Campo({ error = null, contenedor = "", className = "", ...props }) {
  return (
    <View className={contenedor}>
      <TextInput
        placeholderTextColor={colores.grisClaro}
        className={`h-12 rounded-xl border bg-white px-3 text-base text-brand-dark ${error ? "border-danger" : "border-brand-light"} ${className}`}
        {...props}
      />
      <ErrorCampo>{error}</ErrorCampo>
    </View>
  );
}

// Botón - / + para ajustar la profundidad sin teclado
function BotonPaso({ icono, descripcion, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={descripcion}
      className="h-12 w-12 items-center justify-center rounded-xl border border-brand-light bg-white active:bg-surface"
    >
      <Ionicons name={icono} size={22} color={colores.brandDark} />
    </Pressable>
  );
}

export default function RegistrarSensorScreen({ route, navigation }) {
  const { siteId: centroInicial = null, desde = null } = route.params ?? {};
  const { centros, centroPorId, registrarSensor } = useDatos();
  const { mostrar, ocultarAviso } = useSnackbar();
  const insets = useSafeAreaInsets();

  const [siteId, setSiteId] = useState(centroInicial);
  const [nombre, setNombre] = useState("");
  const [posicion, setPosicion] = useState("jaula");
  const [profundidad, setProfundidad] = useState("");
  const [minimo, setMinimo] = useState("");
  const [maximo, setMaximo] = useState("");
  const [errores, setErrores] = useState(SIN_ERRORES);
  const [errorApi, setErrorApi] = useState(null);
  const [hojaCentros, setHojaCentros] = useState(false);
  // editando -> esperando (se puede deshacer) -> enviando -> listo
  const [fase, setFase] = useState("editando");
  const temporizador = useRef(null);
  const registrado = useRef(null);
  const ocupado = fase !== "editando";

  // Mientras se puede deshacer o se está enviando, no se puede salir de la pantalla
  usePreventRemove(fase === "esperando" || fase === "enviando", () => {});

  // Si la pantalla se cierra por otra razón (ej. la sesión expiró), el envío pendiente se cancela
  useEffect(() => () => clearTimeout(temporizador.current), []);

  // Registrado con éxito: se va al centro con el sensor nuevo destacado
  useEffect(() => {
    if (fase !== "listo" || !registrado.current) return;
    const nuevo = registrado.current;
    registrado.current = null;
    const destino = { siteId: nuevo.site_id, sensorNuevoId: nuevo.id };
    if (desde === "centro") navigation.popTo("Centro", destino);
    else navigation.replace("Centro", destino);
    mostrar({
      mensaje: `Sensor «${nuevo.sensor_name}» registrado en ${centroPorId(nuevo.site_id)?.name ?? "el centro"}`,
    });
  }, [fase, desde, navigation, mostrar, centroPorId]);

  const centro = siteId ? centroPorId(siteId) : null;
  const centrosOrdenados = [...centros].sort(
    (a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name)
  );

  const limpiarError = (campo) => {
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: null }));
  };

  // Si cambia el rango después de un 400, se limpian los avisos de ambos campos
  const cambiarRango = (campo, valor) => {
    if (campo === "minimo") setMinimo(valor);
    else setMaximo(valor);
    setErrores((prev) => ({ ...prev, minimo: null, maximo: null }));
    if (errorApi?.rango) setErrorApi(null);
  };

  const cambiarProfundidad = (delta) => {
    const actual = leerNumero(profundidad);
    const base = actual === null || Number.isNaN(actual) ? 0 : actual;
    const nueva = Math.max(0.5, Math.round((base + delta) * 2) / 2);
    setProfundidad(formatearProfundidad(nueva));
    limpiarError("profundidad");
  };

  // Validación local de lo básico (campos vacíos, números mal escritos, valores mayores que 0).
  // Que el mínimo sea menor que el máximo lo valida el API (responde 422)
  const validar = () => {
    const nuevos = { ...SIN_ERRORES };
    if (!siteId) nuevos.centro = "Elige el centro donde instalaste el sensor.";
    if (!nombre.trim()) nuevos.nombre = "Escribe un nombre para el sensor.";

    const prof = leerNumero(profundidad);
    if (prof === null) nuevos.profundidad = "Indica la profundidad.";
    else if (Number.isNaN(prof) || prof <= 0) nuevos.profundidad = "Usa un número mayor que 0.";

    const min = leerNumero(minimo);
    if (min === null) nuevos.minimo = "Indica el mínimo.";
    else if (Number.isNaN(min)) nuevos.minimo = "Número no válido.";
    else if (min <= 0) nuevos.minimo = "Debe ser mayor que 0.";

    const max = leerNumero(maximo);
    if (max === null) nuevos.maximo = "Indica el máximo.";
    else if (Number.isNaN(max)) nuevos.maximo = "Número no válido.";
    else if (max <= 0) nuevos.maximo = "Debe ser mayor que 0.";

    return nuevos;
  };

  // Lo que respondió el API, mostrado en el formulario
  const mostrarErrorApi = (err) => {
    const texto = err.message ?? "";
    const esRango = (err.status === 400 || err.status === 422) && /below|lower|less than|menor/i.test(texto);
    if (esRango) {
      setErrores({ ...SIN_ERRORES, minimo: "Debe ser menor que el máximo.", maximo: "Debe ser mayor que el mínimo." });
      setErrorApi({
        rango: true,
        titulo: "Rango de oxígeno inválido",
        mensaje: `El servidor respondió ${err.status}: el oxígeno mínimo tiene que ser menor que el máximo.`,
      });
    } else if (err.status === 422 && /greater than 0/i.test(texto)) {
      setErrores({ ...SIN_ERRORES, minimo: "Debe ser mayor que 0." });
      setErrorApi({ rango: true, titulo: "Valor no permitido", mensaje: `El servidor respondió 422: ${texto}` });
    } else if (err.status === 403) {
      setErrorApi({
        titulo: "Sin permiso de técnico",
        mensaje: "Tu sesión no tiene el permiso «field», que es necesario para registrar sensores.",
      });
    } else if (err.status === 404) {
      setErrorApi({ titulo: "El centro ya no existe", mensaje: "El servidor respondió 404. Elige otro centro." });
    } else if (err.status === 400 || err.status === 422) {
      setErrorApi({ titulo: "El servidor rechazó los datos", mensaje: `Respondió ${err.status}: ${texto}` });
    } else if (err.status === 0) {
      setErrorApi({
        titulo: "Sin conexión",
        mensaje: "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
      });
    } else {
      setErrorApi({ titulo: "No se pudo registrar", mensaje: "Ocurrió un error en el servidor. Inténtalo de nuevo." });
    }
  };

  const enviar = async (cuerpo) => {
    temporizador.current = null;
    // Ya no se puede deshacer: se quita el aviso con el botón
    ocultarAviso();
    setFase("enviando");
    try {
      registrado.current = await registrarSensor(cuerpo);
      setFase("listo");
    } catch (err) {
      mostrarErrorApi(err);
      setFase("editando");
      // Si el técnico se cambió de pestaña mientras se enviaba, igual se entera
      if (!navigation.isFocused()) mostrar({ tipo: "error", mensaje: `No se registró «${cuerpo.sensor_name}»` });
    }
  };

  const deshacer = () => {
    // Si el envío ya partió, ya no hay nada que deshacer
    if (!temporizador.current) return;
    clearTimeout(temporizador.current);
    temporizador.current = null;
    setFase("editando");
    mostrar({ tipo: "info", mensaje: "Registro cancelado: no se envió nada." });
  };

  const registrar = () => {
    if (fase !== "editando") return;
    Keyboard.dismiss();
    setErrorApi(null);
    const nuevos = validar();
    setErrores(nuevos);
    if (Object.values(nuevos).some(Boolean)) return;

    const cuerpo = {
      site_id: siteId,
      sensor_name: nombre.trim(),
      position: posicion,
      depth: leerNumero(profundidad),
      oxygen_min: leerNumero(minimo),
      oxygen_max: leerNumero(maximo),
    };
    setFase("esperando");
    mostrar({
      mensaje: `Registrando «${cuerpo.sensor_name}» en ${centro?.name ?? "el centro"}…`,
      accion: { etiqueta: "Deshacer", alPresionar: deshacer },
      duracion: SEGUNDOS_PARA_DESHACER * 1000,
      cuentaRegresiva: true,
    });
    temporizador.current = setTimeout(() => enviar(cuerpo), SEGUNDOS_PARA_DESHACER * 1000);
  };

  // Vista previa del rango cuando los dos valores son números válidos y tienen sentido
  const minNum = leerNumero(minimo);
  const maxNum = leerNumero(maximo);
  const rangoValido =
    minNum !== null && maxNum !== null && !Number.isNaN(minNum) && !Number.isNaN(maxNum) && minNum < maxNum;

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-brand-gray"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={insets.top + 44}
    >
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {/* Mientras se puede deshacer o se envía, el formulario queda bloqueado */}
        <View
          className="rounded-2xl bg-surface p-4"
          style={[sombraTarjeta, { pointerEvents: ocupado ? "none" : "auto", opacity: ocupado ? 0.7 : 1 }]}
        >
          <Text className="text-sm text-gray-600">Completa los datos del sensor que acabas de instalar.</Text>

          {/* Centro (se elige desde un bottom sheet) */}
          <Etiqueta>Centro</Etiqueta>
          <Pressable
            onPress={() => setHojaCentros(true)}
            accessibilityRole="button"
            accessibilityLabel={centro ? `Centro: ${centro.name}. Cambiar` : "Elegir centro"}
            className={`h-12 flex-row items-center rounded-xl border bg-white px-3 active:bg-surface ${errores.centro ? "border-danger" : "border-brand-light"}`}
          >
            <Ionicons name="location-outline" size={18} color={colores.brand} />
            <Text className={`ml-2 flex-1 text-base ${centro ? "text-brand-dark" : "text-gray-400"}`} numberOfLines={1}>
              {centro ? `${centro.name} · ${centro.area}` : "Elige un centro"}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colores.gris} />
          </Pressable>
          <ErrorCampo>{errores.centro}</ErrorCampo>

          {/* Nombre */}
          <Etiqueta>Nombre del sensor</Etiqueta>
          <Campo
            value={nombre}
            onChangeText={(texto) => {
              setNombre(texto);
              limpiarError("nombre");
            }}
            placeholder="Ej: Jaula 402 12m"
            maxLength={40}
            error={errores.nombre}
          />
          {!errores.nombre ? (
            <Text className="mt-1 text-xs text-gray-500">Usa estructura + profundidad, como los demás sensores.</Text>
          ) : null}

          {/* Posición: jaula o pontón */}
          <Etiqueta>Posición</Etiqueta>
          <View className="flex-row rounded-xl border border-brand-light bg-white p-1" accessibilityRole="radiogroup">
            {POSICIONES_FORM.map((p) => {
              const elegida = posicion === p.valor;
              return (
                <Pressable
                  key={p.valor}
                  onPress={() => setPosicion(p.valor)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: elegida }}
                  className={`h-10 flex-1 flex-row items-center justify-center rounded-lg ${elegida ? "bg-brand" : "active:bg-surface"}`}
                >
                  <Ionicons
                    name={p.valor === "jaula" ? "grid-outline" : "boat-outline"}
                    size={18}
                    color={elegida ? "#ffffff" : colores.brandDark}
                  />
                  <Text className={`ml-2 text-base font-semibold ${elegida ? "text-white" : "text-brand-dark"}`}>
                    {p.texto}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Profundidad */}
          <Etiqueta>Profundidad (m)</Etiqueta>
          <View className="flex-row items-start">
            <BotonPaso icono="remove" descripcion="Restar medio metro" onPress={() => cambiarProfundidad(-0.5)} />
            <Campo
              contenedor="mx-2 flex-1"
              className="text-center"
              value={profundidad}
              onChangeText={(texto) => {
                setProfundidad(texto);
                limpiarError("profundidad");
              }}
              placeholder="Ej: 12"
              keyboardType="decimal-pad"
              maxLength={5}
              error={errores.profundidad}
            />
            <BotonPaso icono="add" descripcion="Sumar medio metro" onPress={() => cambiarProfundidad(0.5)} />
          </View>

          {/* Rango de oxígeno */}
          <Etiqueta>Rango de oxígeno aceptable (mg/L)</Etiqueta>
          <View className="flex-row">
            <View className="mr-2 flex-1">
              <Text className="mb-1 text-xs font-semibold text-gray-500">Mínimo</Text>
              <Campo
                value={minimo}
                onChangeText={(texto) => cambiarRango("minimo", texto)}
                placeholder="Ej: 5,0"
                keyboardType="decimal-pad"
                maxLength={5}
                error={errores.minimo}
              />
            </View>
            <View className="ml-2 flex-1">
              <Text className="mb-1 text-xs font-semibold text-gray-500">Máximo</Text>
              <Campo
                value={maximo}
                onChangeText={(texto) => cambiarRango("maximo", texto)}
                placeholder="Ej: 9,0"
                keyboardType="decimal-pad"
                maxLength={5}
                error={errores.maximo}
              />
            </View>
          </View>
          {rangoValido ? (
            <View className="mt-3 rounded-xl bg-white px-3 pb-3 pt-1">
              <BarraRango min={minNum} max={maxNum} />
            </View>
          ) : null}
        </View>

        {errorApi ? (
          <View className="mt-4">
            <AvisoError titulo={errorApi.titulo} mensaje={errorApi.mensaje} />
          </View>
        ) : null}

        {fase === "esperando" ? (
          // Ventana para deshacer: todavía no se envió nada al servidor
          <View className="mt-4 flex-row items-center rounded-xl border border-brand-light bg-white p-3">
            <ActivityIndicator color={colores.brand} />
            <Text className="ml-3 flex-1 text-sm text-brand-dark">Se enviará en unos segundos. ¿Te equivocaste?</Text>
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
            titulo={fase === "enviando" ? "Registrando…" : "Registrar sensor"}
            icono="add-circle-outline"
            cargando={fase === "enviando"}
            onPress={registrar}
            className="mt-4"
          />
        )}
      </ScrollView>

      <BottomSheet
        visible={hojaCentros}
        onClose={() => setHojaCentros(false)}
        titulo="¿En qué centro lo instalaste?"
      >
        {centrosOrdenados.map((c) => (
          <OpcionHoja
            key={c.id}
            titulo={c.name}
            detalle={c.active ? c.area : `${c.area} · inactivo`}
            icono="location-outline"
            seleccionada={siteId === c.id}
            onPress={() => {
              setSiteId(c.id);
              limpiarError("centro");
              setHojaCentros(false);
            }}
          />
        ))}
      </BottomSheet>
    </KeyboardAvoidingView>
  );
}
