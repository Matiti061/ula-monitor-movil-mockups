// Punto único de acceso a los datos: la API real o el mock, según data/config.ts
// Las pantallas y contextos usan siempre `api.*` y no saben cuál de los dos está detrás
import { MODO_REAL } from "./config";
import * as mock from "./mockApi";
import * as real from "./apiReal";

export const api = MODO_REAL ? real : mock;
export { MODO_REAL };
