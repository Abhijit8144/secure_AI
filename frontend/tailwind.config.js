/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      colors: {
        graphite: {
          950: '#111214',
          900: '#16181c',
          850: '#1a1c20',
          800: '#22252b',
          700: '#2d3038'
        },
        silver: {
          100: '#f4f5f7',
          200: '#e2e5ea',
          300: '#c7ccd4',
          400: '#a1a7b3',
          500: '#7e8490'
        }
      },
      boxShadow: {
        glow: '0 0 22px -6px rgba(226, 229, 234, 0.16)',
        'glow-silver': '0 4px 24px -4px rgba(199, 204, 212, 0.14)'
      }
    }
  },
  plugins: []
};
