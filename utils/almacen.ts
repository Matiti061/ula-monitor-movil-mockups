// Guarda la sesión en el teléfono para no pedir login cada vez que se abre la app
// En el teléfono usa expo-secure-store (almacenamiento cifrado); en web, localStorage
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const CLAVE = "ula_monitor_sesion";
const EN_WEB = Platform.OS === "web";

export async function leerSesionGuardada() {
  try {
    const texto = EN_WEB ? globalThis.localStorage?.getItem(CLAVE) : await SecureStore.getItemAsync(CLAVE);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export async function guardarSesion(sesion) {
  try {
    const texto = JSON.stringify(sesion);
    if (EN_WEB) globalThis.localStorage?.setItem(CLAVE, texto);
    else await SecureStore.setItemAsync(CLAVE, texto);
  } catch {
    // Si no se puede guardar, la sesión igual funciona mientras la app esté abierta
  }
}

export async function borrarSesion() {
  try {
    if (EN_WEB) globalThis.localStorage?.removeItem(CLAVE);
    else await SecureStore.deleteItemAsync(CLAVE);
  } catch {
    // Nada que hacer
  }
}
