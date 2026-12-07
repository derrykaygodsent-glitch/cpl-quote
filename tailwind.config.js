/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cpl: {
          navy: '#1B396B',
          navyDark: '#12274A',
          navyLight: '#285194',
          green: '#8DC53E',
          greenDark: '#73A62B',
          gold: '#C8A84B',
          goldLight: '#E5CD7E',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
