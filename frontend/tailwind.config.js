/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071529',
          900: '#0B1F3A',
          800: '#102D54',
          700: '#173C6E',
        },
        royal: {
          600: '#1D4ED8',
          700: '#1E40AF',
          500: '#2563EB',
        },
        tealaccent: {
          500: '#14B8A6',
          600: '#0D9488',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
