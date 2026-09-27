import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // BUCKET 2 - frontend-only packages resolve to their TS SOURCE (HMR on
      // package edits, never a stale dist). Anchored with `$` so only the BARE
      // specifier is rewritten. Dropping a name here fails SILENTLY.
      {
        find: /^@trainerr\/(ui)$/,
        replacement: path.resolve(__dirname, "../../packages") + "/$1/src/index.ts",
      },
      { find: "@", replacement: path.resolve(__dirname, "./src") },
    ],
    // Source-aliased packages can reach their devDependency copy of react -
    // dedupe guarantees one instance.
    dedupe: ["react", "react-dom", "radix-ui"],
  },
  server: {
    port: 5173,
    host: true,
    // Same-origin proxy in dev. The path is proxied UNCHANGED (/api/v1 → :4000/api/v1)
    // so the refresh cookie's Path=/api/v1/auth matches what the browser sees.
    proxy: {
      "/api/v1": { target: "http://localhost:4000", changeOrigin: true },
    },
  },
  optimizeDeps: {
    // BUCKET 1 - backend-shared packages consumed as their built CJS dist.
    // Symlinked workspace packages skip Vite's CJS→ESM interop unless
    // pre-bundled here. NEVER list a bucket-2 (src-aliased) package here.
    include: ["@trainerr/permissions", "@trainerr/types", "@trainerr/enums"],
  },
});
