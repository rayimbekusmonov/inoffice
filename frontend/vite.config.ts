import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Telegram Mini App odatda https orqali ishlaydi; devda vite --host bilan ishga tushiring
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
});
