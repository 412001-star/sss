/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './style.css'],
  theme: {
    extend: {
      colors: {
        surface: '#f7efe5',
        surface2: '#fff9f2',
        surface3: '#f1e5d8',
        border: '#d8b595',
        text: '#4a3826',
        'text-muted': '#8b6f56',
        accent: '#b0815c',
        'accent-soft': '#dec4a7',
        success: '#79a96a',
        warning: '#dca55b',
        danger: '#c75a3c',
      },
      boxShadow: {
        glow: '0 20px 50px rgba(150, 113, 79, 0.12)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
