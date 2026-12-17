/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        mtn: {
          blue: "#0e3f78",
          darkBlue: "#0b3363",
          yellow: "#fcd116",
        },
      },
    },
  },
  plugins: [],
};
