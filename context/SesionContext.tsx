// Sesión del técnico: guarda el token que entrega /token y lo usa en las demás peticiones.
// "Mantener la sesión" (pedido por el enunciado): el token se guarda en el teléfono y se recupera
// al abrir la app. Cuando vence (el servidor lo marca en el JWT) se vuelve al login con un aviso.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../data/api";
import { borrarSesion, guardarSesion, leerSesionGuardada } from "../utils/almacen";

const SesionContext = createContext(null);

const AVISO_VENCIDA = "Tu sesión expiró. Vuelve a iniciar sesión.";
// setTimeout no acepta esperas más largas que esto (~24 días)
const ESPERA_MAXIMA_MS = 2147483647;

function vigente(sesion) {
  return Boolean(sesion?.token) && (!sesion.expira || sesion.expira > Date.now() + 5000);
}

export function SesionProvider({ children }) {
  const [sesion, setSesion] = useState(null);
  // true mientras se busca una sesión guardada al abrir la app
  const [restaurando, setRestaurando] = useState(true);
  // Mensaje para mostrar en el login (por ejemplo, que la sesión expiró)
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    let activo = true;
    leerSesionGuardada()
      .then((guardada) => {
        if (!activo || !guardada) return;
        if (vigente(guardada)) {
          setSesion(guardada);
        } else {
          borrarSesion();
          setAviso(AVISO_VENCIDA);
        }
      })
      .finally(() => {
        if (activo) setRestaurando(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  const cerrarSesion = useCallback((motivo = null) => {
    setSesion(null);
    setAviso(typeof motivo === "string" ? motivo : null);
    borrarSesion();
  }, []);

  // Para cuando el API responde 401 en cualquier pantalla
  const expirarSesion = useCallback(() => cerrarSesion(AVISO_VENCIDA), [cerrarSesion]);

  // Cuando vence el token se cierra la sesión sola
  useEffect(() => {
    if (!sesion?.expira) return;
    const espera = Math.min(Math.max(0, sesion.expira - Date.now()), ESPERA_MAXIMA_MS);
    const temporizador = setTimeout(expirarSesion, espera);
    return () => clearTimeout(temporizador);
  }, [sesion, expirarSesion]);

  const iniciarSesion = useCallback(async (usuario, clave) => {
    const respuesta = await api.login(usuario, clave);
    // El scope "field" es exclusivo del técnico: las credenciales del panel (RA1) no sirven para escribir
    const permisos = (respuesta.scope ?? "").split(" ");
    if (!permisos.includes("field")) {
      throw Object.assign(new Error("Falta el scope field"), { status: 403 });
    }
    const nueva = {
      token: respuesta.access_token,
      usuario: respuesta.user,
      permisos,
      expira: respuesta.expira ?? null,
    };
    setSesion(nueva);
    setAviso(null);
    await guardarSesion(nueva);
  }, []);

  const valor = useMemo(
    () => ({ sesion, restaurando, aviso, iniciarSesion, cerrarSesion, expirarSesion }),
    [sesion, restaurando, aviso, iniciarSesion, cerrarSesion, expirarSesion]
  );

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion() {
  return useContext(SesionContext);
}
