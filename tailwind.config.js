import forms from '@tailwindcss/forms';
import containerQueries from '@tailwindcss/container-queries';
export default {
  content: ['./design/original-pages/{02,03,04}-*.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'sans-serif'] },
      colors: {
        brand: {
          DEFAULT: '#054734',
          dark: '#031c15',
          forest: '#054734',
          accent: '#00DFA2',
          pill: '#E6F4EA',
          pillText: '#065F46',
        },
        turf: { mint: '#00E676', bgDark: '#04140e', panelDark: '#081612' },
      },
    },
  },
  plugins: [forms, containerQueries],
};
