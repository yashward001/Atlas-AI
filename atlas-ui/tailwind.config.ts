import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        atlas: {
          bg: "#F6FAFC",
          panel: "#FFFFFF",
          line: "#D9E4EC",
          text: "#12212F",
          muted: "#627A8F",
          accent: "#10B4AC",
          amber: "#F6C177"
        },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        border: "hsl(var(--border))",
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
      },
      boxShadow: {
        glow: "0 0 40px rgba(16, 180, 172, 0.25)"
      },
      keyframes: {
        pulseRing: {
          "0%": { transform: "scale(0.95)", opacity: "0.45" },
          "70%": { transform: "scale(1.05)", opacity: "0.2" },
          "100%": { transform: "scale(0.95)", opacity: "0.45" }
        },
        pulseFast: {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.08)" }
        },
        floatSoft: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-4px)" }
        },
        wave: {
          "0%, 100%": { height: "0.4rem", opacity: "0.55" },
          "50%": { height: "1.1rem", opacity: "1" }
        },
        fadeSlide: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        pulseRing: "pulseRing 2.2s ease-in-out infinite",
        pulseFast: "pulseFast 900ms ease-in-out infinite",
        floatSoft: "floatSoft 1.6s ease-in-out infinite",
        wave: "wave 1s ease-in-out infinite",
        fadeSlide: "fadeSlide 280ms ease-out"
      }
    }
  },
  plugins: []
};

export default config;
