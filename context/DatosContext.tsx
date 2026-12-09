// Datos compartidos de la app: intervenciones abiertas, centros y sensores
// Todas las pantallas leen de aquí, así un cambio (cerrar, registrar, deshacer) se ve en todas a la vez
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../data/api";
import { desdeFechaApi } from "../utils/format";
import { useSesion } from "./SesionContext";

const DatosContext = createContext(null);

// Lo cerrado en las últimas 12 horas cuenta como "la jornada" del técnico
const JORNADA_MS = 12 * 60 * 60 * 1000;
const MENSAJE_ERROR_CARGA = "No se pudieron cargar los datos. Desliza hacia abajo para reintentar.";

function masRecienteCerrada(a, b) {
  return desdeFechaApi(b.closed_at).getTime() - desdeFechaApi(a.closed_at).getTime();
}

export function DatosProvider({ children }) {
  const { sesion, expirarSesion } = useSesion();
  const token = sesion?.token;
  const usuario = sesion?.usuario?.username;

  // Envuelve cada llamada al API: si responde 401 (token vencido o inválido) se vuelve al login
  const conSesion = useCallback(
    async (promesa) => {
      try {
        return await promesa;
      } catch (err) {
        if (err?.status === 401) expirarSesion();
        throw err;
      }
    },
    [expirarSesion]
  );

  const [intervenciones, setIntervenciones] = useState([]);
  const [centros, setCentros] = useState([]);
  const [sensores, setSensores] = useState([]);
  const [cerradasHoy, setCerradasHoy] = useState([]);
  const [registradosHoy, setRegistradosHoy] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [actualizado, setActualizado] = useState(null);

  // Carga completa: todo en paralelo, como el Dashboard del panel web
  const cargarTodo = useCallback(async () => {
    const [abiertas, cerradas, sitios, todos] = await conSesion(
      Promise.all([
        api.getInterventions(token, { status: "open" }),
        api.getInterventions(token, { status: "closed" }),
        api.getSites(token),
        api.getSensors(token),
      ])
    );
    const desde = Date.now() - JORNADA_MS;
    setIntervenciones(abiertas.data);
    setCerradasHoy(
      cerradas.data
        .filter((i) => i.closed_by === usuario && i.closed_at && desdeFechaApi(i.closed_at).getTime() >= desde)
        .sort(masRecienteCerrada)
    );
    setCentros(sitios.data);
    setSensores(todos.data);
    setActualizado(new Date());
    setError(null);
  }, [token, usuario, conSesion]);

  useEffect(() => {
    let activo = true;
    cargarTodo()
      .catch(() => {
        if (activo) setError(MENSAJE_ERROR_CARGA);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [cargarTodo]);

  const recargarTodo = useCallback(async () => {
    try {
      await cargarTodo();
    } catch (err) {
      setError(MENSAJE_ERROR_CARGA);
      throw err;
    }
  }, [cargarTodo]);

  // Pull to refresh de Pendientes
  const recargarIntervenciones = useCallback(async () => {
    if (error) return recargarTodo();
    const abiertas = await conSesion(api.getInterventions(token, { status: "open" }));
    setIntervenciones(abiertas.data);
    setActualizado(new Date());
  }, [token, error, recargarTodo, conSesion]);

  // Pull to refresh de Centros (también trae las pendientes, para los contadores de cada centro)
  const recargarCentros = useCallback(async () => {
    if (error) return recargarTodo();
    const [sitios, todos, abiertas] = await conSesion(
      Promise.all([
        api.getSites(token),
        api.getSensors(token),
        api.getInterventions(token, { status: "open" }),
      ])
    );
    setCentros(sitios.data);
    setSensores(todos.data);
    setIntervenciones(abiertas.data);
    setActualizado(new Date());
  }, [token, error, recargarTodo, conSesion]);

  // Pull to refresh del detalle de un centro
  const recargarCentro = useCallback(
    async (siteId) => {
      if (error) return recargarTodo();
      const [detalle, abiertas] = await conSesion(
        Promise.all([
          api.getSite(token, siteId),
          api.getInterventions(token, { status: "open" }),
        ])
      );
      const { sensors: delCentro, ...centro } = detalle;
      setCentros((prev) => prev.map((c) => (c.id === siteId ? centro : c)));
      setSensores((prev) => [...prev.filter((s) => s.site_id !== siteId), ...delCentro]);
      setIntervenciones(abiertas.data);
      setActualizado(new Date());
    },
    [token, error, recargarTodo, conSesion]
  );

  // ---------- Escrituras del técnico ----------

  // Cierra una intervención. Si el API responde error (409, 403...), el error sube a la pantalla
  const cerrarIntervencion = useCallback(
    async (id, datos) => {
      const cerrada = await conSesion(api.closeIntervention(token, id, datos));
      setIntervenciones((prev) => prev.filter((i) => i.id !== id));
      setCerradasHoy((prev) => [cerrada, ...prev.filter((i) => i.id !== id)]);
      return cerrada;
    },
    [token, conSesion]
  );

  // Si el API dice que ya estaba cerrada (409), se saca de pendientes sin esperar a recargar
  const quitarDePendientes = useCallback((id) => {
    setIntervenciones((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const registrarSensor = useCallback(
    async (cuerpo) => {
      const nuevo = await conSesion(api.createSensor(token, cuerpo));
      setSensores((prev) => [...prev, nuevo]);
      setRegistradosHoy((prev) => [nuevo, ...prev]);
      return nuevo;
    },
    [token, conSesion]
  );

  // ---------- Búsquedas rápidas ----------

  const centroPorId = useMemo(() => {
    const mapa = new Map(centros.map((c) => [c.id, c]));
    return (id) => mapa.get(id);
  }, [centros]);

  const sensorPorId = useMemo(() => {
    const mapa = new Map(sensores.map((s) => [s.id, s]));
    return (id) => mapa.get(id);
  }, [sensores]);

  const valor = useMemo(
    () => ({
      intervenciones,
      centros,
      sensores,
      cerradasHoy,
      registradosHoy,
      cargando,
      error,
      actualizado,
      centroPorId,
      sensorPorId,
      recargarTodo,
      recargarIntervenciones,
      recargarCentros,
      recargarCentro,
      cerrarIntervencion,
      quitarDePendientes,
      registrarSensor,
    }),
    [
      intervenciones,
      centros,
      sensores,
      cerradasHoy,
      registradosHoy,
      cargando,
      error,
      actualizado,
      centroPorId,
      sensorPorId,
      recargarTodo,
      recargarIntervenciones,
      recargarCentros,
      recargarCentro,
      cerrarIntervencion,
      quitarDePendientes,
      registrarSensor,
    ]
  );

  return <DatosContext.Provider value={valor}>{children}</DatosContext.Provider>;
}

export function useDatos() {
  return useContext(DatosContext);
}
