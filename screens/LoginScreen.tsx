// Inicio de sesión del técnico
// Mismo diseño del login del panel web: fondo verde oscuro, logo redondo y campos tipo píldora
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSesion } from "../context/SesionContext";
import { MODO_REAL } from "../data/api";
import { colores } from "../utils/colores";

// Mensaje según lo que respondió el API
function mensajeDeLogin(error) {
  if (error.status === 401) {
    return {
      titulo: "Credenciales incorrectas",
      mensaje: "Usuario o contraseña incorrectos. Revisa los datos e inténtalo de nuevo.",
    };
  }
  if (error.status === 403) {
    return {
      titulo: "Sin permiso de técnico",
      mensaje: "Estas credenciales no tienen el permiso «field». Las del panel (RA1) no sirven aquí: usa las de técnico.",
    };
  }
  return {
    titulo: "Sin conexión",
    mensaje: "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
  };
}

// Campo tipo píldora con el ícono en un círculo a la izquierda (como en el panel web)
function CampoLogin({ ref = null, icono, error = null, derecha = null, ...props }) {
  return (
    <View className="mt-5">
      <View
        className={`h-14 flex-row items-center rounded-full border-2 bg-brand/80 ${error ? "border-red-400" : "border-transparent"}`}
      >
        <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-brand-gray">
          <Ionicons name={icono} size={24} color={colores.brandDark} />
        </View>
        <TextInput
          ref={ref}
          placeholderTextColor="rgba(200, 209, 217, 0.85)"
          className="h-12 flex-1 px-4 text-base font-bold tracking-wider text-white"
          {...props}
        />
        {derecha}
      </View>
      {error ? (
        <View className="mt-2 flex-row items-center pl-16">
          <Ionicons name="alert-circle" size={15} color="#fecaca" />
          <Text className="ml-1.5 text-sm font-medium text-red-200">{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

// Mensajes de validación de cada campo (null = sin error)
const SIN_ERRORES = { usuario: null, clave: null };

export default function LoginScreen() {
  const { iniciarSesion, aviso } = useSesion();
  const insets = useSafeAreaInsets();
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [errores, setErrores] = useState(SIN_ERRORES);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(false);
  const claveRef = useRef(null);

  const ingresar = async () => {
    if (cargando) return;
    Keyboard.dismiss();
    setError(null);

    const nuevos = {
      usuario: usuario.trim() ? null : "Ingresa tu usuario.",
      clave: clave ? null : "Ingresa tu contraseña.",
    };
    setErrores(nuevos);
    if (nuevos.usuario || nuevos.clave) return;

    setCargando(true);
    try {
      await iniciarSesion(usuario.trim(), clave);
      // Con la sesión guardada, la navegación cambia sola a las pestañas
    } catch (err) {
      setError(mensajeDeLogin(err));
      setCargando(false);
    }
  };

  // Solo para los mockups: completa las credenciales de prueba
  const usarDemo = () => {
    setUsuario("tecnico");
    setClave("ula2026");
    setErrores(SIN_ERRORES);
    setError(null);
  };

  return (
    <View className="flex-1 bg-brand-dark">
      {/* Círculos decorativos de fondo (en una capa recortada aparte) */}
      <View className="absolute inset-0 overflow-hidden" style={{ pointerEvents: "none" }}>
        <View className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand/20" />
        <View className="absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-brand-light/10" />
      </View>

      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            paddingHorizontal: 24,
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 24,
          }}
        >
          {/* Portada */}
          <View className="items-center">
            <Image
              source={require("../assets/logo.png")}
              accessibilityLabel="Logo de ULA Monitor"
              style={{ width: 144, height: 144, borderRadius: 72, borderWidth: 6, borderColor: "rgba(200, 209, 217, 0.2)" }}
            />
            <Text className="mt-5 text-4xl font-bold tracking-wide text-brand-gray">ULA MONITOR</Text>
            <Text className="mt-1 text-center text-base text-brand-light">Técnico en terreno · centros de cultivo</Text>
          </View>

          {/* Formulario */}
          <View className="mt-10">
            <Text className="text-2xl font-extrabold tracking-wider text-brand-gray" accessibilityRole="header">
              INICIAR SESIÓN
            </Text>
            <Text className="mt-1 text-sm text-brand-light">Ingresa tus credenciales de técnico para continuar</Text>
          </View>

          {aviso && !error ? (
            <View accessibilityRole="alert" className="mt-5 flex-row rounded-xl border border-brand-light/60 bg-white/10 p-3">
              <Ionicons name="time-outline" size={20} color={colores.brandLight} />
              <Text className="ml-2 flex-1 text-sm leading-5 text-brand-gray">{aviso}</Text>
            </View>
          ) : null}

          {error ? (
            <View accessibilityRole="alert" className="mt-5 flex-row rounded-xl border border-red-400 bg-red-500/20 p-3">
              <Ionicons name="alert-circle" size={20} color="#fecaca" />
              <View className="ml-2 flex-1">
                <Text className="font-bold text-red-100">{error.titulo}</Text>
                <Text className="mt-0.5 text-sm leading-5 text-red-100">{error.mensaje}</Text>
              </View>
            </View>
          ) : null}

          <CampoLogin
            icono="person"
            placeholder="Usuario"
            value={usuario}
            onChangeText={(texto) => {
              setUsuario(texto);
              if (errores.usuario) setErrores((prev) => ({ ...prev, usuario: null }));
            }}
            error={errores.usuario}
            editable={!cargando}
            maxLength={25}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            returnKeyType="next"
            onSubmitEditing={() => claveRef.current?.focus()}
          />

          <CampoLogin
            ref={claveRef}
            icono="lock-closed"
            placeholder="Contraseña"
            value={clave}
            onChangeText={(texto) => {
              setClave(texto);
              if (errores.clave) setErrores((prev) => ({ ...prev, clave: null }));
            }}
            error={errores.clave}
            editable={!cargando}
            maxLength={25}
            secureTextEntry={!verClave}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={ingresar}
            derecha={
              <Pressable
                onPress={() => setVerClave((v) => !v)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="mr-4 rounded-full p-1"
              >
                <Ionicons name={verClave ? "eye-off-outline" : "eye-outline"} size={22} color={colores.brandGray} />
              </Pressable>
            }
          />

          <Pressable
            onPress={ingresar}
            disabled={cargando}
            accessibilityRole="button"
            accessibilityState={{ busy: cargando }}
            className="mt-8 h-14 w-56 flex-row items-center justify-center self-center rounded-xl bg-brand-gray active:bg-white"
          >
            {cargando ? <ActivityIndicator color={colores.brandDark} /> : null}
            <Text className={`text-lg font-extrabold tracking-wider text-brand-dark ${cargando ? "ml-2" : ""}`}>
              {cargando ? "INGRESANDO" : "INGRESAR"}
            </Text>
          </Pressable>

          {/* Con datos falsos se muestran las credenciales de prueba. Con la API real, nunca: se escriben a mano */}
          {MODO_REAL ? (
            <Text className="mt-10 text-center text-xs text-brand-light">Conectado al servidor de ULA Monitors</Text>
          ) : (
            <View className="mt-10 flex-row items-center rounded-xl border border-white/10 bg-white/5 p-3">
              <View className="flex-1">
                <Text className="text-xs font-bold uppercase tracking-wider text-brand-light">Modo demo · datos falsos</Text>
                <Text className="mt-1 text-sm text-brand-gray">Técnico: tecnico / ula2026</Text>
                <Text className="text-sm text-brand-gray">Panel RA1 (sin permiso): admin / ula2026</Text>
              </View>
              <Pressable
                onPress={usarDemo}
                accessibilityRole="button"
                className="ml-2 rounded-lg bg-white/10 px-3 py-2 active:bg-white/20"
              >
                <Text className="text-sm font-bold text-white">Usar</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
