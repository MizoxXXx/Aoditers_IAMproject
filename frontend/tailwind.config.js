/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Strict Palette Requirements
        brand: {
          light: '#FFFFFF',
          accent1: '#61AFEF',
          accent2: '#98C379',
          dark: '#282C34',
          darker: '#21252B',
          card: '#21252B',
          border: '#3E4451',
          hover: '#3E4451',
        },
        slate: {
          850: '#1a243d',
          925: '#12192c',
        }
      },
      fontFamily: {
        sans: [
          'Ubuntu',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'Ubuntu Mono',
          'JetBrains Mono',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px -1px rgba(0, 0, 0, 0.05)',
        'enterprise': '0 4px 20px -2px rgba(15, 23, 42, 0.08), 0 2px 6px -2px rgba(15, 23, 42, 0.04)',
        'glow-accent1': '0 0 15px -3px rgba(187, 231, 252, 0.45)',
        'glow-accent2': '0 0 15px -3px rgba(212, 250, 245, 0.45)',
      }
    },
  },
  plugins: [],
}
