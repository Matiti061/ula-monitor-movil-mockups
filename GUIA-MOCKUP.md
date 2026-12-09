# Guía del mockup: dónde está cada cosa y cómo llevarlo al repo del grupo

Esta guía responde dos preguntas: **dónde está lo de Tailwind (NativeWind) y el resto** y **qué hay que hacer para usar el mockup en `ULA_MONITORS_movil`**.

- Demo para ver el mockup en el navegador: https://matiti061.github.io/ula-monitor-movil-mockups/
- Usuario de prueba: `tecnico` / `ula2026` (hay otro, `admin`, que sirve para ver el error de "sin permiso").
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
data/mockApi.ts               Backend FALSO (se reemplaza por la API real)
utils/                        colores.ts, format.ts (estados, fechas, números, orden), useAhora.ts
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

6. **Quitar lo que es solo del mockup:** el recuadro "Modo demo" del final de `LoginScreen.tsx` y la carpeta `data/`.

---

## 4. Mockup vs. repo del grupo: qué reemplaza a qué

| Mockup | Repo del grupo | Qué hacer |
| --- | --- | --- |
| `data/mockApi.ts` | `hooks/useInterventions.ts`, `useSites.ts`, `useSensors.ts`, `config/api.ts` | La API real. El mockup lee todo desde `context/DatosContext.tsx`: ahí se cambian las llamadas `api.*` por los hooks. |
| `context/SesionContext.tsx` | `hooks/UseAuth.ts` + `components/Login.tsx` (`LoginController`) | El grupo ya tiene la sesión funcionando (guarda el token y la restaura). El `LoginScreen` del mockup puede recibir `state` igual que el `LoginScreen` actual de `App.tsx` (`state.username`, `state.setUsername`, `state.submitLogin`, `state.isLoading`, `state.error`). |
| `screens/LoginScreen.tsx` | `LoginScreen` dentro de `App.tsx` (sin estilos) | Reemplazar por el diseño del mockup. |
| `navigation/AppNavigator.tsx` | `navigation/TabsNavigator.tsx` + `types/navigation.ts` | El mockup agrega los stacks de detalle (`Intervencion`, `Centro`, `RegistrarSensor`) y una tab bar propia. Hay que sumar esas rutas a `types/navigation.ts` (el comentario del grupo ya dice que se va a hacer). |
| `screens/PendientesScreen.tsx` | `screens/InterventionsScreen.tsx` | Mismo propósito. |
| `screens/CentrosScreen.tsx` | `screens/SitesScreen.tsx` | Mismo propósito. |
| `screens/PerfilScreen.tsx` | `screens/ProfileScreen.tsx` | Mismo propósito (el grupo ya pasa `token` y `onLogout`). |

### Nombres de campos que hay que revisar contra la API real

El mockup los asumió y **no son exactamente iguales a los tipos del grupo**. Antes de conectar, confirmar con la documentación del backend:

| Mockup | Hooks del grupo |
| --- | --- |
| `created_by`, `created_at` | `opened_by`, `opened_at` |
| (busca el centro por `site_id` en la lista de centros) | `site_name` ya viene en la intervención |
| `sensor_name`, `position`, `depth`, `oxygen_min`, `oxygen_max`, `status`, `last_reading: { value, at }` | revisar `SiteSensor` en `hooks/useSites.ts` |

### Cosas del mockup que el backend real NO permite

- **"Deshacer" del snackbar.** En el mockup existen `reopenIntervention` y `deleteSensor`, pero la API no deja reabrir intervenciones ni borrar sensores. Con la API real hay que **retrasar el envío** hasta que el snackbar desaparezca (como "deshacer envío" en Gmail): se muestra el aviso, y si pasan unos segundos sin tocar "Deshacer", recién ahí se llama a la API.
- **Sensores recién registrados** aparecen con estado "Esperando primera lectura" (`last_reading: null`). Confirmar que la API real los devuelve así.

---

## 5. Qué conservar y qué no (sugerencia)

**Conservar** (es el diseño): paleta de colores, `components/` completa, `utils/format.ts` (estados, orden por criticidad, fechas y números con coma), la estructura de pestañas + stacks, los patrones (bottom sheet, FAB, snackbar, pull to refresh) y los textos de error.

**Reemplazar o quitar** (es solo del mockup): `data/mockApi.ts`, el cuerpo de `context/SesionContext.tsx` y `context/DatosContext.tsx` (dependen del mock), el recuadro "Modo demo" y los datos inventados.
