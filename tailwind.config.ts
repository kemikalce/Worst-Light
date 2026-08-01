import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F0EDE4",
        paperdark: "#E4DFD0",
        ink: "#17181A",
        redact: "#0B0B0C",
        alert: "#B3261E",
        stamp: "#2F5D50",
        muted: "#8A8578",
        moderate: "#B8860B",
      },
      fontFamily: {
        display: ["Georgia", "Cambria", "Times New Roman", "serif"],
        body: ["Helvetica Neue", "Arial", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
