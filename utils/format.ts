// Helpers para mostrar los datos del API de forma legible
// El API habla en hora de Chile y sin zona horaria ("2026-11-19T09:40:00"),
// así que las fechas se leen como hora local del teléfono, sin conversiones

// Estados de un sensor: mismos textos y colores que el Dashboard del panel web
// chip/chipTexto: insignia con fondo; color: punto, borde y marcador
export const ESTADOS_SENSOR = {
  out_of_range: {
    label: "Fuera de rango",
    color: "#e9b949",
    chip: "bg-ambar-chip",
    chipTexto: "text-ambar-texto",
    valorTexto: "text-ambar-fuerte",
    icono: "trending-down-outline",
  },
  no_data: {
    label: "Sin transmitir",
    color: "#e57373",
    chip: "bg-coral-chip",
    chipTexto: "text-coral-texto",
    // La última lectura de un sensor callado está desactualizada: se muestra en gris
    valorTexto: "text-gray-400",
    icono: "cloud-offline-outline",
  },
  ok: {
    label: "Buen funcionamiento",
    color: "#54867d",
    chip: "bg-brand-light/30",
    chipTexto: "text-brand-dark",
    valorTexto: "text-brand-dark",
    icono: "checkmark-circle-outline",
  },
};

// Resultados posibles al cerrar una intervención (campo "outcome" del API)
export const RESULTADOS = [
  {
    valor: "back_online",
    titulo: "Volvió a transmitir",
    descripcion: "El sensor se recuperó y está enviando datos otra vez.",
    icono: "wifi-outline",
  },
  {
    valor: "replaced",
    titulo: "Sensor reemplazado",
    descripcion: "Se cambió el equipo por uno nuevo.",
    icono: "swap-horizontal-outline",
  },
  {
    valor: "reconfigured",
    titulo: "Reconfigurado",
    descripcion: "Se ajustó la calibración o la configuración.",
    icono: "options-outline",
  },
  {
    valor: "no_fault_found",
    titulo: "Sin falla encontrada",
    descripcion: "Se revisó y todo estaba en orden.",
    icono: "checkmark-done-outline",
  },
];

export function nombreResultado(valor) {
  return RESULTADOS.find((r) => r.valor === valor)?.titulo ?? valor;
}

// Posición de un sensor (campo "position" del API)
export const POSICIONES = {
  jaula: "Jaula",
  ponton: "Pontón",
};

// ---------- Fechas ----------

function dosDigitos(n) {
  return String(n).padStart(2, "0");
}

// Date de JS -> texto como lo usa el API ("2026-11-19T09:40:00")
export function aFechaApi(fecha) {
  return (
    `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}` +
    `T${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}:${dosDigitos(fecha.getSeconds())}`
  );
}

// Texto del API -> Date de JS (se arma a mano para no depender de cómo cada teléfono interpreta el texto)
export function desdeFechaApi(texto) {
  const [dia, hora = "00:00:00"] = texto.split("T");
  const [anio, mes, d] = dia.split("-").map(Number);
  const [hh, mm, ss] = hora.split(":").map(Number);
  return new Date(anio, mes - 1, d, hh, mm, ss || 0);
}

// "hace 5 min", "hace 3 h", "hace 2 días". Acepta texto del API o un Date
export function haceCuanto(fecha) {
  if (!fecha) return "sin registros";
  const momento = typeof fecha === "string" ? desdeFechaApi(fecha) : fecha;
  const minutos = Math.floor((Date.now() - momento.getTime()) / 60000);
  if (minutos < 1) return "recién";
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 48) return `hace ${horas} h`;
  return `hace ${Math.floor(horas / 24)} días`;
}

// "2026-11-19T09:40:00" -> "19-11 09:40"
export function formatearFecha(texto) {
  if (!texto) return "";
  const [dia, hora] = texto.split("T");
  const [, mes, d] = dia.split("-");
  return `${d}-${mes} ${hora.slice(0, 5)}`;
}

