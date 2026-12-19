/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        alvena: {
          gold: '#FDB813',
          amber: '#FF9800',
          orange: '#FF6A00',
          cream: '#FFF9F0',
          peach: '#FFF2E2',
          sand: '#F7EFE4',
          ink: '#1A1612',
          muted: '#6B6259',
        },
      },
      borderRadius: {
        alvena: '20px',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(255, 136, 0, 0.08), 0 1px 2px rgba(26, 22, 18, 0.04)',
        'glass-hover': '0 16px 40px rgba(255, 122, 0, 0.14), 0 2px 6px rgba(26, 22, 18, 0.05)',
        soft: '0 4px 20px rgba(26, 22, 18, 0.05)',
        glow: '0 10px 30px rgba(255, 152, 0, 0.28)',
      },
      backgroundImage: {
        'alvena-gradient': 'linear-gradient(135deg, #FDB813 0%, #FF9800 50%, #FF6A00 100%)',
        'alvena-soft': 'linear-gradient(135deg, #FFFBF2 0%, #FFF4E6 50%, #FFFFFF 100%)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        blob: {
          '0%, 100%': { transform: 'translate(0px, 0px) scale(1)' },
          '33%': { transform: 'translate(24px, -18px) scale(1.06)' },
          '66%': { transform: 'translate(-18px, 16px) scale(0.96)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        blob: 'blob 14s ease-in-out infinite',
        shimmer: 'shimmer 1.8s linear infinite',
      },
    },
  },
  plugins: [],
};
