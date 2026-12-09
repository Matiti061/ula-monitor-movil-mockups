import { Platform } from "react-native";

// La misma paleta de tailwind.config.js, pero en JS
// Se usa donde no llega className: íconos, RefreshControl, navegación, sombras y animaciones
export const colores = {
  brandDark: "#124045",
  brand: "#54867d",
  brandLight: "#86b4a7",
  brandGray: "#c8d1d9",
  surface: "#eceeed",
  blanco: "#ffffff",
  danger: "#dc2626",
  dangerDark: "#b91c1c",
  ambar: "#e9b949",
  coral: "#e57373",
  gris: "#6b7280",
  grisClaro: "#9ca3af",
};

// En web no existe el "native driver" de las animaciones; en el teléfono sí
export const NATIVO = Platform.OS !== "web";

// Sombras suaves para tarjetas y botones flotantes (iOS usa shadow*, Android usa elevation)
export const sombraTarjeta = {
  shadowColor: "#0b2427",
  shadowOpacity: 0.12,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3,
};

export const sombraFlotante = {
  shadowColor: "#0b2427",
  shadowOpacity: 0.3,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 5 },
  elevation: 8,
};
