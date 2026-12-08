/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        bg: v('bg'), card: v('card'), sunken: v('sunken'),
        ink: v('ink'), 'ink-soft': v('ink-soft'), 'ink-muted': v('ink-muted'),
        line: v('line'),
        brand: v('brand'), 'brand-text': v('brand-text'),
        bad: v('bad'), warn: v('warn'), ok: v('ok'), info: v('info'),
      },
      borderRadius: { md: '10px', lg: '14px', xl: '20px' },
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.04), 0 4px 16px rgb(0 0 0 / 0.04)',
        pop: '0 24px 60px rgb(0 0 0 / 0.25)',
        glow: '0 0 16px rgba(252, 36, 84, 0.35)',
      },
      fontFamily: {
        display: ['Montserrat', 'Arial', 'sans-serif'],
        sans: ['Inter', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
