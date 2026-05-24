import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          red: "#E9271C",
          crimson: "#B81414",
          orange: "#FF7A1A",
          yellow: "#FFC928",
          cream: "#FFF7E8",
          ink: "#191713",
          charcoal: "#2C2925",
          muted: "#7C7165",
          line: "#EFE4D7",
          success: "#138A45",
        },
      },
      boxShadow: {
        glow: "0 18px 45px rgba(233, 39, 28, 0.18)",
        soft: "0 14px 40px rgba(25, 23, 19, 0.10)",
      },
      borderRadius: {
        button: "0.75rem",
        section: "1.5rem",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
