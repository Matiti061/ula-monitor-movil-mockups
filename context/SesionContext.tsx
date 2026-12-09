// Sesión del técnico: guarda el token que entrega /token para usarlo en las demás peticiones
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import * as api from "../data/mockApi";

const SesionContext = createContext(null);

export function SesionProvider({ children }) {
  // Por ahora la sesión vive en memoria: al cerrar la app se vuelve al login.
  // Al conectar la API, aquí se guardaría el token en el teléfono (por ejemplo con expo-secure-store)
  const [sesion, setSesion] = useState(null);

  const iniciarSesion = useCallback(async (usuario, clave) => {
    const respuesta = await api.login(usuario, clave);
    // El scope "field" es exclusivo del técnico: las credenciales del panel (RA1) no sirven para escribir
    const permisos = (respuesta.scope ?? "").split(" ");
    if (!permisos.includes("field")) {
      throw Object.assign(new Error("Falta el scope field"), { status: 403 });
    }
    setSesion({ token: respuesta.access_token, usuario: respuesta.user });
  }, []);

  const cerrarSesion = useCallback(() => setSesion(null), []);

  const valor = useMemo(
    () => ({ sesion, iniciarSesion, cerrarSesion }),
    [sesion, iniciarSesion, cerrarSesion]
  );

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion() {
  return useContext(SesionContext);
}
