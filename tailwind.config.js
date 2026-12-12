/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#E87524',
          deepOrange: '#C95719',
          gold: '#FFC857',
          cream: '#FFF8ED',
          ivory: '#FFFDF8',
          brown: '#33251D',
          mutedBrown: '#6B5446',
          spice: '#8D2B14',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        warm: '0 10px 30px -10px rgba(51, 37, 29, 0.14)',
        card: '0 4px 20px rgba(232, 117, 36, 0.08)',
      },
    },
  },
  plugins: [],
};
