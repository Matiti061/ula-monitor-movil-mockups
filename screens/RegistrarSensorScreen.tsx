// Registrar un sensor nuevo en un centro: nombre, posición, profundidad y rango de oxígeno
// El rango lo valida el API: si el mínimo no es menor que el máximo responde 400 y se muestra en pantalla.
// Al registrarlo, el snackbar ofrece "Deshacer" por si fue un error
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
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
  const { centros, centroPorId, registrarSensor, deshacerRegistro } = useDatos();
  const { mostrar } = useSnackbar();
  const insets = useSafeAreaInsets();

  const [siteId, setSiteId] = useState(centroInicial);
  const [nombre, setNombre] = useState("");
  const [posicion, setPosicion] = useState("jaula");
  const [profundidad, setProfundidad] = useState("");
  const [minimo, setMinimo] = useState("");
  const [maximo, setMaximo] = useState("");
  const [errores, setErrores] = useState(SIN_ERRORES);
  const [errorApi, setErrorApi] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [hojaCentros, setHojaCentros] = useState(false);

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

  // Validación local de lo básico (campos vacíos o números mal escritos).
  // Que el mínimo sea menor que el máximo lo valida el API (responde 400)
  const validar = () => {
    const nuevos = { ...SIN_ERRORES };
    if (!siteId) nuevos.centro = "Elige el centro donde instalaste el sensor.";
    if (!nombre.trim()) nuevos.nombre = "Escribe un nombre para el sensor.";

    const prof = leerNumero(profundidad);
    if (prof === null) nuevos.profundidad = "Indica la profundidad.";
    else if (Number.isNaN(prof) || prof <= 0) nuevos.profundidad = "Usa un número mayor que 0.";

    const min = leerNumero(minimo);
    if (min === null) nuevos.minimo = "Indica el mínimo.";
    else if (Number.isNaN(min) || min < 0) nuevos.minimo = "Número no válido.";

    const max = leerNumero(maximo);
    if (max === null) nuevos.maximo = "Indica el máximo.";
    else if (Number.isNaN(max) || max < 0) nuevos.maximo = "Número no válido.";

    return nuevos;
  };

  const deshacer = async (nuevo) => {
    try {
      await deshacerRegistro(nuevo.id);
      mostrar({ tipo: "info", mensaje: `Se quitó el sensor «${nuevo.sensor_name}»` });
    } catch {
      mostrar({ tipo: "error", mensaje: "No se pudo deshacer el registro" });
    }
  };

  const registrar = async () => {
    if (enviando) return;
    Keyboard.dismiss();
    setErrorApi(null);
    const nuevos = validar();
    setErrores(nuevos);
    if (Object.values(nuevos).some(Boolean)) return;

    setEnviando(true);
    try {
      const nuevo = await registrarSensor({
        site_id: siteId,
        sensor_name: nombre.trim(),
        position: posicion,
        depth: leerNumero(profundidad),
        oxygen_min: leerNumero(minimo),
        oxygen_max: leerNumero(maximo),
      });

      // Se vuelve al centro con el sensor nuevo destacado
      const destino = { siteId, sensorNuevoId: nuevo.id };
      if (desde === "centro") navigation.popTo("Centro", destino);
      else navigation.replace("Centro", destino);

      mostrar({
        mensaje: `Sensor «${nuevo.sensor_name}» registrado en ${centro?.name ?? "el centro"}`,
        accion: { etiqueta: "Deshacer", alPresionar: () => deshacer(nuevo) },
      });
    } catch (err) {
      setEnviando(false);
      if (err.status === 400) {
        setErrores({ ...SIN_ERRORES, minimo: "Debe ser menor que el máximo.", maximo: "Debe ser mayor que el mínimo." });
        setErrorApi({
          rango: true,
          titulo: "Rango de oxígeno inválido",
          mensaje: "El servidor respondió 400: el oxígeno mínimo tiene que ser menor que el máximo.",
        });
      } else if (err.status === 403) {
        setErrorApi({
          titulo: "Sin permiso de técnico",
          mensaje: "Tu sesión no tiene el permiso «field», que es necesario para registrar sensores.",
        });
      } else if (err.status === 422) {
        setErrorApi({ titulo: "Faltan datos", mensaje: "El servidor no recibió todos los campos del sensor." });
      } else if (err.status === 401) {
        setErrorApi({ titulo: "Tu sesión expiró", mensaje: "Vuelve a iniciar sesión para continuar." });
      } else {
        setErrorApi({ titulo: "No se pudo registrar", mensaje: "Revisa tu conexión e inténtalo de nuevo." });
      }
    }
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
        <View className="rounded-2xl bg-surface p-4" style={sombraTarjeta}>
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

        <Boton
          titulo={enviando ? "Registrando…" : "Registrar sensor"}
          icono="add-circle-outline"
          cargando={enviando}
          onPress={registrar}
          className="mt-4"
        />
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
