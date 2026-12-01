/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ── The deck ─────────────────────────────────────────────────────
        // The CRM's command deck, lit from a different window: a cool mint
        // light instead of periwinkle, so the two apps are told apart at a
        // glance while reading as one family.
        canvas: '#EDF4F3',
        'canvas-deep': '#E1ECEA',
        surface: '#FFFFFF',
        'surface-2': '#F6FAF9',
        sunken: '#EAF2F1',
        line: '#D8E5E3',
        'line-strong': '#BFD3D0',

        // ── Ink: deep teal slate rather than the CRM's navy ──────────────
        ink: '#0E2229',
        'ink-2': '#45606A',
        'ink-3': '#7F98A0',
        'ink-inv': '#FFFFFF',

        // ── Signal accents (chrome, not chart series) ────────────────────
        // Spirit teal, from the house's own collection colours, deepened so
        // white type on it clears 4.5:1.
        primary: '#0F766E',
        'primary-bright': '#14B8A6',
        'primary-deep': '#115E59',
        electric: '#34D399',

        // ── Categorical series: the CRM's set, validated on white ────────
        // adjacent CVD ΔE 21.0 · normal-vision ΔE 33.0 · all ≥ 3:1 contrast.
        s1: '#0369A1',
        s2: '#EA580C',
        s3: '#2563EB',
        s4: '#E11D48',
        s5: '#5B21B6',
        s6: '#059669',
        other: '#94A3B8',

        // ── Sequential (magnitude): one hue, lightness falling ───────────
        'seq-1': '#8FDCD2',
        'seq-2': '#4CC0B2',
        'seq-3': '#16968B',
        'seq-4': '#0F6F69',
        'seq-5': '#0A4744',

        // ── Status: always shipped with an icon and a word ───────────────
        good: '#047857',
        warn: '#B45309',
        serious: '#C2410C',
        critical: '#BE123C',
      },
      fontFamily: {
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        luxe: '0.24em',
        wide2: '0.12em',
      },
      backgroundImage: {
        // The four tile gradients, always in this order along a KPI row.
        'grad-emerald': 'linear-gradient(135deg, #047857 0%, #10B981 55%, #34D399 100%)',
        'grad-teal': 'linear-gradient(135deg, #0F766E 0%, #14B8A6 60%, #5EEAD4 100%)',
        'grad-sky': 'linear-gradient(135deg, #075985 0%, #0284C7 55%, #38BDF8 100%)',
        'grad-violet': 'linear-gradient(135deg, #5B21B6 0%, #7C3AED 55%, #A78BFA 100%)',
        // The command bar, the status bar and the one action that moves work on.
        'grad-command': 'linear-gradient(100deg, #0A4A46 0%, #0F766E 45%, #0E9F77 100%)',
        // The bottle sits on this.
        'grad-mark': 'linear-gradient(135deg, #0F766E 0%, #14B8A6 55%, #34D399 100%)',
      },
      boxShadow: {
        glass:
          'inset 0 1px 0 0 rgba(255,255,255,0.9), 0 1px 2px 0 rgba(14,34,41,0.05), 0 10px 30px -14px rgba(14,34,41,0.18)',
        lift: '0 18px 46px -18px rgba(14,34,41,0.32), inset 0 1px 0 0 rgba(255,255,255,0.9)',
        tile: '0 10px 26px -12px rgba(14,34,41,0.42)',
        glow: '0 0 0 1px rgba(15,118,110,0.16), 0 8px 26px -10px rgba(15,118,110,0.45)',
      },
      transitionTimingFunction: {
        luxe: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        sweep: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(220%)' },
        },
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
        sweep: 'sweep 7s cubic-bezier(0.4,0,0.2,1) infinite',
        'fade-up': 'fade-up 0.5s cubic-bezier(0.16,1,0.3,1) both',
        'pulse-ring': 'pulse-ring 2.4s cubic-bezier(0.4,0,0.6,1) infinite',
      },
    },
  },
  plugins: [],
}
