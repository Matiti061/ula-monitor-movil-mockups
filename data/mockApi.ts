// Backend falso para los mockups
// Imita las rutas del backend ULA Monitors (FastAPI + MongoDB) con datos inventados y una pequeña demora,
// así las pantallas ya manejan carga, errores y asincronía igual que lo harán con la API real.
// Al conectar el backend, este archivo se reemplaza por llamadas fetch con el JWT en el header Authorization.
//
// Escenarios para probar los errores que pide el enunciado:
// - Contraseña incorrecta -> 401
// - Usuario "admin" (credenciales del RA1): el token no trae el scope "field" -> la app no lo deja entrar
// - Intervención #1036: otro técnico la cierra apenas se carga la lista -> al intentar cerrarla responde 409
// - Registrar un sensor con oxygen_min >= oxygen_max -> 400

import { aFechaApi } from "../utils/format";

const DEMORA_MS = 700;

function esperar(ms = DEMORA_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Error con el código HTTP, igual a lo que se arma al leer response.status de un fetch
function errorApi(status, detail) {
  return Object.assign(new Error(detail), { status });
}

function haceMinutos(minutos) {
  return aFechaApi(new Date(Date.now() - minutos * 60000));
}

// Se entregan copias para que la app no modifique los datos del "servidor" por accidente
function copia(dato) {
  return JSON.parse(JSON.stringify(dato));
}

// ---------- Usuarios de prueba (solo existen en este mock) ----------

const USUARIOS = [
  { username: "tecnico", password: "ula2026", nombre: "Camila Rojas", scope: "field" },
  { username: "admin", password: "ula2026", nombre: "Administrador RA1", scope: "admin" },
];

// ---------- Datos del "servidor" ----------

const sites = [
  { id: 1, name: "Huelmo", area: "Calbuco", active: true, latitude: -41.66, longitude: -73.03 },
  { id: 2, name: "Chaicas", area: "Seno de Reloncaví", active: true, latitude: -41.82, longitude: -72.92 },
  { id: 3, name: "Quenu", area: "Calbuco", active: true, latitude: -41.82, longitude: -73.15 },
  { id: 4, name: "Pilpilehue", area: "Chiloé", active: true, latitude: -42.45, longitude: -73.68 },
  { id: 5, name: "Teupa", area: "Chiloé", active: false, latitude: -42.63, longitude: -73.6 },
];

// valor: última lectura de oxígeno (mg/L), hace: minutos desde esa lectura
function sensor(id, siteId, nombre, position, depth, min, max, status, valor, hace) {
  return {
    id,
    site_id: siteId,
    sensor_name: nombre,
    position,
    depth,
    oxygen_min: min,
    oxygen_max: max,
    status,
    last_reading: { value: valor, at: haceMinutos(hace) },
  };
}

const sensors = [
  // Huelmo
  sensor(11, 1, "Jaula 101 3m", "jaula", 3, 5, 9, "ok", 7.4, 4),
  sensor(12, 1, "Jaula 101 10m", "jaula", 10, 5, 9, "out_of_range", 4.1, 6),
  sensor(13, 1, "Jaula 102 3m", "jaula", 3, 5, 9, "ok", 7.9, 3),
  sensor(14, 1, "Jaula 102 12m", "jaula", 12, 5, 9, "out_of_range", 3.6, 5),
  sensor(15, 1, "Pontón A 2m", "ponton", 2, 5, 10, "ok", 8.2, 2),
  sensor(16, 1, "Pontón A 8m", "ponton", 8, 5, 10, "no_data", 6.8, 300),
  // Chaicas
  sensor(21, 2, "Jaula 201 4m", "jaula", 4, 5, 9, "ok", 7.1, 5),
  sensor(22, 2, "Jaula 201 12m", "jaula", 12, 5, 9, "out_of_range", 4.6, 7),
  sensor(23, 2, "Jaula 202 4m", "jaula", 4, 5, 9, "ok", 7.6, 4),
  sensor(24, 2, "Jaula 202 12m", "jaula", 12, 5, 9, "ok", 5.4, 6),
  sensor(25, 2, "Pontón Norte 3m", "ponton", 3, 5, 10, "no_data", 7.0, 1560),
  // Quenu
  sensor(31, 3, "Jaula 301 5m", "jaula", 5, 5, 9, "ok", 7.8, 3),
  sensor(32, 3, "Jaula 301 15m", "jaula", 15, 4.5, 9, "no_data", 5.9, 190),
  sensor(33, 3, "Jaula 302 5m", "jaula", 5, 5, 9, "ok", 8.0, 2),
  sensor(34, 3, "Pontón Sur 2m", "ponton", 2, 5, 10, "ok", 8.6, 4),
  // Pilpilehue
  sensor(41, 4, "Jaula 401 3m", "jaula", 3, 5, 9, "ok", 8.1, 3),
  sensor(42, 4, "Jaula 401 9m", "jaula", 9, 5, 9, "ok", 7.0, 5),
  sensor(43, 4, "Jaula 402 3m", "jaula", 3, 5, 9, "ok", 8.3, 2),
  sensor(44, 4, "Pontón B 4m", "ponton", 4, 5, 10, "ok", 7.7, 6),
  // Teupa (centro inactivo)
  sensor(51, 5, "Jaula 501 5m", "jaula", 5, 5, 9, "no_data", 6.2, 17280),
  sensor(52, 5, "Pontón C 3m", "ponton", 3, 5, 10, "no_data", 7.3, 17280),
];

function intervencion(id, siteId, sensorId, reason, haceMin, createdBy = "admin.ula") {
  return {
    id,
    site_id: siteId,
    sensor_id: sensorId,
    reason,
    status: "open",
    created_by: createdBy,
    created_at: haceMinutos(haceMin),
    outcome: null,
    notes: null,
    closed_by: null,
    closed_at: null,
  };
}

const interventions = [
  intervencion(1031, 2, 25, "El Pontón Norte no transmite desde ayer. Revisar batería y conexión del datalogger.", 1500),
  intervencion(1034, 1, 12, "Oxígeno bajo el mínimo (4,1 mg/L) en Jaula 101 a 10 m. Verificar calibración y comparar con sonda portátil.", 190),
  intervencion(1036, 3, 32, "El sensor de Jaula 301 a 15 m no transmite desde la madrugada.", 150, "operaciones.sur"),
  intervencion(1038, 1, null, "Revisión general del centro tras el temporal: confirmar anclajes de los pontones y estado del cableado.", 55, "operaciones.sur"),
  intervencion(1039, 2, 22, "Lecturas fuera de rango intermitentes durante la noche en Jaula 201 a 12 m.", 380),
  intervencion(1041, 1, 14, "Oxígeno críticamente bajo (3,6 mg/L) en Jaula 102 a 12 m. Prioridad alta.", 35),
  intervencion(1042, 1, 16, "El sensor del Pontón A a 8 m dejó de enviar datos esta mañana.", 240),
  intervencion(1043, 4, null, "Instalar y registrar un sensor nuevo en Jaula 402 a 12 m según el plan de ampliación.", 1320),
  // Cerrada hoy por el técnico de prueba (aparece en "Mi jornada")
  {
    ...intervencion(1029, 1, 11, "Lecturas congeladas en Jaula 101 a 3 m.", 600),
    status: "closed",
    outcome: "back_online",
    notes: "Se reinició el datalogger y volvió a transmitir.",
    closed_by: "tecnico",
    closed_at: haceMinutos(95),
  },
];

const RESULTADOS_VALIDOS = ["back_online", "replaced", "reconfigured", "no_fault_found"];

let siguienteSensorId = 100;
let consultasAbiertas = 0;
let primeraLectura = true;

// ---------- Lo que "pasa en terreno" mientras la app está abierta ----------
// Así el pull to refresh muestra cambios de verdad

function antesDeConsultarAbiertas() {
  // En la primera recarga llega una intervención nueva abierta desde el panel
  if (consultasAbiertas === 1 && !interventions.some((i) => i.id === 1046)) {
    interventions.push(
      intervencion(1046, 2, 24, "Tendencia a la baja en Jaula 202 a 12 m (5,4 mg/L). Revisar antes de que salga de rango.", 0)
    );
  }
}

function despuesDeConsultarAbiertas() {
  consultasAbiertas += 1;
  // Justo después de la primera carga, otro técnico cierra la #1036.
  // La app todavía la muestra como pendiente: si se intenta cerrar, el API responde 409
  if (consultasAbiertas === 1) {
    const otra = interventions.find((i) => i.id === 1036);
    Object.assign(otra, {
      status: "closed",
      outcome: "back_online",
      closed_by: "tecnico.norte",
      closed_at: aFechaApi(new Date()),
    });
  }
}

// Cada recarga trae lecturas un poco distintas, como si los sensores siguieran midiendo
function refrescarLecturas() {
  if (primeraLectura) {
    primeraLectura = false;
    return;
  }
  sensors.forEach((s) => {
    if (s.status === "no_data" || !s.last_reading) return;
    let valor = s.last_reading.value + (Math.random() - 0.5) * 0.3;
    if (s.status === "ok") valor = Math.min(s.oxygen_max - 0.1, Math.max(s.oxygen_min + 0.1, valor));
    if (s.status === "out_of_range") valor = Math.min(s.oxygen_min - 0.2, Math.max(2.5, valor));
    s.last_reading = { value: Math.round(valor * 10) / 10, at: haceMinutos(1 + Math.floor(Math.random() * 4)) };
  });
}

// ---------- Permisos ----------

function usuarioDelToken(token) {
  const usuario = USUARIOS.find((u) => `mock-token-${u.username}` === token);
  if (!usuario) throw errorApi(401, "Could not validate credentials");
  return usuario;
}

// Escribir (cerrar, registrar) es exclusivo del scope "field" del técnico
function exigirScopeTecnico(usuario) {
  if (usuario.scope !== "field") throw errorApi(403, "Not enough permissions");
}

// ---------- Rutas ----------

// POST /token -> devuelve el JWT
export async function login(username, password) {
  await esperar(900);
  const usuario = USUARIOS.find((u) => u.username === username && u.password === password);
  if (!usuario) throw errorApi(401, "Incorrect username or password");
  return {
    access_token: `mock-token-${usuario.username}`,
    token_type: "bearer",
    scope: usuario.scope,
    user: { username: usuario.username, name: usuario.nombre },
  };
}

// GET /interventions?status=open -> el trabajo pendiente
export async function getInterventions(token, filtros = { status: null }) {
  await esperar();
  usuarioDelToken(token);
  const status = filtros.status;
  if (status === "open") antesDeConsultarAbiertas();
  const data = interventions.filter((i) => !status || i.status === status);
  const respuesta = { data: copia(data), meta: { totalCount: data.length } };
  if (status === "open") despuesDeConsultarAbiertas();
  return respuesta;
}

// PATCH /interventions/{id} -> cerrar con outcome y notas opcionales
// El servidor registra quién la cerró y cuándo a partir del token
export async function closeIntervention(token, id, cuerpo) {
  await esperar();
  const usuario = usuarioDelToken(token);
  exigirScopeTecnico(usuario);
  const encontrada = interventions.find((i) => i.id === id);
  if (!encontrada) throw errorApi(404, "Intervention not found");
  if (encontrada.status === "closed") throw errorApi(409, "Intervention already closed");
  if (!RESULTADOS_VALIDOS.includes(cuerpo.outcome)) throw errorApi(400, "Invalid outcome");
  Object.assign(encontrada, {
    status: "closed",
    outcome: cuerpo.outcome,
    notes: cuerpo.notes || null,
    closed_by: usuario.username,
    closed_at: aFechaApi(new Date()),
  });
  return copia(encontrada);
}

// Solo existe en el mock, para el "Deshacer": el backend real no permite reabrir (ver README)
export async function reopenIntervention(token, id) {
  await esperar(350);
  usuarioDelToken(token);
  const encontrada = interventions.find((i) => i.id === id);
  if (!encontrada) throw errorApi(404, "Intervention not found");
  Object.assign(encontrada, { status: "open", outcome: null, notes: null, closed_by: null, closed_at: null });
  return copia(encontrada);
}

// GET /sites -> lista de centros
export async function getSites(token) {
  await esperar();
  usuarioDelToken(token);
  return { data: copia(sites), meta: { totalCount: sites.length } };
}

// GET /sites/{id} -> detalle del centro con sus sensores
export async function getSite(token, id) {
  await esperar();
  usuarioDelToken(token);
  const site = sites.find((s) => s.id === id);
  if (!site) throw errorApi(404, "Site not found");
  refrescarLecturas();
  return copia({ ...site, sensors: sensors.filter((s) => s.site_id === id) });
}

// GET /sensors -> todos los sensores (para armar el resumen de cada centro)
export async function getSensors(token) {
  await esperar();
  usuarioDelToken(token);
  refrescarLecturas();
  return { data: copia(sensors), meta: { totalCount: sensors.length } };
}

// POST /sensors -> registrar un sensor en un centro
export async function createSensor(token, body) {
  await esperar();
  const usuario = usuarioDelToken(token);
  exigirScopeTecnico(usuario);
  const campos = ["site_id", "sensor_name", "position", "depth", "oxygen_min", "oxygen_max"];
  const faltan = campos.filter((campo) => body[campo] === null || body[campo] === undefined || body[campo] === "");
  if (faltan.length > 0) throw errorApi(422, `Missing fields: ${faltan.join(", ")}`);
  if (!sites.some((s) => s.id === body.site_id)) throw errorApi(404, "Site not found");
  if (body.oxygen_min >= body.oxygen_max) throw errorApi(400, "oxygen_min must be lower than oxygen_max");
  // Recién instalado: todavía no tiene lecturas
  const nuevo = { id: siguienteSensorId++, ...body, status: "no_data", last_reading: null };
  sensors.push(nuevo);
  return copia(nuevo);
}

// Solo existe en el mock, para el "Deshacer": el backend real no permite borrar sensores (ver README)
export async function deleteSensor(token, id) {
  await esperar(350);
  usuarioDelToken(token);
  const indice = sensors.findIndex((s) => s.id === id);
  if (indice >= 0) sensors.splice(indice, 1);
}
