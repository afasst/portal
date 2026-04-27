/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx,html}",
  ],
  theme: {
    extend: {
      colors: {
        'afa-dark': '#212121',
        'afa-red': '#b21212',
        'afa-red-hover': '#8e0e0e',
        'brand-red': '#b21212',
        'brand-dark': '#1a1a1a',
        'bg-light': '#f4f4f5',
        // Neon/Vibrant Alerts
        'neon-green': '#00ff41',
        'neon-red': '#ff3131',
        'neon-yellow': '#ffeb3b',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'shimmer': {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.6s ease-out forwards',
        'slide-up': 'slide-up 0.5s ease-out forwards',
        'shimmer': 'shimmer 2s infinite',
      },
    },
  },
  plugins: [],
}
