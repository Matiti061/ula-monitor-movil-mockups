/** @type {import('tailwindcss').Config} */
module.exports = {
  // Tailwind solo genera las clases que encuentra en estos archivos
  content: [
    "./App.tsx",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./screens/**/*.{js,jsx,ts,tsx}",
    "./navigation/**/*.{js,jsx,ts,tsx}",
    "./context/**/*.{js,jsx,ts,tsx}",
    "./utils/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      // Misma paleta del panel web (RA1): bg-brand-dark, text-brand, border-brand-light, etc.
      colors: {
        brand: {
          dark: "#124045",
          DEFAULT: "#54867d",
          light: "#86b4a7",
          gray: "#c8d1d9",
        },
        surface: "#eceeed",
        danger: {
          DEFAULT: "#dc2626",
          dark: "#b91c1c",
        },
        // Estados de los sensores (los mismos colores del Dashboard web)
        // ambar = fuera de rango, coral = sin transmitir
        ambar: {
          DEFAULT: "#e9b949",
          chip: "#f7d77a",
          texto: "#5a4100",
          fuerte: "#855c00",
        },
        coral: {
          DEFAULT: "#e57373",
          chip: "#f4a3a3",
          texto: "#6e1c1c",
        },
      },
    },
  },
  plugins: [],
};
