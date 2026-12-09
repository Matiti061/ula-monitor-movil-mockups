// Centros: los centros de cultivo con el estado de sus sensores y su trabajo pendiente
// El orden se cambia desde un bottom sheet, se actualiza deslizando hacia abajo
// y el FAB "+ Sensor" abre el registro de un sensor nuevo
import Ionicons from "@expo/vector-icons/Ionicons";
import { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, Switch, Text, TextInput, View } from "react-native";
import BottomSheet from "../components/BottomSheet";
import Boton from "../components/Boton";
import Encabezado from "../components/Encabezado";
import EstadoVacio from "../components/EstadoVacio";
import Fab from "../components/Fab";
import OpcionHoja from "../components/OpcionHoja";
import TarjetaCentro from "../components/TarjetaCentro";
import TarjetaEsqueleto from "../components/TarjetaEsqueleto";
import { useDatos } from "../context/DatosContext";
import { useSnackbar } from "../context/SnackbarContext";
import { colores } from "../utils/colores";
import { contarEstados, haceCuanto, normalizar, plural } from "../utils/format";
import { useAhora } from "../utils/useAhora";

const ORDENES = [
  {
    valor: "alertas",
    titulo: "Con alertas primero",
    detalle: "Sensores fuera de rango o sin transmitir",
    icono: "warning-outline",
  },
  {
    valor: "pendientes",
    titulo: "Con más pendientes",
    detalle: "Donde hay más intervenciones abiertas",
    icono: "clipboard-outline",
  },
  { valor: "nombre", titulo: "Nombre (A-Z)", detalle: "Orden alfabético", icono: "text-outline" },
];

