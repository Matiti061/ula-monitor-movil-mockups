<div align="center">

<img src="assets/logo.png" alt="Logo de ULA Monitor" width="120" />

# ULA Monitor · Técnico en terreno

**App móvil del técnico que visita los centros de cultivo para resolver intervenciones y registrar sensores**

Proyecto RA2 del curso **Tecnologías Web y Móviles** (mismo equipo y misma estética del panel web del RA1)

</div>

---

> **Estado actual: conectada a la API de ULA Monitors, con modo de datos falsos de respaldo.**
> Si existe `.env` con la URL del API, la app usa el servidor real. Si no, usa [`data/mockApi.ts`](data/mockApi.ts) (así funciona la demo web).

> **Para llevar esto al repo del grupo, lee [GUIA-MOCKUP.md](GUIA-MOCKUP.md):** dice dónde está lo de Tailwind/NativeWind, qué archivos reemplazan a cuáles y qué hay que cambiar en `tailwind.config.js` del repo del grupo.
>
> **Demo en el navegador (datos falsos):** https://matiti061.github.io/ula-monitor-movil-mockups/ (la carpeta `docs/` es solo esa versión compilada).

## Tecnologías

Las mismas de las clases 12, 13 y 14:

| Qué | Para qué |
| --- | --- |
| **Expo SDK 58** + **React Native 0.88** | App nativa para Android e iOS, se prueba con **Expo Go** |
| **NativeWind 4** + **Tailwind 3** | Estilos con `className`, igual que en el panel web |
| **React Navigation 7** | Stack (detalle con botón atrás) + Tabs (barra inferior) |
| **expo-secure-store** | Guarda la sesión cifrada en el teléfono |
| **pnpm** | Gestor de paquetes |

El código está escrito estilo JavaScript dentro de archivos `.tsx`, como en clases.

## Cómo correrla

1. Instala las dependencias:
   ```bash
   pnpm install
   ```
2. **Para usar la API real:** copia `.env.example` como `.env` y completa la URL del API (pídela al grupo). El `.env` no se sube al repositorio.
   **Para usar datos falsos:** no crees el `.env` (o deja la URL vacía).
3. Levanta el proyecto y escanea el QR con **Expo Go** (teléfono y computador en la misma red Wi‑Fi):
   ```bash
   pnpm start
   ```
   En iPhone, antes de `pnpm start`, inicia sesión con `pnpm expo login`.
   Si cambias el `.env`, reinicia con `pnpm start --clear` para que tome la URL nueva.

Para verla en el navegador: `pnpm web` (sirve para revisar diseño; el pull to refresh solo funciona en el teléfono).

**Credenciales:** con la API real se usan las de técnico del grupo, escritas en el login (**nunca** van en el código ni en el `.env`). Con datos falsos, aparecen en el login con el botón **Usar**.

## Pantallas

| Pestaña | Pantalla | Qué hace |
| --- | --- | --- |
| — | **Login** | Usuario y contraseña de técnico. Muestra los errores del API: credenciales incorrectas (401) y credenciales sin permiso de técnico (scope `field`). La sesión se mantiene al cerrar la app. |
| Pendientes | **Pendientes** | Intervenciones abiertas (el trabajo del técnico). Filtro por centro y orden en *bottom sheets*. |
| Pendientes | **Intervención** | Centro, sensor afectado, motivo, quién la abrió y cuándo + formulario de cierre (resultado y notas opcionales). |
| Centros | **Centros** | Centros con el estado de sus sensores, buscador, orden/filtro en *bottom sheet* y FAB **+ Sensor**. |
| Centros | **Centro** | Qué revisar al llegar: contadores, pendientes del centro, perfil por profundidad (columnas de agua, como en el panel web) y lista de sensores por criticidad. Tocar un sensor abre su detalle en un *bottom sheet*. |
| Centros | **Registrar sensor** | Nombre, posición (jaula/pontón), profundidad y rango de oxígeno. |
| Perfil | **Mi perfil** | Datos del técnico, a qué hora vence la sesión, resumen de la jornada y cierre de sesión (con confirmación en *bottom sheet*). |

