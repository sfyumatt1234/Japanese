/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        jp: [
          '"Noto Sans JP"',
          '"Hiragino Kaku Gothic ProN"',
          '"Yu Gothic"',
          'Meiryo',
          'system-ui',
          'sans-serif',
        ],
      },
      colors: {
        sakura: {
          50: '#fff5f7',
          100: '#ffe4ec',
          200: '#ffc6d9',
          300: '#ff9fbc',
          400: '#ff6f99',
          500: '#ef4478',
          600: '#d12a60',
          700: '#a51d4c',
          800: '#761637',
          900: '#4f0f25',
        },
      },
    },
  },
  plugins: [],
};
