/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#0F2A5F",
        secondary: "#1E4DB7",
        accent: "#F5B041",
        dark: "#0B0F1A",
        card: "#1B2A4A"
      }
    },
  },
  plugins: [],
}