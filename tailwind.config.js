/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './packages/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Stitch & Material Design 3 Tokens
        primary: {
          DEFAULT: '#0050cb',
          container: '#0066ff',
          fixed: '#dae1ff',
          'fixed-dim': '#b3c5ff',
        },
        'on-primary': {
          DEFAULT: '#ffffff',
          container: '#f8f7ff',
          fixed: '#001849',
          'fixed-variant': '#003fa4',
        },
        'inverse-primary': '#b3c5ff',
        secondary: {
          DEFAULT: '#515f78',
          container: '#d2e0fe',
          fixed: '#d6e3ff',
          'fixed-dim': '#b9c7e4',
        },
        'on-secondary': {
          DEFAULT: '#ffffff',
          container: '#55637d',
          fixed: '#0d1c32',
          'fixed-variant': '#39475f',
        },
        surface: {
          DEFAULT: '#f7f9fb',
          dim: '#d8dadc',
          bright: '#f7f9fb',
          variant: '#e0e3e5',
          tint: '#0054d6',
          container: {
            lowest: '#ffffff',
            low: '#f2f4f6',
            DEFAULT: '#eceef0',
            high: '#e6e8ea',
            highest: '#e0e3e5',
          },
        },
        'on-surface': {
          DEFAULT: '#191c1e',
          variant: '#424656',
        },
        'inverse-surface': '#2d3133',
        'inverse-on-surface': '#eff1f3',
        outline: {
          DEFAULT: '#727687',
          variant: '#c2c6d8',
        },
        tertiary: {
          DEFAULT: '#a33200',
          container: '#cc4204',
          fixed: '#ffdbd0',
          'fixed-dim': '#ffb59d',
        },
        'on-tertiary': {
          DEFAULT: '#ffffff',
          container: '#fff6f4',
          fixed: '#390c00',
          'fixed-variant': '#832600',
        },
        error: {
          DEFAULT: '#ba1a1a',
          container: '#ffdad6',
        },
        'on-error': {
          DEFAULT: '#ffffff',
          container: '#93000a',
        },
        background: '#f7f9fb',
        'on-background': '#191c1e',

        // Legacy compat tokens
        navy: {
          DEFAULT: '#071C44',
          light: '#0D275A',
          dark: '#04122C',
        },
        bluewave: {
          50: '#F0F6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#0050cb', // Mapped to primary
          700: '#0043aa',
          800: '#003388',
          900: '#071C44',
        },
        ice: '#DBEAFE',
        canvas: '#F7FAFB',
        stroke: '#E2E8F0',
        textMain: '#191C1E',
        mutedText: '#424656',
      },
      spacing: {
        'space-xs': '4px',
        'space-sm': '8px',
        'space-md': '16px',
        'space-lg': '24px',
        'space-xl': '48px',
        gutter: '24px',
        margin: '32px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        body: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        headline: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        sm: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.07), 0 2px 4px -2px rgba(0, 0, 0, 0.05)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -4px rgba(0, 0, 0, 0.04)',
        card: '0 2px 8px rgba(15, 23, 42, 0.04)',
        elevated: '0 12px 28px rgba(0, 80, 203, 0.08)',
        modal: '0 25px 90px rgba(7, 28, 68, 0.25)',
      },
    },
  },
  plugins: [],
};
