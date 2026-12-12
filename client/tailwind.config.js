import { heroui } from "@heroui/theme";

/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        clinical: {
          primary: "#0F172A",
          accent: "#0D9488",
          bg: "#F8FAFC",
          surface: "#FFFFFF",
          border: "#E2E8F0",
          muted: "#64748B",
        },
      },
    },
  },
  darkMode: "class",
  plugins: [
    heroui({
      themes: {
        light: {
          colors: {
            background: "#F8FAFC",
            foreground: "#0F172A",
            content1: "#FFFFFF",
            content2: "#F1F5F9",
            divider: "#E2E8F0",
            primary: {
              50: "#F0FDFA",
              100: "#CCFBF1",
              200: "#99F6E4",
              300: "#5EEAD4",
              400: "#2DD4BF",
              500: "#14B8A6",
              600: "#0D9488",
              700: "#0F766E",
              800: "#115E59",
              900: "#134E4A",
              DEFAULT: "#0D9488",
              foreground: "#FFFFFF",
            },
            success: {
              DEFAULT: "#16A34A",
              foreground: "#FFFFFF",
            },
            warning: {
              DEFAULT: "#F59E0B",
              foreground: "#0F172A",
            },
            danger: {
              DEFAULT: "#DC2626",
              foreground: "#FFFFFF",
            },
          },
        },
        dark: {
          colors: {
            background: "#0B1120",
            foreground: "#F8FAFC",
            content1: "#0F172A",
            content2: "#1E293B",
            divider: "#1E293B",
            primary: {
              DEFAULT: "#14B8A6",
              foreground: "#0F172A",
            },
            success: {
              DEFAULT: "#22C55E",
              foreground: "#0F172A",
            },
            warning: {
              DEFAULT: "#F59E0B",
              foreground: "#0F172A",
            },
            danger: {
              DEFAULT: "#EF4444",
              foreground: "#FFFFFF",
            },
          },
        },
      },
      layout: {
        // Flat cards: a hairline border instead of a drop shadow
        boxShadow: {
          small: "0 1px 2px 0 rgba(15, 23, 42, 0.04), 0 0 0 1px hsl(var(--heroui-default-200))",
          medium: "0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 0 0 1px hsl(var(--heroui-default-200))",
          large: "0 12px 32px -12px rgba(15, 23, 42, 0.18), 0 0 0 1px hsl(var(--heroui-default-200))",
        },
        radius: { large: "0.75rem" },
      },
    }),
  ],
};

module.exports = config;
