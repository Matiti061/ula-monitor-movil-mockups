# Guía del mockup: dónde está cada cosa y cómo llevarlo al repo del grupo

Esta guía responde dos preguntas: **dónde está lo de Tailwind (NativeWind) y el resto** y **qué hay que hacer para usar el mockup en `ULA_MONITORS_movil`**.

- Demo para ver el mockup en el navegador: https://matiti061.github.io/ula-monitor-movil-mockups/
- La app ya está **conectada a la API real** (si existe `.env` con la URL) y usa datos falsos si no existe. Ver la sección 6.
- En la demo (datos falsos) el usuario de prueba es `tecnico` / `ula2026` (hay otro, `admin`, para ver el error de "sin permiso").
- Todo el código fuente es el mockup. En el repositorio de GitHub, la carpeta `docs/` solo contiene la versión web ya compilada para GitHub Pages: **no hay que tocarla ni copiarla**.

---

## 1. Dónde está lo de Tailwind / NativeWind

Son **6 archivos en la raíz**. Son los mismos que trae la plantilla `rn-new --nativewind` de las clases, más la paleta de colores.

| Archivo | Qué hace |
| --- | --- |
| [`tailwind.config.js`](tailwind.config.js) | **El más importante.** Tiene (1) `content`: las carpetas donde Tailwind busca clases y (2) `theme.extend.colors`: la paleta del panel web (`brand`, `surface`, `danger`, `ambar`, `coral`). |
| [`global.css`](global.css) | Las 3 líneas `@tailwind base/components/utilities`. |
| [`babel.config.js`](babel.config.js) | Activa NativeWind en Babel (`jsxImportSource: "nativewind"` y `nativewind/babel`). |
| [`metro.config.js`](metro.config.js) | Conecta `global.css` con Metro (`withNativeWind`). |
| [`nativewind-env.d.ts`](nativewind-env.d.ts) | Tipos para que TypeScript acepte `className`. |
| [`declaraciones.d.ts`](declaraciones.d.ts) | Permite `import "./global.css"` sin error de TypeScript. |

Además, en [`App.tsx`](App.tsx) la **primera línea** es `import "./global.css";`. Sin eso no se aplica ningún estilo.

### Cómo se usa en el código

Igual que en las clases: `className` en vez de `style`.

```tsx
<View className="rounded-2xl bg-surface p-4">
  <Text className="text-lg font-bold text-brand-dark">Huelmo</Text>
</View>
```

Tres excepciones donde se usa `style` y no `className`, a propósito:

- **Animaciones** (`Animated.View`): `className` no funciona ahí.
- **Valores calculados**: anchos en porcentaje, posiciones del perfil por profundidad, colores que dependen del estado del sensor.
- **Sombras**: están en `utils/colores.ts` (`sombraTarjeta`, `sombraFlotante`) porque iOS y Android las definen distinto.

### Los colores (los mismos del panel web del RA1)

| Clase | Color | Dónde se usa |
| --- | --- | --- |
| `brand-dark` | `#124045` | Encabezados, tab bar, FAB, textos principales |
| `brand` | `#54867d` | Botones primarios, pestaña activa |
| `brand-light` | `#86b4a7` | Bordes, subtítulos sobre verde oscuro |
| `brand-gray` | `#c8d1d9` | Fondo de las pantallas |
| `surface` | `#eceeed` | Tarjetas |
| `danger` / `danger-dark` | `#dc2626` / `#b91c1c` | Errores, cerrar sesión |
| `ambar-*` | `#e9b949` y variantes | Sensor **fuera de rango** |
| `coral-*` | `#e57373` y variantes | Sensor **sin transmitir** |

**Ojo:** los mismos colores están repetidos en [`utils/colores.ts`](utils/colores.ts), porque hay lugares donde `className` no llega: los íconos, el `RefreshControl` (pull to refresh) y las animaciones. Si cambian un color, hay que cambiarlo en los dos archivos.

---

## 2. Mapa de carpetas

```
App.tsx                       Providers + NavigationContainer (importa global.css)
index.ts                      Punto de entrada (registerRootComponent)
navigation/AppNavigator.tsx   TODA la navegación: Login -> Tabs -> Stacks de cada pestaña
screens/                      Una pantalla por archivo (7)
components/                   Piezas reutilizables (17): BottomSheet, Fab, BarraTabs, tarjetas, chips...
context/                      Sesión, datos compartidos y snackbar (React Context + Hooks)
data/config.ts                Lee la URL del .env: API real o datos falsos
data/api.ts                   Punto único de acceso (exporta la API real o el mock)
data/apiReal.ts               Cliente de la API real (fetch + JWT + paginación + tiempo límite)
data/mockApi.ts               Datos falsos con las mismas funciones
utils/                        colores.ts, format.ts (estados, fechas, números, orden), useAhora.ts,
                              almacen.ts (sesión guardada en el teléfono)
assets/logo.png               Logo de ULA Monitor
```

