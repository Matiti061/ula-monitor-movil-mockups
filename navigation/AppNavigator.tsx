// Toda la navegación de la app (React Navigation)
// - Al abrir: se busca la sesión guardada (PantallaCarga)
// - Sin sesión: solo el Login
// - Con sesión: barra de pestañas (Pendientes, Centros, Perfil). Pendientes y Centros tienen su propio stack,
//   así el técnico puede ir a un detalle y volver con el botón atrás sin perder la pestaña
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BarraTabs, { ALTO_BARRA_TABS } from "../components/BarraTabs";
import PantallaCarga from "../components/PantallaCarga";
import { DatosProvider, useDatos } from "../context/DatosContext";
import { useSesion } from "../context/SesionContext";
import { SnackbarProvider } from "../context/SnackbarContext";
import CentroScreen from "../screens/CentroScreen";
import CentrosScreen from "../screens/CentrosScreen";
import IntervencionScreen from "../screens/IntervencionScreen";
import LoginScreen from "../screens/LoginScreen";
import PendientesScreen from "../screens/PendientesScreen";
import PerfilScreen from "../screens/PerfilScreen";
import RegistrarSensorScreen from "../screens/RegistrarSensorScreen";
import { colores } from "../utils/colores";

const Raiz = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Stack de una pestaña: su pantalla principal (sin header, usa el Encabezado propio)
// + las pantallas de detalle, que se abren desde las dos pestañas (ej. un centro desde una intervención)
function StackDePestana({ id, nombre, pantalla }) {
  return (
    <Stack.Navigator
      id={id}
      screenOptions={{
        // Header verde oscuro con texto blanco, como la barra lateral del panel web
        headerStyle: { backgroundColor: colores.brandDark },
        headerTintColor: "#ffffff",
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: colores.brandGray },
      }}
    >
      <Stack.Screen name={nombre} component={pantalla} options={{ headerShown: false }} />
      {/* Los títulos de estas pantallas los completa cada una (número de intervención, nombre del centro) */}
      <Stack.Screen name="Intervencion" component={IntervencionScreen} options={{ title: "Intervención" }} />
      <Stack.Screen name="Centro" component={CentroScreen} options={{ title: "Centro" }} />
      <Stack.Screen name="RegistrarSensor" component={RegistrarSensorScreen} options={{ title: "Registrar sensor" }} />
    </Stack.Navigator>
  );
}

function PendientesStack() {
  return <StackDePestana id="pendientes" nombre="Pendientes" pantalla={PendientesScreen} />;
}

function CentrosStack() {
  return <StackDePestana id="centros" nombre="Centros" pantalla={CentrosScreen} />;
}

function Pestanas() {
  const { intervenciones, cargando } = useDatos();
  const pendientes = intervenciones.length;
  // Insignia roja en la pestaña con la cantidad de pendientes
  const insignia = cargando || pendientes === 0 ? undefined : pendientes > 9 ? "9+" : pendientes;

  return (
    <Tab.Navigator id="pestanas" tabBar={(props) => <BarraTabs {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen
        name="PendientesTab"
        component={PendientesStack}
        options={{ title: "Pendientes", tabBarBadge: insignia }}
      />
      <Tab.Screen name="CentrosTab" component={CentrosStack} options={{ title: "Centros" }} />
      <Tab.Screen name="PerfilTab" component={PerfilScreen} options={{ title: "Perfil" }} />
    </Tab.Navigator>
  );
}

// Con sesión iniciada: datos compartidos + snackbar + pestañas
function Principal() {
  const insets = useSafeAreaInsets();
  return (
    <DatosProvider>
      <SnackbarProvider margenInferior={ALTO_BARRA_TABS + insets.bottom}>
        <Pestanas />
      </SnackbarProvider>
    </DatosProvider>
  );
}

export default function AppNavigator() {
  const { sesion, restaurando } = useSesion();

  // Mientras se busca la sesión guardada no se muestra el login (evita un parpadeo)
  if (restaurando) return <PantallaCarga />;

  return (
    <Raiz.Navigator id="raiz" screenOptions={{ headerShown: false }}>
      {sesion ? (
        <Raiz.Screen name="Principal" component={Principal} />
      ) : (
        <Raiz.Screen name="Login" component={LoginScreen} options={{ animationTypeForReplace: "pop" }} />
      )}
    </Raiz.Navigator>
  );
}
