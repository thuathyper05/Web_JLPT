/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lotus: {
          50: '#fdf2f8',
          100: '#fce7f3',
          200: '#fbcfe8',
          300: '#f472b6',
          400: '#f43f5e',
          500: '#ec4899', // Hồng cánh sen tươi chuẩn
          600: '#db2777', // Hồng sen đậm nét chủ đạo
          700: '#be185d', // Hồng sen sâu quý phái
          800: '#9d174d',
          900: '#831843',
        },
        primary: {
          DEFAULT: '#db2777',
          light: '#f472b6',
          dark: '#be185d',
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
        'lotus': '0 10px 28px -6px rgba(219, 39, 119, 0.14), 0 4px 10px -4px rgba(15, 23, 42, 0.04)',
        'lotus-lg': '0 18px 42px -8px rgba(219, 39, 119, 0.22), 0 8px 18px -6px rgba(15, 23, 42, 0.06)',
        'lotus-sm': '0 4px 14px -2px rgba(219, 39, 119, 0.10)',
        'card': '0 1px 2px rgba(15, 23, 42, 0.04), 0 6px 20px -6px rgba(219, 39, 119, 0.06)',
        'card-hover': '0 12px 28px -8px rgba(219, 39, 119, 0.16), 0 4px 12px -4px rgba(15, 23, 42, 0.05)',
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
