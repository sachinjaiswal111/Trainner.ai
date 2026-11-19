import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      {
        // enums: plain constants, served from source so a rebuilt dist can't leave a
        // stale pre-bundled copy in the browser (it once lost AUDIENCE_TYPE that way).
        find: /^@trainerr\/(ui|enums)$/,
        replacement: path.resolve(__dirname, "../../packages") + "/$1/src/index.ts",
      },
      { find: "@", replacement: path.resolve(__dirname, "./src") },
    ],
    // 1. Force Vite to resolve EVERY instance of React/React-DOM to the root installation
    dedupe: [
      "react", 
      "react-dom", 
      "react/jsx-runtime", 
      "react-dom/client", // Add this
      "radix-ui"
    ],
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      "/api/v1": { target: "http://localhost:4000", changeOrigin: true },
    },
  },
  optimizeDeps: {
    // 2. Force Vite to pre-bundle all core React files as clean ES modules
    include: [
      "react",
      "react/jsx-runtime",
      "react-dom",        // Add this
      "react-dom/client", // Add this
      "@tanstack/react-query",
      "@trainerr/permissions", 
      "@trainerr/types",
    ],
  },
});