### Pantallas ([`screens/`](screens))

| Archivo | Pestaña | Contenido |
| --- | --- | --- |
| `LoginScreen.tsx` | (sin sesión) | Login con el diseño del panel web |
| `PendientesScreen.tsx` | Pendientes | Intervenciones abiertas, filtro por centro y orden en bottom sheets, pull to refresh |
| `IntervencionScreen.tsx` | Pendientes / Centros | Detalle de la intervención + formulario de cierre (outcome y notas) |
| `CentrosScreen.tsx` | Centros | Lista de centros, buscador, orden/filtro en bottom sheet, FAB "+ Sensor" |
| `CentroScreen.tsx` | Centros / Pendientes | Sensores del centro: perfil por profundidad y lista por criticidad |
| `RegistrarSensorScreen.tsx` | Centros | Formulario para registrar un sensor |
| `PerfilScreen.tsx` | Perfil | Datos del técnico, jornada y cerrar sesión |

### Patrones de interacción y dónde viven

| Patrón | Archivo |
| --- | --- |
| Tab bar | [`components/BarraTabs.tsx`](components/BarraTabs.tsx) (se conecta con `tabBar={...}` en `navigation/AppNavigator.tsx`) |
| Bottom sheet | [`components/BottomSheet.tsx`](components/BottomSheet.tsx) (+ `OpcionHoja.tsx` para las filas) |
| FAB "+" | [`components/Fab.tsx`](components/Fab.tsx) |
| Snackbar con "Deshacer" | [`context/SnackbarContext.tsx`](context/SnackbarContext.tsx) (se usa con `const { mostrar } = useSnackbar()`) |
| Pull to refresh | `RefreshControl` dentro de cada `FlatList` / `ScrollView` de las pantallas |

---

## 3. Cómo llevarlo al repo del grupo (`ULA_MONITORS_movil`)

El repo del grupo **ya tiene la misma base** (Expo 58 + NativeWind + React Navigation, con `babel.config.js`, `metro.config.js` y `global.css` equivalentes). Así que **no hay que reconfigurar nada de eso**; solo faltan estas cosas:

1. **Ampliar `content` en el `tailwind.config.js` del grupo.** Hoy dice:
   ```js
   content: ['./App.{js,ts,tsx}', './components/**/*.{js,ts,tsx}'],
   ```
   Tailwind solo genera las clases que encuentra en esas rutas. Como el mockup usa clases en otras carpetas, **sin este cambio los estilos de `screens/`, `navigation/`, `context/` y `utils/` no se aplican** (y no da ningún error, simplemente se ve sin estilo). Debe quedar así:
   ```js
   content: [
     './App.{js,ts,tsx}',
     './components/**/*.{js,ts,tsx}',
     './screens/**/*.{js,ts,tsx}',
     './navigation/**/*.{js,ts,tsx}',
     './context/**/*.{js,ts,tsx}',
     './utils/**/*.{js,ts,tsx}',
   ],
   ```
   (`utils/` incluye `format.ts`, que tiene clases como `bg-ambar-chip` escritas dentro de objetos.)

2. **Copiar la paleta.** En el `tailwind.config.js` del grupo el tema está vacío (`extend: {}`). Hay que pegar el bloque `theme.extend.colors` de [`tailwind.config.js`](tailwind.config.js).

3. **Instalar los íconos:**
   ```bash
   pnpm expo install @expo/vector-icons
   ```
   (Los íconos son `Ionicons`. Para ver la app en el navegador además hacen falta `react-native-web`, `react-dom` y `@expo/metro-runtime`, pero es opcional.)

4. **Copiar archivos**, en este orden:
   - `utils/` completa y `assets/logo.png`
   - `components/` completa (no depende de la API)
   - `context/SnackbarContext.tsx` (no depende de la API)
   - `screens/` y `navigation/AppNavigator.tsx` (ver sección 4: aquí hay que conectar los hooks)

5. **TypeScript:** el repo del grupo tiene `"strict": true`. El mockup está escrito estilo JavaScript (sin tipos, como en clases), así que el editor va a marcar en rojo los `props` de los componentes. La app corre igual. Opciones: poner `"strict": false` (como el mockup) o ir tipando de a poco.

6. **Lo que es solo de la demo:** el recuadro "Modo demo" del login ya se oculta solo cuando hay API real. `data/mockApi.ts` se puede borrar si no quieren el modo de datos falsos (entonces `data/api.ts` exportaría solo `apiReal`).

---

## 4. Mockup vs. repo del grupo: qué reemplaza a qué

