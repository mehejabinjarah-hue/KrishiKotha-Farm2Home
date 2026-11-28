import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#245C3A',
        'on-primary': '#FFFFFF',
        secondary: '#8BBF67',
        tertiary: '#E7A94B',
        cream: '#F5F2E8',
        alert: '#D96B50',
        ink: '#1C241E',
        surface: '#fcf9ef',
        'surface-container-lowest': '#ffffff',
        'surface-container-low': '#f6f3e9',
        'surface-container': '#f0ede3',
        'surface-container-high': '#eae8de',
        'surface-container-highest': '#e5e2d8',
        'on-surface': '#1c1c16',
        'on-surface-variant': '#414941',
        outline: '#717971',
        'outline-variant': '#c0c9bf',
        error: '#ba1a1a',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', '"Noto Sans Bengali"', 'sans-serif'],
        sans: ['Inter', '"Noto Sans Bengali"', 'sans-serif'],
        bengali: ['"Noto Sans Bengali"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 12px rgba(36, 92, 58, 0.06)',
        'soft-lg': '0 10px 28px rgba(36, 92, 58, 0.10)',
      },
      borderRadius: {
        card: '16px',
        modal: '24px',
      },
    },
  },
  plugins: [],
};

export default config;
