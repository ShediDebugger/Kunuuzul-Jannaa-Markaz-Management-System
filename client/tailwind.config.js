/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Main color: deep green of the Markaz.
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        // Accent: warm gold, used sparingly.
        accent: {
          50: '#fdf9ee',
          100: '#faf0d7',
          200: '#f4dfa9',
          300: '#ecc871',
          400: '#e3b247',
          500: '#d99b2b',
          600: '#bf7d22',
          700: '#9e5d20',
          800: '#814a21',
          900: '#6b3d1f',
        },
        // Warm neutral grays for text, borders and surfaces.
        neutral: {
          50: '#faf9f7',
          100: '#f4f2ee',
          200: '#e8e4dc',
          300: '#d6d0c4',
          400: '#a8a095',
          500: '#857c70',
          600: '#6a6156',
          700: '#544c43',
          800: '#3d3731',
          900: '#2a2621',
        },
        success: { DEFAULT: '#166534', soft: '#e9f5ee', strong: '#14532d' },
        warning: { DEFAULT: '#b45309', soft: '#fdf6e3', strong: '#92400e' },
        danger: { DEFAULT: '#b91c1c', soft: '#fdecec', strong: '#991b1b' },
        info: { DEFAULT: '#1d4ed8', soft: '#eaf2fb', strong: '#1e40af' },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        arabic: ['"Noto Sans Arabic"', 'Inter', 'ui-sans-serif', 'sans-serif'],
        quran: ['Amiri', 'serif'],
      },
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
      },
      spacing: {
        // 44px: the minimum touch target.
        tap: '2.75rem',
        gutter: '1rem',
        'gutter-lg': '1.5rem',
        section: '2rem',
      },
      borderRadius: {
        control: '0.75rem',
        card: '1rem',
        pill: '9999px',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(42 38 33 / 0.04), 0 1px 3px 0 rgb(42 38 33 / 0.08)',
        soft: '0 2px 8px -2px rgb(42 38 33 / 0.10)',
        raised: '0 12px 32px -16px rgb(42 38 33 / 0.28)',
        focus: '0 0 0 3px rgb(21 128 61 / 0.25)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.97)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s ease-in-out infinite',
        'fade-in': 'fade-in 150ms ease-out',
        'scale-in': 'scale-in 150ms ease-out',
        'slide-up': 'slide-up 180ms ease-out',
      },
    },
  },
  plugins: [],
};
