/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        ocean: {
          950: '#020c18',
          900: '#041226',
          800: '#06213d',
          700: '#0a3358',
          600: '#104878',
          500: '#1a6399',
          400: '#2d86be',
          300: '#4aa8d8',
          200: '#7cc6ea',
          100: '#b8e1f5',
        },
        hull: {
          DEFAULT: '#e8f4f8',
          dark: '#93b5c6',
        },
        compliant: '#10c97a',
        deficit: '#f44e6a',
        warning: '#f7a740',
        neutral: '#7eb3c8',
      },
    },
  },
  plugins: [],
};
