// Cliente de la API real de ULA Monitors (FastAPI + MongoDB)
// Tiene las mismas funciones que data/mockApi.ts, así las pantallas no cambian al pasar de una a otra.
// Rutas según el enunciado y /openapi.json del servidor:
//   POST /token, GET /users/me, GET /interventions, PATCH /interventions/{id},
//   GET /sites, GET /sites/{id}, GET /sensors, POST /sensors
import { API_URL } from "./config";

const TIEMPO_MAXIMO_MS = 15000;
const POR_PAGINA = 100;

// Error con el código HTTP y el "detail" que manda FastAPI
// (un texto, o una lista de { loc, msg } cuando falla la validación: 422)
function errorApi(status, detail) {
  const mensaje =
    typeof detail === "string"
      ? detail
      : Array.isArray(detail)
        ? detail.map((d) => d.msg).join(" · ")
        : `Error HTTP ${status}`;
  return Object.assign(new Error(mensaje), { status, detalles: Array.isArray(detail) ? detail : null });
}

// application/x-www-form-urlencoded armado a mano (funciona igual en el teléfono y en web)
function aFormulario(datos) {
  return Object.entries(datos)
    .map(([clave, valor]) => `${encodeURIComponent(clave)}=${encodeURIComponent(String(valor))}`)
    .join("&");
}

// opciones: { token, method, json, form }
async function pedir(ruta, opciones = null) {
  const { token = null, method = "GET", json = undefined, form = undefined } = opciones || {};
  const headers = {};
  let body = undefined;
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  }
  if (form !== undefined) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = aFormulario(form);
  }

  // Si el servidor no responde en 15 s se corta la petición
  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), TIEMPO_MAXIMO_MS);
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, { method, headers, body, signal: controlador.signal });
  } catch {
    throw errorApi(0, "No se pudo conectar con el servidor");
  } finally {
    clearTimeout(limite);
  }

  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }
  if (!respuesta.ok) throw errorApi(respuesta.status, datos?.detail);
  return datos;
}

// Trae todas las páginas de un listado ({ data, meta: { totalCount } })
async function todas(ruta, token) {
  const separador = ruta.includes("?") ? "&" : "?";
  const resultado = [];
  for (let pagina = 1; pagina <= 50; pagina += 1) {
    const r = await pedir(`${ruta}${separador}page=${pagina}&page_size=${POR_PAGINA}`, { token });
    const datos = r?.data ?? [];
    resultado.push(...datos);
    const total = r?.meta?.totalCount ?? resultado.length;
    if (datos.length < POR_PAGINA || resultado.length >= total) break;
  }
  return { data: resultado, meta: { totalCount: resultado.length } };
}

// Lee el contenido del JWT (sub, scopes, exp) sin validarlo: eso lo hace el servidor
export function leerToken(token) {
  try {
    const parte = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const conRelleno = parte + "=".repeat((4 - (parte.length % 4)) % 4);
    return JSON.parse(atob(conRelleno));
  } catch {
    return null;
  }
}

// POST /token -> JWT. Se devuelve el mismo formato que el mock
export async function login(username, password) {
  const respuesta = await pedir("/token", { method: "POST", form: { username, password } });
  const token = respuesta.access_token;
  const contenido = leerToken(token) ?? {};
  const scopes = Array.isArray(contenido.scopes) ? contenido.scopes : [];

  // El nombre para el perfil sale de /users/me (necesita el scope "profile"; si falla se usa el usuario)
  let nombre = username;
  try {
    const yo = await pedir("/users/me", { token });
    nombre = yo?.full_name || yo?.username || username;
  } catch {
    nombre = username;
  }

  return {
    access_token: token,
    token_type: respuesta.token_type,
    scope: scopes.join(" "),
    expira: contenido.exp ? contenido.exp * 1000 : null,
    user: { username: contenido.sub ?? username, name: nombre },
  };
}

// GET /interventions?status=open -> el trabajo pendiente
export async function getInterventions(token, filtros = { status: null }) {
  const status = filtros.status;
  return todas(`/interventions${status ? `?status=${status}` : ""}`, token);
}

// PATCH /interventions/{id} con { outcome, outcome_notes }
export async function closeIntervention(token, id, cuerpo) {
  return pedir(`/interventions/${id}`, {
    token,
    method: "PATCH",
    json: { outcome: cuerpo.outcome, outcome_notes: cuerpo.outcome_notes ?? null },
  });
}

// GET /sites
export async function getSites(token) {
  return todas("/sites", token);
}

// GET /sites/{id} -> detalle con sus sensores
export async function getSite(token, id) {
  return pedir(`/sites/${id}`, { token });
}

// GET /sensors
export async function getSensors(token) {
  return todas("/sensors", token);
}

// POST /sensors
export async function createSensor(token, body) {
  return pedir("/sensors", { token, method: "POST", json: body });
}
