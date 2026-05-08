import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17202A",
        steel: "#536878",
        mineral: "#256D7B",
        signal: "#B24A3B",
        paper: "#F7F8F5"
      },
      boxShadow: {
        panel: "0 12px 30px rgba(23, 32, 42, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
