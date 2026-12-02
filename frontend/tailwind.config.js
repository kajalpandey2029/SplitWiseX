/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        navy: {
          midnight: '#080D1B',
          elevated: '#111A2D',
          card: '#151F33',
          border: '#1E2B45',
          muted: '#91A0B8',
          softwhite: '#F5F7FF',
        },
        brand: {
          50: '#F5F3FF',
          100: '#EBE7FE',
          200: '#D8CFFD',
          300: '#B8A8FC',
          400: '#9385FF',
          500: '#7B69FA',
          600: '#6955F5',
          700: '#5540E0',
          800: '#4533BA',
          900: '#382B96',
        },
        emerald: {
          50: '#ECFDF7',
          100: '#D1FAE9',
          400: '#3CE0AF',
          500: '#20C997',
          600: '#16B083',
          700: '#108D69',
        },
      },
      boxShadow: {
        soft: '0 1px 3px 0 rgba(8, 13, 27, 0.08), 0 1px 2px -1px rgba(8, 13, 27, 0.05)',
        card: '0 10px 30px -6px rgba(8, 13, 27, 0.16), 0 4px 12px -4px rgba(8, 13, 27, 0.08)',
        glow: '0 0 24px -4px rgba(105, 85, 245, 0.35)',
      },
    },
  },
  plugins: [],
};
