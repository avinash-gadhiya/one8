/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        leather: '#F4F1EA',
        cream: '#EDE3CF',
        gum: { DEFAULT: '#C68A4E', dark: '#9A6431', light: '#E2B583' },
        stitch: { DEFAULT: '#2F6B57', dark: '#1F4A3C', light: '#5C9A84' },
        gold: '#C9A24A',
        ink: '#1E1B17',
      },
      fontFamily: {
        display: ['Outfit', 'system-ui', 'sans-serif'],
        body: ['Outfit', 'system-ui', 'sans-serif'],
        mono: ['"Reddit Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
