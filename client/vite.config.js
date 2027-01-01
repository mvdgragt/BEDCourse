import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom", // use the fake browser
    globals: true, // clean the page after every test
    setupFiles: "./src/setupTests.js",
  },
})
