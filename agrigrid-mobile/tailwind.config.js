/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#164E3C",
          foreground: "#FFFFFF",
        },
        background: "#F7F8F3",
        surface: "#FFFFFF",
        foreground: "#18241E",
        muted: "#5C6B63",
        border: "#E2E8E4",
        success: "#2D7A4F",
        warning: "#C4841D",
        danger: "#C23B3B",
        info: "#2B6CB0",
      },
      borderRadius: {
        sm: "8px",
        md: "12px",
        lg: "16px",
      },
      fontFamily: {
        sans: ["NotoSans_400Regular"],
        "sans-medium": ["NotoSans_600SemiBold"],
        "sans-bold": ["NotoSans_700Bold"],
      },
    },
  },
  plugins: [],
};