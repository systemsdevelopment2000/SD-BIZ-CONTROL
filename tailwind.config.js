/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Paleta oficial SD BIZ CONTROL / SD ERP 360 (según especificación exacta)
        sd: {
          electric: '#025FF5',   // Azul eléctrico principal
          midnight: '#021A5B',   // Azul medianoche profundo
          royal: '#0234B2',      // Azul real intenso
          sky: '#069FFB',        // Azul cielo vibrante
          cyan: '#05E4FD',       // Cian brillante
          cyanPastel: '#6EEAFC', // Cian pastel
          obsidian: '#05050B',   // Negro obsidiana de fondo
          charcoal: '#313131',   // Gris carbón oscuro
          metallic: '#59595A',   // Gris medio metálico
          steel: '#89898A',      // Gris acero
          silver: '#B9B8BA',     // Gris plata suave
          pearl: '#E7EAEE',      // Gris perla claro
        },
        brand: {
          50: '#eef6ff',
          100: '#d9ebff',
          200: '#bcdbff',
          300: '#8ec2ff',
          400: '#599eff',
          500: '#025FF5', // Azul eléctrico
          600: '#0234B2', // Azul real
          700: '#021A5B', // Azul medianoche
          800: '#031442',
          900: '#05050B', // Negro obsidiana
          950: '#030307',
        }
      }
    },
  },
  plugins: [],
}
