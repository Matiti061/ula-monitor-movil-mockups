// Detalle de un centro: sus sensores y el estado de cada uno, para saber qué revisar al llegar
// Tocar un sensor abre su detalle en un bottom sheet; el FAB "+ Sensor" registra uno nuevo en este centro
import Ionicons from "@expo/vector-icons/Ionicons";
import { useLayoutEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import BottomSheet from "../components/BottomSheet";
import EstadoVacio from "../components/EstadoVacio";
import Fab from "../components/Fab";
import FilaSensor from "../components/FilaSensor";
import HojaSensor from "../components/HojaSensor";
import PerfilProfundidad from "../components/PerfilProfundidad";
import { useDatos } from "../context/DatosContext";
import { useSnackbar } from "../context/SnackbarContext";
import { colores, sombraTarjeta } from "../utils/colores";
import { contarEstados, desdeFechaApi, haceCuanto, plural, porCriticidad } from "../utils/format";
import { useAhora } from "../utils/useAhora";

// Cuadro con la cantidad de sensores en un estado
function Contador({ valor, etiqueta, color }) {
  return (
    <View className="flex-1 rounded-xl bg-white p-3">
      <View className="flex-row items-center">
        <View className="mr-1.5 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
        <Text className="text-2xl font-extrabold text-brand-dark">{valor}</Text>
      </View>
      <Text className="mt-0.5 text-xs font-medium text-gray-600">{etiqueta}</Text>
    </View>
  );
}

function Titulo({ texto, detalle = null }) {
  return (
    <View className="mb-2 mt-6">
      <Text className="text-base font-bold text-brand-dark" accessibilityRole="header">
        {texto}
      </Text>
      {detalle ? <Text className="text-xs text-gray-600">{detalle}</Text> : null}
    </View>
  );
}

export default function CentroScreen({ route, navigation }) {
  const { siteId, sensorNuevoId = null } = route.params;
  const { centroPorId, sensores, intervenciones, recargarCentro } = useDatos();
  const { mostrar } = useSnackbar();
  useAhora();

  const [refrescando, setRefrescando] = useState(false);
  // El sensor elegido se guarda aparte de la visibilidad, así el contenido no desaparece mientras la hoja baja
  const [sensorId, setSensorId] = useState(null);
  const [hojaVisible, setHojaVisible] = useState(false);

  const centro = centroPorId(siteId);

  // El título del header es el nombre del centro
  useLayoutEffect(() => {
    if (centro) navigation.setOptions({ title: centro.name });
  }, [navigation, centro]);

  const propios = useMemo(
    () => sensores.filter((s) => s.site_id === siteId).sort(porCriticidad),
    [sensores, siteId]
  );
  const pendientes = useMemo(
    () =>
      intervenciones
        .filter((i) => i.site_id === siteId)
        .sort((a, b) => desdeFechaApi(a.created_at).getTime() - desdeFechaApi(b.created_at).getTime()),
    [intervenciones, siteId]
  );

  if (!centro) {
    return (
      <View className="flex-1 bg-brand-gray">
        <EstadoVacio icono="location-outline" titulo="Centro no encontrado" />
      </View>
    );
  }

  const { ok, fuera, sinDatos } = contarEstados(propios);
  const sensorElegido = propios.find((s) => s.id === sensorId) ?? null;
  const pendientesDelSensor = sensorElegido ? pendientes.filter((i) => i.sensor_id === sensorElegido.id) : [];

  const abrirSensor = (sensor) => {
    setSensorId(sensor.id);
    setHojaVisible(true);
  };

  const refrescar = async () => {
    setRefrescando(true);
    try {
      await recargarCentro(siteId);
    } catch {
      mostrar({ tipo: "error", mensaje: "No se pudo actualizar el centro. Revisa tu conexión." });
    } finally {
      setRefrescando(false);
    }
  };

  return (
    <View className="flex-1 bg-brand-gray">
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={refrescar}
            colors={[colores.brand]}
            tintColor={colores.brandDark}
          />
        }
      >
        {/* Resumen del centro */}
        <View className="rounded-2xl bg-surface p-4" style={sombraTarjeta}>
          <View className="flex-row items-center">
            <Ionicons name="map-outline" size={16} color={colores.gris} />
            <Text className="ml-1.5 flex-1 text-sm text-gray-600">
              {centro.area} · {plural(propios.length, "sensor", "sensores")}
            </Text>
            <View className={`rounded-full px-2.5 py-1 ${centro.active ? "bg-brand-light/30" : "bg-gray-300"}`}>
              <Text className={`text-xs font-bold ${centro.active ? "text-brand-dark" : "text-gray-700"}`}>
                {centro.active ? "Activo" : "Inactivo"}
              </Text>
            </View>
          </View>
          <View className="mt-3 flex-row gap-2">
            <Contador valor={fuera} etiqueta="Fuera de rango" color={colores.ambar} />
            <Contador valor={sinDatos} etiqueta="Sin transmitir" color={colores.coral} />
            <Contador valor={ok} etiqueta="Funcionando" color={colores.brand} />
          </View>
        </View>

        {/* Trabajo pendiente en este centro */}
        {pendientes.length > 0 ? (
          <>
            <Titulo texto={`Pendientes aquí (${pendientes.length})`} />
            {pendientes.map((i) => (
              <Pressable
                key={i.id}
                onPress={() => navigation.navigate("Intervencion", { id: i.id })}
                accessibilityRole="button"
                className="mb-2 flex-row items-center rounded-xl bg-surface p-3 active:opacity-90"
                style={sombraTarjeta}
              >
                <View className="mr-3 h-9 w-9 items-center justify-center rounded-full bg-brand-dark">
                  <Ionicons name="clipboard-outline" size={16} color="#ffffff" />
                </View>
                <View className="flex-1 pr-2">
                  <Text className="text-xs font-bold text-brand">
                    #{i.id} · {haceCuanto(i.created_at)}
                  </Text>
                  <Text className="text-sm text-gray-800" numberOfLines={2}>
                    {i.reason}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colores.brand} />
              </Pressable>
            ))}
          </>
        ) : null}

        {propios.length === 0 ? (
          <EstadoVacio
            icono="hardware-chip-outline"
            titulo="Este centro no tiene sensores"
            mensaje="Usa el botón + Sensor para registrar el primero."
          />
        ) : (
          <>
            {/* Perfil por profundidad (columnas de agua) */}
            <Titulo texto="Perfil por profundidad" detalle="Cada columna es una jaula o pontón. Toca un sensor para ver su detalle." />
            <View className="rounded-2xl bg-surface p-3" style={sombraTarjeta}>
              <PerfilProfundidad sensores={propios} onElegir={abrirSensor} />
            </View>

            {/* Lista ordenada por criticidad */}
            <Titulo texto="Qué revisar al llegar" detalle="Del más crítico al que funciona bien" />
            <View className="overflow-hidden rounded-2xl bg-surface" style={sombraTarjeta}>
              {propios.map((s, indice) => (
                <FilaSensor
                  key={s.id}
                  sensor={s}
                  nuevo={s.id === sensorNuevoId}
                  ultima={indice === propios.length - 1}
                  onPress={() => abrirSensor(s)}
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>

      <Fab
        etiqueta="Sensor"
        descripcion={`Registrar un sensor en ${centro.name}`}
        onPress={() => navigation.navigate("RegistrarSensor", { siteId, desde: "centro" })}
      />

      <BottomSheet
        visible={hojaVisible && Boolean(sensorElegido)}
        onClose={() => setHojaVisible(false)}
        titulo={sensorElegido?.sensor_name}
        subtitulo={centro.name}
      >
        <HojaSensor
          sensor={sensorElegido}
          pendientes={pendientesDelSensor}
          onVerIntervencion={(i) => {
            setHojaVisible(false);
            navigation.navigate("Intervencion", { id: i.id });
          }}
        />
      </BottomSheet>
    </View>
  );
}