// "2026-11-19T09:40:00" -> "19-11-2026 09:40"
export function formatearFechaLarga(texto) {
  if (!texto) return "";
  const [dia, hora] = texto.split("T");
  const [anio, mes, d] = dia.split("-");
  return `${d}-${mes}-${anio} ${hora.slice(0, 5)}`;
}

// "2026-11-19T09:40:00" -> "09:40"
export function formatearHora(texto) {
  if (!texto) return "";
  return texto.split("T")[1].slice(0, 5);
}

// ---------- Números ----------

// 4.1 -> "4,1" (coma decimal, como se escribe en Chile)
export function formatearNumero(valor, decimales = 1) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "—";
  return Number(valor).toFixed(decimales).replace(".", ",");
}

export function formatearOxigeno(valor) {
  if (valor === null || valor === undefined) return "—";
  return `${formatearNumero(valor)} mg/L`;
}

// Profundidad sin decimales de sobra: 10 -> "10", 7.5 -> "7,5"
export function formatearProfundidad(valor) {
  if (valor === null || valor === undefined) return "—";
  return Number.isInteger(valor) ? String(valor) : formatearNumero(valor);
}

// Lee lo que el técnico escribe en un campo numérico ("4,5" o "4.5"). Vacío -> null, inválido -> NaN
export function leerNumero(texto) {
  const limpio = String(texto ?? "").trim().replace(",", ".");
  if (!limpio) return null;
  const numero = Number(limpio);
  return Number.isFinite(numero) ? numero : NaN;
}

// ---------- Sensores ----------

// "Jaula 101 10m" -> "Jaula 101" (la estructura donde está instalado)
export function nombreEstructura(nombreSensor) {
  return nombreSensor.replace(/\s+[\d.,]+\s*m$/i, "");
}

// Un sensor recién registrado todavía no tiene lecturas
export function sinLecturas(sensor) {
  return !sensor.last_reading;
}

// Orden de "qué revisar al llegar": fuera de rango (oxígeno más bajo primero),
// luego sin transmitir (el que lleva más tiempo callado primero), después los recién instalados
// que esperan su primera lectura y al final los que funcionan bien
const PRIORIDAD = { out_of_range: 0, no_data: 1, ok: 3 };

function prioridad(sensor) {
  return sinLecturas(sensor) ? 2 : (PRIORIDAD[sensor.status] ?? 3);
}

export function porCriticidad(a, b) {
  const pa = prioridad(a);
  const pb = prioridad(b);
  if (pa !== pb) return pa - pb;
  if (pa === 1) {
    return desdeFechaApi(a.last_reading.at).getTime() - desdeFechaApi(b.last_reading.at).getTime();
  }
  if (pa === 2) return a.id - b.id;
  return a.last_reading.value - b.last_reading.value;
}

// Para buscar sin importar mayúsculas ni tildes: "Chiloé" -> "chiloe"
export function normalizar(texto) {
  return String(texto ?? "")
    .toLowerCase()
    .replace(/[áàä]/g, "a")
    .replace(/[éèë]/g, "e")
    .replace(/[íìï]/g, "i")
    .replace(/[óòö]/g, "o")
    .replace(/[úùü]/g, "u");
}

// Cuántos sensores hay en cada estado.
// Los recién instalados (sin ninguna lectura) se cuentan aparte: no transmitir todavía no es una falla
export function contarEstados(sensores) {
  return {
    ok: sensores.filter((s) => s.status === "ok").length,
    fuera: sensores.filter((s) => s.status === "out_of_range").length,
    sinDatos: sensores.filter((s) => s.status === "no_data" && !sinLecturas(s)).length,
    nuevos: sensores.filter((s) => sinLecturas(s)).length,
  };
}

// 1 -> "1 sensor", 3 -> "3 sensores"
export function plural(n, singular, pluralTexto = `${singular}s`) {
  return `${n} ${n === 1 ? singular : pluralTexto}`;
}
