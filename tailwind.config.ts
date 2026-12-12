import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#05070D",
        panel: "#0B1020",
        "panel-2": "#111833",
        line: "rgba(255,255,255,0.08)",
        text: "#E6EAF5",
        muted: "#8B93A7",
        accent: "#22D3EE",
        ai: "#8B5CF6",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        sans: ["var(--font-sans)", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glow: "0 0 80px rgba(34, 211, 238, 0.18)",
        "glow-ai": "0 0 80px rgba(139, 92, 246, 0.28)",
      },
    },
  },
  plugins: [],
};

export default config;
