import { defineConfig } from "tsup";

// sourcemap: on for local dev (readable stack traces), off for production
// (leaner artifact, no source exposed).
const isProduction = process.env.NODE_ENV === "production";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["cjs"],
  dts: true,
  sourcemap: !isProduction,
  clean: true,
});
