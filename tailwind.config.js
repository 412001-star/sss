/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './script.js'],
  theme: {
    extend: {
      colors: {
        surface: '#050816',
        surface2: '#0f172a',
        surface3: '#111827',
        border: '#334155',
        text: '#e2e8f0',
        'text-muted': '#94a3b8',
        accent: '#7c3aed',
        'accent-soft': '#a78bfa',
        success: '#22c55e',
        warning: '#f59e0b',
        danger: '#ef4444',
      },
      boxShadow: {
        glow: '0 20px 60px rgba(31, 41, 55, 0.45)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
