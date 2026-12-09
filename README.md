<div align="center">

<img src="assets/logo.png" alt="Logo de ULA Monitor" width="120" />

# ULA Monitor · Técnico en terreno

**App móvil del técnico que visita los centros de cultivo para resolver intervenciones y registrar sensores**

Proyecto RA2 del curso **Tecnologías Web y Móviles** (mismo equipo y misma estética del panel web del RA1)

</div>

---

> **Estado actual: mockups funcionales con datos falsos.** Todavía no se conecta al backend ULA Monitors.
> Toda la información sale de [`data/mockApi.ts`](data/mockApi.ts), que imita las rutas del API (con demoras y errores incluidos).

> **Para llevar el mockup al repo del grupo, lee [GUIA-MOCKUP.md](GUIA-MOCKUP.md):** dice dónde está lo de Tailwind/NativeWind, qué archivos reemplazan a cuáles y qué hay que cambiar en `tailwind.config.js` del repo del grupo.
>
> **Demo en el navegador:** https://matiti061.github.io/ula-monitor-movil-mockups/ (la carpeta `docs/` es solo esa versión compilada).

## Tecnologías

Las mismas de las clases 12, 13 y 14:

| Qué | Para qué |
| --- | --- |
| **Expo SDK 58** + **React Native 0.88** | App nativa para Android e iOS, se prueba con **Expo Go** |
| **NativeWind 4** + **Tailwind 3** | Estilos con `className`, igual que en el panel web |
| **React Navigation 7** | Stack (detalle con botón atrás) + Tabs (barra inferior) |
| **pnpm** | Gestor de paquetes |

El código está escrito estilo JavaScript dentro de archivos `.tsx`, como en clases.

## Cómo correrla

```bash
pnpm install
pnpm start
```

Escanea el código QR con **Expo Go** (el teléfono y el computador deben estar en la misma red Wi‑Fi).
En iPhone, antes de `pnpm start`, inicia sesión con `pnpm expo login`.

Para verla en el navegador: `pnpm web` (sirve para revisar diseño; el pull to refresh solo funciona en el teléfono).

**Credenciales de prueba:** aparecen en la pantalla de login (botón **Usar**).

## Pantallas

| Pestaña | Pantalla | Qué hace |
| --- | --- | --- |
| — | **Login** | Usuario y contraseña de técnico. Muestra los errores del API: credenciales incorrectas (401) y credenciales sin permiso de técnico (scope `field`). |
| Pendientes | **Pendientes** | Intervenciones abiertas (el trabajo del técnico). Filtro por centro y orden en *bottom sheets*. |
| Pendientes | **Intervención** | Centro, sensor afectado, motivo, quién la abrió y cuándo + formulario de cierre (resultado y notas opcionales). |
| Centros | **Centros** | Centros con el estado de sus sensores, buscador, orden/filtro en *bottom sheet* y FAB **+ Sensor**. |
| Centros | **Centro** | Qué revisar al llegar: contadores, pendientes del centro, perfil por profundidad (columnas de agua, como en el panel web) y lista de sensores por criticidad. Tocar un sensor abre su detalle en un *bottom sheet*. |
| Centros | **Registrar sensor** | Nombre, posición (jaula/pontón), profundidad y rango de oxígeno. |
| Perfil | **Mi perfil** | Datos del técnico, resumen de la jornada y cierre de sesión (con confirmación en *bottom sheet*). |

### Patrones de interacción

- **Tab bar** inferior para cambiar entre Pendientes, Centros y Perfil (con la cantidad de pendientes en rojo).
- **Bottom sheets** para filtrar, ordenar, elegir el centro y ver el detalle rápido de un sensor.
- **FAB "+ Sensor"** para registrar un sensor nuevo (sube solo cuando aparece un snackbar).
- **Snackbar con "Deshacer"** al cerrar una intervención o registrar un sensor.
- **Pull to refresh** en vez de botón de actualizar (desliza hacia abajo en cualquier lista).

## Escenarios para probar los errores que pide el enunciado

| Error | Cómo verlo |
| --- | --- |
| Credenciales inválidas (401) | Login con una contraseña incorrecta. |
| Scope inválido | Login con las credenciales del panel RA1 (aparecen en la pantalla de login). |
| Intervención ya cerrada (409) | Intenta cerrar la **#1036**: "otro técnico" la cierra apenas se carga la lista. |
| Rango de oxígeno inválido (400) | Registra un sensor con mínimo mayor o igual que el máximo. |

Además, el **primer pull to refresh** en Pendientes trae una intervención nueva (#1046) y saca la #1036, para que se note que la recarga funciona.

## Estructura

```
App.tsx                 Proveedores + NavigationContainer
navigation/             Toda la navegación (login, tabs y stacks)
screens/                Una pantalla por archivo
components/             BottomSheet, Fab, BarraTabs, tarjetas, chips...
context/                Sesión, datos compartidos y snackbar (React Context + Hooks)
data/mockApi.ts         Backend falso: se reemplaza al conectar el API
utils/                  Formatos (fechas, oxígeno), colores y helpers
tailwind.config.js      Paleta del panel web (brand-dark, brand, brand-light...)
```

## Pendiente para conectar el backend

1. Reemplazar las funciones de `data/mockApi.ts` por `fetch` al backend, con el JWT en el header `Authorization: Bearer <token>`. Las pantallas no cambian: ya manejan carga, errores y respuestas como si fuera el API real.
2. Confirmar con la documentación del API los nombres de campos que se asumieron (`created_by`, `position`, `sensor_name`, `outcome`, `notes`...) y el método para cerrar (`PATCH /interventions/{id}`).
3. Guardar el token en el teléfono (por ejemplo con `expo-secure-store`) para **mantener la sesión** al cerrar la app. Hoy vive en memoria.
4. **"Deshacer" con el API real:** el backend no permite reabrir intervenciones ni borrar sensores. En el mock existen `reopenIntervention` y `deleteSensor` solo para la demo. Con el API real, el envío se debe retrasar hasta que el snackbar desaparezca (como "deshacer envío" en Gmail).
5. Quitar el recuadro "Modo demo" del login.

## Notas técnicas

- `react-native-css-interop` está como dependencia directa porque pnpm instala en modo aislado y NativeWind la necesita visible desde el proyecto.
- `tsconfig.json` no usa modo estricto: así el código estilo JS no se llena de marcas rojas, pero el editor sigue avisando de errores reales.
- El API habla en hora de Chile: las fechas se leen como hora local del teléfono, sin conversiones.
