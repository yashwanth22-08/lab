import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: "#05070e",
          surface: "#090d1a",
          card: "rgba(11, 18, 36, 0.75)",
          border: "rgba(34, 211, 238, 0.2)",
          "border-bright": "rgba(34, 211, 238, 0.6)",
          cyan: "#00f0ff",
          cyanGlow: "rgba(0, 240, 255, 0.4)",
          blue: "#3b82f6",
          navy: "#0a0f1d",
          green: "#00ff88",
          red: "#ff3366",
          purple: "#9d4edd",
          muted: "#64748b",
        },
      },
      fontFamily: {
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          '"Liberation Mono"',
          '"Courier New"',
          "monospace",
        ],
      },
      boxShadow: {
        "cyan-glow": "0 0 15px rgba(0, 240, 255, 0.35)",
        "cyan-glow-lg": "0 0 25px rgba(0, 240, 255, 0.55)",
        "green-glow": "0 0 15px rgba(0, 255, 136, 0.35)",
        "red-glow": "0 0 15px rgba(255, 51, 102, 0.35)",
        "purple-glow": "0 0 15px rgba(157, 78, 221, 0.35)",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "scanline": "scanline 8s linear infinite",
      },
      keyframes: {
        scanline: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(1000%)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
