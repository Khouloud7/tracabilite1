import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // équivalent 0.0.0.0
    port: 5173,
    allowedHosts: [
      "centonical-angelena-enamouredly.ngrok-free.dev",
      ".ngrok-free.dev", ".ngrok-free.app"
    ],

  },
});
