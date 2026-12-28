import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f3f6f4",
          100: "#e1ebe5",
          500: "#1f5e43",
          600: "#184b36",
          700: "#133b2b",
          900: "#0b2219",
        },
        gold: {
          400: "#c9a24b",
          500: "#b58d34",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
