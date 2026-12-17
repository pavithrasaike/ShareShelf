/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#174D3A',
        mint: '#DDF3E7',
        canvas: '#F8FAF7',
        accent: '#F4C95D',
        ink: '#202923',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        lift: '0 12px 30px -12px rgba(23, 77, 58, 0.25)',
      },
    },
  },
  plugins: [],
};
