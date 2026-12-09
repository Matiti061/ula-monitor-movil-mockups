// Pantalla mientras se recupera la sesión guardada al abrir la app
import { ActivityIndicator, Image, Text, View } from "react-native";
import { colores } from "../utils/colores";

export default function PantallaCarga() {
  return (
    <View className="flex-1 items-center justify-center bg-brand-dark">
      <Image
        source={require("../assets/logo.png")}
        accessibilityLabel="Logo de ULA Monitor"
        style={{ width: 112, height: 112, borderRadius: 56, borderWidth: 5, borderColor: "rgba(200, 209, 217, 0.2)" }}
      />
      <ActivityIndicator color={colores.brandLight} style={{ marginTop: 28 }} />
      <Text className="mt-3 text-sm text-brand-light">Restaurando sesión…</Text>
    </View>
  );
}
