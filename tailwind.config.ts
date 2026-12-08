import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        rim: { DEFAULT: "hsl(var(--rim))", strong: "hsl(var(--rim-strong))", quiet: "hsl(var(--rim-quiet))" },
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
          ink: "hsl(var(--destructive-ink))",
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
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        // Fill of a primary action or a chosen option; the theme decides the material.
        interactive: {
          DEFAULT: "hsl(var(--interactive))",
          hover: "hsl(var(--interactive-hover))",
          pressed: "hsl(var(--interactive-pressed))",
        },
        // Ink for hover, focus and live markers: brighter than primary.
        highlight: { DEFAULT: "hsl(var(--highlight))", deep: "hsl(var(--highlight-deep))" },
        warning: "hsl(var(--warning))",
        info: "hsl(var(--info))",
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      // A filled primary thing uses the interactive fill; primary text, rims and rings keep --primary (src/styles/theme-grimdark.css).
      backgroundColor: {
        primary: {
          DEFAULT: "hsl(var(--interactive))",
          foreground: "hsl(var(--primary-foreground))",
        },
      },
      // Read in low light at arm's length: the two smallest steps sit above Tailwind's defaults.
      fontSize: {
        // Every text size class reads the theme's scale (index.css), so a size means the same everywhere.
        "2xs": ["var(--fs-fine)", { lineHeight: "1.35" }],
        xs: ["var(--fs-meta)", { lineHeight: "1.4" }],
        sm: ["var(--fs-sm)", { lineHeight: "1.45" }],
        base: ["var(--fs-base)", { lineHeight: "1.5" }],
        lg: ["var(--fs-section)", { lineHeight: "1.35" }],
      },
      // Alegreya Sans for everything read and operated; Alegreya only for headings (pages, dialogs, panels) and narrative text.
      fontFamily: {
        sans: ['"Alegreya Sans"', "system-ui", "sans-serif"],
        serif: ["Alegreya", "Georgia", "serif"],
        display: ["Alegreya", "Georgia", "serif"],
        narrative: ["var(--font-narrative)"],
        caps: ['"Alegreya Sans SC"', '"Alegreya Sans"', "sans-serif"],
        data: ['"Alegreya Sans"', "system-ui", "sans-serif"],
        "app-brand": ["Alegreya", "Georgia", "serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      // Motion tokens from index.css; tailwindcss-animate reads these for animation-duration too.
      transitionDuration: {
        fast: "var(--dur-fast)",
        standard: "var(--dur)",
        medium: "var(--dur-medium)",
        slow: "var(--dur-slow)",
        present: "var(--dur-present)",
      },
      transitionTimingFunction: {
        standard: "var(--ease-out)",
        enter: "var(--ease-enter)",
        exit: "var(--ease-exit)",
      },
      keyframes: {
        "accordion-down": {
          // Clipped only while moving, so focus rings inside an open item stay whole.
          from: { height: "0", opacity: "0", overflow: "hidden" },
          to: { height: "var(--radix-accordion-content-height)", opacity: "1", overflow: "hidden" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)", opacity: "1", overflow: "hidden" },
          to: { height: "0", opacity: "0", overflow: "hidden" },
        },
        "dice-bounce": {
          "0%": { transform: "scale(0.5)", opacity: "0" },
          "60%": { transform: "scale(1.12)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "dice-shake": {
          "0%, 100%": { transform: "translateX(0) rotate(0)" },
          "20%": { transform: "translateX(-3px) rotate(-2deg)" },
          "40%": { transform: "translateX(3px) rotate(2deg)" },
          "60%": { transform: "translateX(-2px) rotate(-1deg)" },
          "80%": { transform: "translateX(2px) rotate(1deg)" },
        },
        "dice-settle": {
          "0%": { transform: "scale(1.2)", opacity: "0.6" },
          "50%": { transform: "scale(0.95)" },
          "70%": { transform: "scale(1.05)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-down": {
          from: { opacity: "0", transform: "translateY(-8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down var(--dur-medium) var(--ease-out)",
        "accordion-up": "accordion-up var(--dur) var(--ease-exit)",
        "dice-bounce": "dice-bounce 0.4s ease-out",
        "dice-shake": "dice-shake 0.15s ease-in-out infinite",
        "dice-settle": "dice-settle 0.4s ease-out",
        "fade-in": "fade-in var(--dur-medium) var(--ease-out)",
        "slide-down": "slide-down var(--dur-medium) var(--ease-enter)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
} satisfies Config;