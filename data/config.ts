// De dónde salen los datos de la app
// La URL del API se lee de .env (EXPO_PUBLIC_API_BASE_URL, el mismo nombre que usa el repo del grupo).
// Si está vacía, la app usa los datos falsos de data/mockApi.ts (así funciona la demo de GitHub Pages).
const valor = process.env.EXPO_PUBLIC_API_BASE_URL ?? "";

// Se aceptan URLs con "/" final o con "/token" pegado (como venía en el .env del panel web)
export const API_URL = valor.trim().replace(/\/+$/, "").replace(/\/token$/, "");

export const MODO_REAL = API_URL.length > 0;
