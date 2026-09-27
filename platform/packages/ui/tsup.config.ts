import { defineConfig } from "tsup";

const isProduction = process.env.NODE_ENV === "production";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["cjs"],
  dts: true,
  sourcemap: !isProduction,
  clean: true,
  // react / react-dom are peers - the app owns the single copy.
  external: ["react", "react-dom"],
});
