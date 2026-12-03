/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Jua"', '"Noto Sans KR"', 'sans-serif'],
        sans: ['"Noto Sans KR"', 'sans-serif'],
      },
      animation: {
        'bounce-slow': 'bounce 2.2s infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 18px rgba(250, 204, 21, 0.55)' },
          '50%': { boxShadow: '0 0 36px rgba(250, 204, 21, 0.95)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};
