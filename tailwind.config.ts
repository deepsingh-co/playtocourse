import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FBFBF5",
        ink: "#111111",
        lime: "#B8F836",
        sun: "#FFE14D",
        coral: "#FF5C77",
        sky: "#4BE3FF",
        lav: "#C8A8FF",
      },
      fontFamily: {
        sans: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono Variable", "JetBrains Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        brut: "4px 4px 0 #111111",
        "brut-lg": "6px 6px 0 #111111",
        "brut-hover": "5px 5px 0 #111111",
        "brut-sm": "3px 3px 0 #111111",
        "brut-press": "1px 1px 0 #111111",
      },
      borderWidth: {
        brut: "2.5px",
      },
      keyframes: {
        "pop-in": {
          "0%": { transform: "scale(0.94)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "toast-in": {
          "0%": { transform: "translateY(16px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-2deg)" },
          "50%": { transform: "rotate(2deg)" },
        },
      },
      animation: {
        "pop-in": "pop-in 160ms ease-out both",
        "toast-in": "toast-in 180ms ease-out both",
        wiggle: "wiggle 1.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
