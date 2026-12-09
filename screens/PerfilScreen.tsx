// Perfil: datos del técnico, lo que hizo en su jornada y el cierre de sesión
// La confirmación para salir se hace en un bottom sheet, para evitar toques accidentales
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import BottomSheet from "../components/BottomSheet";
import Boton from "../components/Boton";
import Encabezado from "../components/Encabezado";
import { useDatos } from "../context/DatosContext";
import { useSesion } from "../context/SesionContext";
import { MODO_REAL } from "../data/api";
import { colores, sombraTarjeta } from "../utils/colores";
import { formatearHora, formatearProfundidad, nombreResultado, RESULTADOS } from "../utils/format";
import { useAhora } from "../utils/useAhora";

function Estadistica({ valor, etiqueta, icono }) {
  return (
    <View className="flex-1 rounded-2xl bg-surface p-3" style={sombraTarjeta}>
      <Ionicons name={icono} size={20} color={colores.brand} />
      <Text className="mt-1 text-2xl font-extrabold text-brand-dark">{valor}</Text>
      <Text className="text-xs font-medium text-gray-600">{etiqueta}</Text>
    </View>
  );
}

// Fila de una lista simple (cerradas o sensores registrados)
function Fila({ icono, titulo, detalle, ultima }) {
  return (
    <View className={`flex-row items-center px-4 py-3 ${ultima ? "" : "border-b border-brand-gray/70"}`}>
      <View className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-brand-light/30">
        <Ionicons name={icono} size={18} color={colores.brandDark} />
      </View>
      <View className="flex-1">
        <Text className="text-base font-bold text-brand-dark">{titulo}</Text>
        <Text className="text-sm text-gray-600">{detalle}</Text>
      </View>
    </View>
  );
}

export default function PerfilScreen() {
  const { sesion, cerrarSesion } = useSesion();
  const { cerradasHoy, registradosHoy, intervenciones, centroPorId } = useDatos();
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  useAhora();

  const usuario = sesion?.usuario;
  // Hora en que vence el token (el servidor UAT lo entrega por ~30 minutos)
  const vence = sesion?.expira ? new Date(sesion.expira) : null;
  const horaVence = vence
    ? `${String(vence.getHours()).padStart(2, "0")}:${String(vence.getMinutes()).padStart(2, "0")}`
    : null;
  const iniciales = (usuario?.name ?? "?")
    .split(" ")
    .map((parte) => parte[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <View className="flex-1 bg-brand-gray">
      <Encabezado titulo="Mi perfil">
        <View className="flex-row items-center">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-brand-gray">
            <Text className="text-2xl font-extrabold text-brand-dark">{iniciales}</Text>
          </View>
          <View className="ml-4 flex-1">
            <Text className="text-xl font-bold text-white">{usuario?.name}</Text>
            <Text className="text-sm text-brand-light">@{usuario?.username} · Técnico en terreno</Text>
            <View className="mt-1.5 flex-row items-center self-start rounded-full bg-white/10 px-2.5 py-1">
              <Ionicons name="shield-checkmark-outline" size={13} color={colores.brandLight} />
              <Text className="ml-1 text-xs font-semibold text-brand-light">Permiso de técnico (field)</Text>
            </View>
            {horaVence ? (
              <Text className="mt-1.5 text-xs text-brand-light">La sesión vence a las {horaVence}</Text>
            ) : null}
          </View>
        </View>
      </Encabezado>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Text className="mb-2 text-base font-bold text-brand-dark">Mi jornada</Text>
        <View className="flex-row gap-2">
          <Estadistica valor={cerradasHoy.length} etiqueta="Cerradas" icono="checkmark-done-outline" />
          <Estadistica valor={registradosHoy.length} etiqueta="Sensores nuevos" icono="hardware-chip-outline" />
          <Estadistica valor={intervenciones.length} etiqueta="Pendientes" icono="clipboard-outline" />
        </View>

        <Text className="mb-2 mt-6 text-base font-bold text-brand-dark">Cerradas en tu jornada</Text>
        <View className="overflow-hidden rounded-2xl bg-surface" style={sombraTarjeta}>
          {cerradasHoy.length === 0 ? (
            <Text className="p-4 text-sm text-gray-500">Todavía no cierras intervenciones en esta jornada.</Text>
          ) : (
            cerradasHoy.map((i, indice) => (
              <Fila
                key={i.id}
                icono={RESULTADOS.find((r) => r.valor === i.outcome)?.icono ?? "checkmark-outline"}
                titulo={`#${i.id} · ${centroPorId(i.site_id)?.name ?? `Centro ${i.site_id}`}`}
                detalle={`${nombreResultado(i.outcome)} · ${formatearHora(i.closed_at)}`}
                ultima={indice === cerradasHoy.length - 1}
              />
            ))
          )}
        </View>

        {registradosHoy.length > 0 ? (
          <>
            <Text className="mb-2 mt-6 text-base font-bold text-brand-dark">Sensores que registraste</Text>
            <View className="overflow-hidden rounded-2xl bg-surface" style={sombraTarjeta}>
              {registradosHoy.map((s, indice) => (
                <Fila
                  key={s.id}
                  icono="hardware-chip-outline"
                  titulo={s.sensor_name}
                  detalle={`${centroPorId(s.site_id)?.name ?? `Centro ${s.site_id}`} · ${formatearProfundidad(s.depth)} m`}
                  ultima={indice === registradosHoy.length - 1}
                />
              ))}
            </View>
          </>
        ) : null}

        <Boton
          titulo="Cerrar sesión"
          icono="log-out-outline"
          variante="peligroSuave"
          className="mt-8"
          onPress={() => setConfirmarSalida(true)}
        />

        <Text className="mt-6 text-center text-xs leading-5 text-gray-500">
          ULA Monitor · Tecnologías Web y Móviles{"\n"}
          {MODO_REAL ? "Conectado al servidor de ULA Monitors" : "Versión de prueba con datos falsos"}
        </Text>
      </ScrollView>

      <BottomSheet
        visible={confirmarSalida}
        onClose={() => setConfirmarSalida(false)}
        titulo="¿Cerrar sesión?"
        subtitulo="Volverás a la pantalla de inicio de sesión."
      >
        <View className="flex-row gap-3 px-2 pb-2 pt-3">
          <Boton titulo="Cancelar" variante="secundario" className="flex-1" onPress={() => setConfirmarSalida(false)} />
          <Boton
            titulo="Cerrar sesión"
            variante="peligro"
            className="flex-1"
            onPress={() => {
              setConfirmarSalida(false);
              cerrarSesion();
            }}
          />
        </View>
      </BottomSheet>
    </View>
  );
}
