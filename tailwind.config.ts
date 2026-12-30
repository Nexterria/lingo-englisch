import type { Config } from "tailwindcss";
import tailwindAnimate from "tailwindcss-animate";

const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        fa: ["Vazirmatn", "system-ui", "sans-serif"],
      },
      // the brand greens are too dark for text in the dark theme
      textColor: {
        brand: {
          200: "hsl(var(--brand-text-200))",
          600: "hsl(var(--brand-text-600))",
          700: "hsl(var(--brand-text-700))",
        },
      },
      colors: {
        // Design tokens from globals.css.
        brand: {
          50: "hsl(var(--brand-50))",
          100: "hsl(var(--brand-100))",
          200: "hsl(var(--brand-200))",
          300: "hsl(var(--brand-300))",
          400: "hsl(var(--brand-400))",
          500: "hsl(var(--brand-500))",
          600: "hsl(var(--brand-600))",
          700: "hsl(var(--brand-700))",
        },
        lingo: {
          primary: "hsl(var(--lingo-primary))",
          primaryPressed: "hsl(var(--lingo-primary-pressed))",
          primarySoft: "hsl(var(--lingo-primary-soft))",
          primaryForeground: "hsl(var(--lingo-primary-foreground))",
          success: "hsl(var(--lingo-success))",
          successSoft: "hsl(var(--lingo-success-soft))",
          successForeground: "hsl(var(--lingo-success-foreground))",
          danger: "hsl(var(--lingo-danger))",
          dangerSoft: "hsl(var(--lingo-danger-soft))",
          dangerForeground: "hsl(var(--lingo-danger-foreground))",
          gold: "hsl(var(--lingo-gold))",
          goldSoft: "hsl(var(--lingo-gold-soft))",
          goldForeground: "hsl(var(--lingo-gold-foreground))",
          info: "hsl(var(--lingo-info))",
          infoSoft: "hsl(var(--lingo-info-soft))",
          infoForeground: "hsl(var(--lingo-info-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      // two shadows only: resting cards and things that float
      boxShadow: {
        card: "0 1px 2px hsl(var(--shadow) / 0.06), 0 4px 12px hsl(var(--shadow) / 0.05)",
        float: "0 4px 10px hsl(var(--shadow) / 0.12), 0 16px 40px hsl(var(--shadow) / 0.16)",
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(.34,1.56,.64,1)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "float-up": {
          "0%": { opacity: "0", transform: "translateY(0) scale(0.9)" },
          "15%": { opacity: "1", transform: "translateY(-2px) scale(1)" },
          "100%": { opacity: "0", transform: "translateY(-20px) scale(1.05)" },
        },
        "page-in": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "rise-in": {
          "0%": { opacity: "0", transform: "translateY(14px) scale(0.96)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "pop-in": {
          "0%": { transform: "scale(0.85)", opacity: "0" },
          "70%": { transform: "scale(1.06)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "pulse-success": {
          "0%": { boxShadow: "0 0 0 0 hsla(var(--lingo-success), 0.55)" },
          "100%": { boxShadow: "0 0 0 14px hsla(var(--lingo-success), 0)" },
        },
        "pulse-danger": {
          "0%": { boxShadow: "0 0 0 0 hsla(var(--lingo-danger), 0.55)" },
          "100%": { boxShadow: "0 0 0 14px hsla(var(--lingo-danger), 0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "float-up": "float-up 500ms ease-out forwards",
        "pop-in": "pop-in 280ms ease-out",
        "page-in": "page-in 320ms cubic-bezier(.2,.8,.2,1) both",
        "rise-in": "rise-in 420ms cubic-bezier(.2,.8,.2,1) both",
        "pulse-success": "pulse-success 480ms ease-out",
        "pulse-danger": "pulse-danger 480ms ease-out",
      },
    },
  },
  plugins: [tailwindAnimate],
} satisfies Config;

export default config;
