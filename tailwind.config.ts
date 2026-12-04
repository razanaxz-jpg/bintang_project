import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        alabaster: "#f7f5f2",
        carbon: "#18181b",
        crimson: "#c81e1e",
        champagne: "#b45309",
      },
    },
  },
  plugins: [],
};

export default config;
