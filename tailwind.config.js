/** @type {import('tailwindcss').Config} */

/**
 * Every colour is a CSS variable (src/index.css), so a dark card can turn the
 * tokens inside it around (`.on-dark`) and every component in it follows.
 */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ── The room: warm parchment lit by a honey glow ──────────────────
        canvas: v('canvas'),
        surface: v('surface'),
        'surface-2': v('surface-2'),
        sunken: v('sunken'),
        line: v('line'),
        'line-strong': v('line-strong'),

        // ── Ink: a warm near-black, like dark amber glass ──────────────────
        ink: v('ink'),
        'ink-2': v('ink-2'),
        'ink-3': v('ink-3'),
        'ink-inv': v('ink-inv'),

        // ── Actions and the one accent ─────────────────────────────────────
        // Black pills on the light page; honey pills inside a dark card.
        primary: v('primary'),
        'on-primary': v('on-primary'),
        honey: v('honey'),
        'honey-soft': v('honey-soft'),
        'honey-ink': v('honey-ink'),

        // ── Status: always shipped with a word, never colour alone ─────────
        good: v('good'),
        'good-soft': v('good-soft'),
        warn: v('warn'),
        'warn-soft': v('warn-soft'),
        critical: v('critical'),
        'critical-soft': v('critical-soft'),
        info: v('info'),
        'info-soft': v('info-soft'),

        // ── Chart series: one frozen order, validated on #FFFDF9 ───────────
        // Named for perfume notes: rose, amber, iris, vetiver, marine, leather.
        // Adjacent CVD ΔE 14.2 · normal-vision ΔE 19.9 · all ≥ 3:1.
        s1: '#C0436C',
        s2: '#BF840C',
        s3: '#7D4E9F',
        s4: '#6A8A1F',
        s5: '#2F67B1',
        s6: '#B9532F',
      },
      fontFamily: {
        display: ['Jost', 'system-ui', 'sans-serif'],
        sans: ['Jost', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      borderRadius: {
        card: '28px',
        tile: '18px',
      },
      boxShadow: {
        glass:
          'inset 0 1px 0 0 rgba(255,255,255,0.75), 0 1px 2px 0 rgba(60,44,14,0.04), 0 18px 40px -24px rgba(60,44,14,0.24)',
        lift: '0 28px 60px -26px rgba(40,30,10,0.38), 0 2px 8px 0 rgba(40,30,10,0.06)',
        tile: '0 14px 30px -18px rgba(40,30,10,0.35)',
        glow: '0 8px 20px -10px rgba(30,27,22,0.55)',
      },
      transitionTimingFunction: {
        luxe: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(1)', opacity: '0.55' },
          '70%,100%': { transform: 'scale(2.1)', opacity: '0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s cubic-bezier(0.16,1,0.3,1) both',
        'pulse-ring': 'pulse-ring 2.4s cubic-bezier(0.4,0,0.6,1) infinite',
      },
    },
  },
  plugins: [],
}
