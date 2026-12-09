import "./global.css";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { SesionProvider } from "./context/SesionContext";
import AppNavigator from "./navigation/AppNavigator";
import { colores } from "./utils/colores";

// Colores de React Navigation alineados con la paleta del proyecto
const tema = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colores.brand,
    background: colores.brandGray,
    card: colores.brandDark,
    text: "#ffffff",
    border: "transparent",
    notification: colores.danger,
  },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <SesionProvider>
        {/* documentTitle: título fijo de la pestaña cuando se abre en el navegador */}
        <NavigationContainer theme={tema} documentTitle={{ formatter: () => "ULA Monitor Técnico" }}>
          <AppNavigator />
        </NavigationContainer>
      </SesionProvider>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
