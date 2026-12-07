/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#181615',
          muted: '#6B6A68',
          subtle: '#9A9895',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          soft: '#F5F6F8',
          border: '#E7E8EC',
        },
        pastel: {
          butter: '#FFF6CC',
          sky: '#E0ECFF',
          peach: '#FFE9DB',
          blush: '#F7EBF3',
        },
        accent: {
          orange: '#FF5400',
          copper: '#B8531E',
          blue: '#4B93CA',
        },
        gain: '#0F9D58',
        loss: '#E11D48',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 16px rgba(24, 22, 21, 0.04)',
        elevated: '0 16px 40px rgba(24, 22, 21, 0.09)',
      },
    },
  },
  plugins: [],
};