export default function CentrosScreen({ navigation }) {
  const { centros, sensores, intervenciones, cargando, error, actualizado, recargarCentros } = useDatos();
  const { mostrar } = useSnackbar();
  useAhora();

  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState("alertas");
  const [ocultarInactivos, setOcultarInactivos] = useState(false);
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const [refrescando, setRefrescando] = useState(false);

  // Resumen de cada centro: sus sensores, cuántos tienen problemas y cuántas pendientes hay
  const resumen = useMemo(
    () =>
      centros.map((centro) => {
        const propios = sensores.filter((s) => s.site_id === centro.id);
        const { fuera, sinDatos } = contarEstados(propios);
        return {
          centro,
          sensores: propios,
          problemas: fuera + sinDatos,
          pendientes: intervenciones.filter((i) => i.site_id === centro.id).length,
        };
      }),
    [centros, sensores, intervenciones]
  );

  const visibles = useMemo(() => {
    const texto = normalizar(busqueda.trim());
    return resumen
      .filter((r) => !ocultarInactivos || r.centro.active)
      .filter((r) => !texto || normalizar(r.centro.name).includes(texto) || normalizar(r.centro.area).includes(texto))
      .sort((a, b) => {
        if (orden === "nombre") return a.centro.name.localeCompare(b.centro.name);
        if (orden === "pendientes") return b.pendientes - a.pendientes || b.problemas - a.problemas;
        // Con alertas primero, y los centros inactivos siempre al final
        return Number(b.centro.active) - Number(a.centro.active) || b.problemas - a.problemas || b.pendientes - a.pendientes;
      });
  }, [resumen, busqueda, orden, ocultarInactivos]);

  const refrescar = async () => {
    setRefrescando(true);
    try {
      await recargarCentros();
    } catch {
      mostrar({ tipo: "error", mensaje: "No se pudo actualizar. Revisa tu conexión." });
    } finally {
      setRefrescando(false);
    }
  };

  const conAlertas = resumen.filter((r) => r.centro.active && r.problemas > 0).length;
  const subtitulo = cargando
    ? "Cargando centros…"
    : `${plural(centros.length, "centro")} · ${conAlertas} con alertas` +
      (actualizado ? ` · actualizado ${haceCuanto(actualizado)}` : "");
  const filtrosActivos = orden !== "alertas" || ocultarInactivos;

  let vacio;
  if (cargando) {
    vacio = (
      <View>
        <TarjetaEsqueleto />
        <TarjetaEsqueleto />
        <TarjetaEsqueleto />
      </View>
    );
  } else if (error) {
    vacio = <EstadoVacio error icono="cloud-offline-outline" titulo="Sin conexión" mensaje={error} />;
  } else {
    vacio = (
      <EstadoVacio
        icono="search-outline"
        titulo="No hay centros que coincidan"
        mensaje={busqueda ? `Nada coincide con «${busqueda}».` : "Prueba mostrando también los centros inactivos."}
        accion={
          <Boton
            titulo="Limpiar búsqueda"
            variante="secundario"
            onPress={() => {
              setBusqueda("");
              setOcultarInactivos(false);
            }}
          />
        }
      />
    );
  }

  return (
    <View className="flex-1 bg-brand-gray">
      <Encabezado titulo="Centros" subtitulo={subtitulo}>
        <View className="flex-row items-center">
          {/* Buscador */}
          <View className="h-11 flex-1 flex-row items-center rounded-full bg-white/10 px-4">
            <Ionicons name="search" size={18} color={colores.brandLight} />
            <TextInput
              value={busqueda}
              onChangeText={setBusqueda}
              placeholder="Buscar centro o zona"
              placeholderTextColor="rgba(200, 209, 217, 0.7)"
              returnKeyType="search"
              autoCorrect={false}
              className="ml-2 h-11 flex-1 text-base text-white"
            />
            {busqueda ? (
              <Pressable onPress={() => setBusqueda("")} hitSlop={10} accessibilityLabel="Borrar búsqueda">
                <Ionicons name="close-circle" size={18} color={colores.brandLight} />
              </Pressable>
            ) : null}
          </View>

          {/* Ordenar y filtrar (abre el bottom sheet) */}
          <Pressable
            onPress={() => setHojaAbierta(true)}
            accessibilityRole="button"
            accessibilityLabel="Ordenar y filtrar centros"
            className={`ml-2 h-11 w-11 items-center justify-center rounded-full active:opacity-80 ${filtrosActivos ? "bg-brand" : "bg-white/10"}`}
          >
            <Ionicons name="options-outline" size={20} color="#ffffff" />
          </Pressable>
        </View>
      </Encabezado>

      <FlatList
        data={cargando || error ? [] : visibles}
        keyExtractor={(r) => String(r.centro.id)}
        renderItem={({ item }) => (
          <TarjetaCentro
            centro={item.centro}
            sensores={item.sensores}
            pendientes={item.pendientes}
            onPress={() => navigation.navigate("Centro", { siteId: item.centro.id })}
          />
        )}
        ListEmptyComponent={vacio}
        keyboardShouldPersistTaps="handled"
        // Espacio extra abajo para que el FAB no tape la última tarjeta
        contentContainerStyle={{ padding: 16, paddingBottom: 96, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={refrescar}
            colors={[colores.brand]}
            tintColor={colores.brandDark}
          />
        }
      />

      <Fab
        etiqueta="Sensor"
        descripcion="Registrar un sensor nuevo"
        onPress={() => navigation.navigate("RegistrarSensor", {})}
      />

      <BottomSheet visible={hojaAbierta} onClose={() => setHojaAbierta(false)} titulo="Ordenar y filtrar">
        {ORDENES.map((o) => (
          <OpcionHoja
            key={o.valor}
            titulo={o.titulo}
            detalle={o.detalle}
            icono={o.icono}
            seleccionada={orden === o.valor}
            onPress={() => {
              setOrden(o.valor);
              setHojaAbierta(false);
            }}
          />
        ))}

        <View className="mx-1 my-2 h-px bg-brand-gray" />

        <View className="flex-row items-center px-3 py-2">
          <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-surface">
            <Ionicons name="eye-off-outline" size={20} color={colores.brandDark} />
          </View>
          <View className="flex-1">
            <Text className="text-base font-semibold text-brand-dark">Ocultar centros inactivos</Text>
            <Text className="text-sm text-gray-500">Centros sin operación en este momento</Text>
          </View>
          <Switch
            value={ocultarInactivos}
            onValueChange={setOcultarInactivos}
            trackColor={{ false: colores.brandGray, true: colores.brandLight }}
            thumbColor={ocultarInactivos ? colores.brandDark : "#ffffff"}
            accessibilityLabel="Ocultar centros inactivos"
          />
        </View>
      </BottomSheet>
    </View>
  );
}
