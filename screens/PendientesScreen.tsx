// Pendientes: las intervenciones abiertas, que son el trabajo del técnico
// Se filtran por centro y se ordenan desde bottom sheets, y se actualizan deslizando hacia abajo (pull to refresh)
import { useMemo, useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";
import BottomSheet from "../components/BottomSheet";
import Boton from "../components/Boton";
import Encabezado from "../components/Encabezado";
import EstadoVacio from "../components/EstadoVacio";
import OpcionHoja from "../components/OpcionHoja";
import PildoraFiltro from "../components/PildoraFiltro";
import TarjetaEsqueleto from "../components/TarjetaEsqueleto";
import TarjetaIntervencion from "../components/TarjetaIntervencion";
import { useDatos } from "../context/DatosContext";
import { useSnackbar } from "../context/SnackbarContext";
import { colores } from "../utils/colores";
import { desdeFechaApi, haceCuanto, plural } from "../utils/format";
import { useAhora } from "../utils/useAhora";

const ORDENES = [
  {
    valor: "antiguas",
    titulo: "Más antiguas primero",
    corto: "Más antiguas",
    detalle: "Lo que lleva más tiempo esperando",
    icono: "hourglass-outline",
  },
  {
    valor: "recientes",
    titulo: "Más recientes primero",
    corto: "Más recientes",
    detalle: "Lo último que se abrió desde el panel",
    icono: "time-outline",
  },
  {
    valor: "centro",
    titulo: "Por centro",
    corto: "Por centro",
    detalle: "Agrupadas por centro, de la A a la Z",
    icono: "location-outline",
  },
];

function abiertaEn(intervencion) {
  return desdeFechaApi(intervencion.created_at).getTime();
}

export default function PendientesScreen({ navigation }) {
  const { intervenciones, centros, centroPorId, sensorPorId, cargando, error, actualizado, recargarIntervenciones } =
    useDatos();
  const { mostrar } = useSnackbar();
  useAhora();

  const [centroId, setCentroId] = useState(null);
  const [orden, setOrden] = useState("antiguas");
  const [hoja, setHoja] = useState(null); // "centro" | "orden" | null
  const [refrescando, setRefrescando] = useState(false);

  // Cuántas pendientes tiene cada centro (para el filtro)
  const porCentro = useMemo(() => {
    const cuenta = {};
    intervenciones.forEach((i) => {
      cuenta[i.site_id] = (cuenta[i.site_id] ?? 0) + 1;
    });
    return cuenta;
  }, [intervenciones]);

  const visibles = useMemo(() => {
    const nombre = (i) => centroPorId(i.site_id)?.name ?? "";
    return intervenciones
      .filter((i) => !centroId || i.site_id === centroId)
      .sort((a, b) => {
        if (orden === "recientes") return abiertaEn(b) - abiertaEn(a);
        if (orden === "centro") return nombre(a).localeCompare(nombre(b)) || abiertaEn(a) - abiertaEn(b);
        return abiertaEn(a) - abiertaEn(b);
      });
  }, [intervenciones, centroId, orden, centroPorId]);

  const refrescar = async () => {
    setRefrescando(true);
    try {
      await recargarIntervenciones();
    } catch {
      mostrar({ tipo: "error", mensaje: "No se pudo actualizar. Revisa tu conexión." });
    } finally {
      setRefrescando(false);
    }
  };

  const centroFiltrado = centroId ? centroPorId(centroId) : null;
  const ordenActual = ORDENES.find((o) => o.valor === orden);
  const centrosConPendientes = centros
    .filter((c) => porCentro[c.id])
    .sort((a, b) => a.name.localeCompare(b.name));

  const subtitulo = cargando
    ? "Cargando tu trabajo pendiente…"
    : `${plural(intervenciones.length, "intervención abierta", "intervenciones abiertas")}` +
      (actualizado ? ` · actualizado ${haceCuanto(actualizado)}` : "");

  const elegirCentro = (id) => {
    setCentroId(id);
    setHoja(null);
  };

  const elegirOrden = (valor) => {
    setOrden(valor);
    setHoja(null);
  };

  // Qué mostrar cuando la lista está vacía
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
  } else if (centroId) {
    vacio = (
      <EstadoVacio
        icono="location-outline"
        titulo={`Sin pendientes en ${centroFiltrado?.name ?? "este centro"}`}
        mensaje="Prueba con otro centro o quita el filtro."
        accion={<Boton titulo="Ver todos los centros" variante="secundario" onPress={() => setCentroId(null)} />}
      />
    );
  } else {
    vacio = (
      <EstadoVacio
        titulo="¡Todo al día!"
        mensaje="No tienes intervenciones pendientes. Desliza hacia abajo para buscar nuevas."
      />
    );
  }

  return (
    <View className="flex-1 bg-brand-gray">
      <Encabezado titulo="Pendientes" subtitulo={subtitulo}>
        <View className="flex-row">
          <PildoraFiltro
            icono="location-outline"
            texto={centroFiltrado ? centroFiltrado.name : "Todos los centros"}
            activo={Boolean(centroId)}
            onPress={() => setHoja("centro")}
          />
          <PildoraFiltro icono="swap-vertical" texto={ordenActual.corto} onPress={() => setHoja("orden")} />
        </View>
      </Encabezado>

      <FlatList
        data={cargando || error ? [] : visibles}
        keyExtractor={(i) => String(i.id)}
        renderItem={({ item }) => (
          <TarjetaIntervencion
            intervencion={item}
            centro={centroPorId(item.site_id)}
            sensor={item.sensor_id ? sensorPorId(item.sensor_id) : null}
            onPress={() => navigation.navigate("Intervencion", { id: item.id })}
          />
        )}
        ListEmptyComponent={vacio}
        contentContainerStyle={{ padding: 16, paddingBottom: 24, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={refrescar}
            colors={[colores.brand]}
            tintColor={colores.brandDark}
          />
        }
      />

      <BottomSheet
        visible={hoja === "centro"}
        onClose={() => setHoja(null)}
        titulo="Filtrar por centro"
        subtitulo="Muestra solo las intervenciones de un centro"
      >
        <OpcionHoja
          titulo="Todos los centros"
          icono="apps-outline"
          contador={intervenciones.length}
          seleccionada={!centroId}
          onPress={() => elegirCentro(null)}
        />
        {centrosConPendientes.map((c) => (
          <OpcionHoja
            key={c.id}
            titulo={c.name}
            detalle={c.area}
            icono="location-outline"
            contador={porCentro[c.id]}
            seleccionada={centroId === c.id}
            onPress={() => elegirCentro(c.id)}
          />
        ))}
        <Text className="px-3 pb-2 pt-1 text-xs text-gray-500">
          Solo aparecen los centros que tienen intervenciones abiertas.
        </Text>
      </BottomSheet>

      <BottomSheet visible={hoja === "orden"} onClose={() => setHoja(null)} titulo="Ordenar pendientes">
        {ORDENES.map((o) => (
          <OpcionHoja
            key={o.valor}
            titulo={o.titulo}
            detalle={o.detalle}
            icono={o.icono}
            seleccionada={orden === o.valor}
            onPress={() => elegirOrden(o.valor)}
          />
        ))}
      </BottomSheet>
    </View>
  );
}