### Patrones de interacción

- **Tab bar** inferior para cambiar entre Pendientes, Centros y Perfil (con la cantidad de pendientes en rojo).
- **Bottom sheets** para filtrar, ordenar, elegir el centro y ver el detalle rápido de un sensor.
- **FAB "+ Sensor"** para registrar un sensor nuevo (sube solo cuando aparece un snackbar).
- **Snackbar con "Deshacer"** al cerrar una intervención o registrar un sensor (ver abajo cómo funciona).
- **Pull to refresh** en vez de botón de actualizar (desliza hacia abajo en cualquier lista).

### Cómo funciona "Deshacer"

La API **no permite** reabrir una intervención ni borrar un sensor. Por eso el cambio se envía recién **5 segundos después** de confirmarlo: durante ese tiempo aparece el snackbar con una barra de cuenta regresiva y el botón **Deshacer**, que cancela sin enviar nada. Si el servidor responde un error, se muestra en la misma pantalla.

### Sesión

- El token se guarda cifrado en el teléfono (`expo-secure-store`; en el navegador, `localStorage`) y se recupera al abrir la app.
- El token del servidor UAT dura unos 30 minutos: al vencer, la app vuelve al login con el aviso "Tu sesión expiró". Lo mismo si el API responde 401.

## Errores que se muestran en pantalla (los que pide el enunciado)

| Error | Con la API real | Con datos falsos |
| --- | --- | --- |
| Credenciales inválidas (401) | Contraseña incorrecta | Contraseña incorrecta |
| Scope inválido | Credenciales del panel RA1 | Usuario `admin` (botón **Usar** muestra las de prueba) |
| Intervención ya cerrada (409) | Si otro técnico la cerró antes | Cerrar la **#1036** (otro técnico la cierra apenas se carga la lista) |
| Rango de oxígeno inválido | La API responde **422** (no 400 como dice el enunciado); se manejan los dos | Mínimo mayor o igual que el máximo |

Con datos falsos, el **primer pull to refresh** en Pendientes trae una intervención nueva (#1046) y saca la #1036, para que se note que la recarga funciona.

## Estructura

```
App.tsx                 Proveedores + NavigationContainer
navigation/             Toda la navegación (login, tabs y stacks)
screens/                Una pantalla por archivo
components/             BottomSheet, Fab, BarraTabs, tarjetas, chips...
context/                Sesión, datos compartidos y snackbar (React Context + Hooks)
data/config.ts          Lee la URL del .env y decide: API real o datos falsos
data/api.ts             Punto único de acceso: exporta la API real o el mock
data/apiReal.ts         Cliente de la API real (fetch con JWT, paginación y tiempo límite)
data/mockApi.ts         Datos falsos con las mismas funciones que la API real
utils/                  Formatos, colores, sesión guardada (almacen.ts)
tailwind.config.js      Paleta del panel web (brand-dark, brand, brand-light...)
```

## Notas técnicas

- La API real se revisó con su `/openapi.json`: cerrar es `PATCH /interventions/{id}` con `{ outcome, outcome_notes }`; las intervenciones traen `opened_by` y `created_at`; los sensores, `sensor_name`, `position`, `depth`, `oxygen_min`, `oxygen_max`, `status` y `last_reading`.
- El servidor UAT es **compartido con otros grupos**: cerrar una intervención o registrar un sensor cambia datos que todos ven.
- `react-native-css-interop` está como dependencia directa porque pnpm instala en modo aislado y NativeWind la necesita visible desde el proyecto.
- `tsconfig.json` no usa modo estricto: así el código estilo JS no se llena de marcas rojas, pero el editor sigue avisando de errores reales.
- El API habla en hora de Chile: las fechas se leen como hora local del teléfono, sin conversiones.
