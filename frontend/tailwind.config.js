const accent = '#EE3964';
const accentPalette = {
  50: '#fff5f7',
  100: '#fce7ec',
  200: '#f9ced9',
  300: '#f5a0b5',
  400: '#f17190',
  500: accent,
  600: '#ce2a50',
  700: '#a92141',
  800: '#871b34',
  900: '#681428',
  950: '#400b18',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pink: accentPalette,
        rose: accentPalette,
        lotus: accentPalette,
        primary: {
          DEFAULT: accentPalette[500],
          light: accentPalette[300],
          dark: accentPalette[700],
        },
        surface: '#ffffff',
        appbg: '#fdf9fc',
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', '"Noto Sans JP"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Be Vietnam Pro"', '"Zen Maru Gothic"', '"Noto Sans JP"', 'sans-serif'],
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        news: ['"Be Vietnam Pro"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        jp: ['"Zen Maru Gothic"', '"Noto Sans JP"', 'sans-serif'],
      },
      boxShadow: {
        'lotus': '0 10px 28px -6px rgba(238, 57, 100, 0.14), 0 4px 10px -4px rgba(15, 23, 42, 0.04)',
        'lotus-lg': '0 18px 42px -8px rgba(238, 57, 100, 0.22), 0 8px 18px -6px rgba(15, 23, 42, 0.06)',
        'lotus-sm': '0 4px 14px -2px rgba(238, 57, 100, 0.10)',
        'card': '0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 20px -6px rgba(238, 57, 100, 0.06)',
        'card-hover': '0 12px 28px -8px rgba(238, 57, 100, 0.16), 0 4px 12px -4px rgba(15, 23, 42, 0.05)',
      },
      animation: {
        'float': 'float 3s ease-in-out infinite',
        'pulse-subtle': 'pulseSubtle 2.5s infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.85', transform: 'scale(1.02)' },
        }
      }
    },
  },
  plugins: [],
}