| Mockup | Repo del grupo | Qué hacer |
| --- | --- | --- |
| `data/apiReal.ts` + `context/DatosContext.tsx` | `hooks/useInterventions.ts`, `useSites.ts`, `useSensors.ts`, `config/api.ts` | Hacen lo mismo. `apiReal.ts` ya está probado contra el servidor UAT. Pueden quedarse con uno de los dos (si usan sus hooks, corrijan lo de la tabla de abajo). |
| `context/SesionContext.tsx` + `utils/almacen.ts` | `hooks/UseAuth.ts` + `components/Login.tsx` (`LoginController`) | Los dos guardan y restauran la sesión. El `LoginScreen` del mockup puede recibir `state` igual que el `LoginScreen` actual de `App.tsx`. |
| `screens/LoginScreen.tsx` | `LoginScreen` dentro de `App.tsx` (sin estilos) | Reemplazar por el diseño del mockup. |
| `navigation/AppNavigator.tsx` | `navigation/TabsNavigator.tsx` + `types/navigation.ts` | El mockup agrega los stacks de detalle (`Intervencion`, `Centro`, `RegistrarSensor`) y una tab bar propia. Hay que sumar esas rutas a `types/navigation.ts`. |
| `screens/PendientesScreen.tsx` | `screens/InterventionsScreen.tsx` | Mismo propósito. |
| `screens/CentrosScreen.tsx` | `screens/SitesScreen.tsx` | Mismo propósito. |
| `screens/PerfilScreen.tsx` | `screens/ProfileScreen.tsx` | Mismo propósito. |

### Campos confirmados con la API real (servidor UAT, `/openapi.json`)

Revisado directo contra el servidor. **Ojo, hay diferencias con los tipos del repo del grupo:**

| Qué | La API real usa | Repo del grupo usa | Consecuencia |
| --- | --- | --- | --- |
| Notas al cerrar | `outcome_notes` | `notes` (`hooks/useInterventions.ts`, línea ~250) | **Las notas se pierden sin dar error**: la API ignora `notes`. Hay que cambiarlo a `outcome_notes`. |
| Fecha en que se abrió | `created_at` | `opened_at` | Llega vacío. |
| Quién la abrió | `opened_by` | `opened_by` | OK |
| Nombre del centro / sensor | No vienen en la intervención (solo `site_id` y `sensor_id`) | `site_name`, `sensor_name` | Llegan vacíos: hay que buscarlos con `/sites` y `/sensors`. |
| Sensor | `sensor_name`, `position` (`jaula`/`ponton`), `depth`, `oxygen_min`, `oxygen_max`, `status`, `transmitting`, `last_reading: { value, at }` | — | El mockup ya usa estos nombres. |
| Rango de oxígeno invertido | Responde **422** con `oxygen_min must be below oxygen_max` | Maneja 400 y 422 | OK (el enunciado dice 400, pero la API real responde 422). |
| `oxygen_min` | Tiene que ser **mayor que 0** (si no, 422) | — | El formulario del mockup ya lo valida. |
| Token | JWT con `scopes: ["profile","read","field"]` y `exp` (dura ~30 min) | — | El mockup lee `scopes` para rechazar credenciales sin `field` y `exp` para cerrar la sesión cuando vence. |

### "Deshacer" con la API real

La API no permite reabrir intervenciones ni borrar sensores. Por eso, en el mockup el cambio **se envía 5 segundos después** de confirmarlo: mientras tanto el snackbar muestra una barra de cuenta regresiva y "Deshacer" cancela sin enviar nada. Si el servidor responde un error (409, 422...), se muestra en la misma pantalla. Está en `screens/IntervencionScreen.tsx` y `screens/RegistrarSensorScreen.tsx` (busquen `SEGUNDOS_PARA_DESHACER`).

## 5. Qué conservar y qué no (sugerencia)

**Conservar** (es el diseño): paleta de colores, `components/` completa, `utils/format.ts` (estados, orden por criticidad, fechas y números con coma), la estructura de pestañas + stacks, los patrones (bottom sheet, FAB, snackbar con "Deshacer", pull to refresh) y los textos de error.

**Decidir** (lógica): usar `data/apiReal.ts` + los contextos del mockup, o los hooks del grupo (corrigiendo `outcome_notes`, `created_at` y los nombres de centro/sensor).

**Quitar si no lo quieren**: `data/mockApi.ts` y el modo de datos falsos.

---

## 6. Conectar a la API real

1. Copiar `.env.example` como `.env` y poner la URL del API en `EXPO_PUBLIC_API_BASE_URL` (el mismo nombre que usa el repo del grupo). El `.env` no se sube.
2. Reiniciar con `pnpm start --clear` (Expo mete la URL en el código al compilar).
3. Entrar con las credenciales de técnico del grupo, **escribiéndolas en el login**. No se guardan en el código.

**Cuidado:** el servidor UAT es compartido con otros grupos. Cerrar una intervención o registrar un sensor cambia datos que todos ven.
