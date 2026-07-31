/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      colors: {
        dark: {
          950: '#070a12',
          900: '#0b0f19',
          850: '#111726',
          800: '#172033',
          750: '#1e293b'
        }
      }
    }
  },
  plugins: []
};
