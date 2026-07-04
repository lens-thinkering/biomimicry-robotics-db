/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Muted botanical/lab palette.
        moss: {
          50: "#f3f7f1",
          100: "#e2ecdd",
          200: "#c3d8b9",
          400: "#7fa96b",
          600: "#4f7440",
          700: "#3d5a32",
          900: "#22321c",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
