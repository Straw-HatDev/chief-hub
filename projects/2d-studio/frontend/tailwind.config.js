/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
        caption: ['"Montserrat"', "sans-serif"],
      },
      colors: {
        obsidian: "#04070F",
        panel: "rgba(11, 17, 32, 0.85)",
      },
    },
  },
  plugins: [],
};
