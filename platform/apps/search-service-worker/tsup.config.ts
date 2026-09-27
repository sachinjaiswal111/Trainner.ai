import { defineConfig } from "tsup";

const isProduction = process.env.NODE_ENV === "production";

// The Lambda asset is zipped WITHOUT node_modules - pnpm workspace symlinks
// don't survive zipping. So the lambda entry bundles EVERYTHING (noExternal);
// the local entry runs in a normal node_modules context.
export default defineConfig([
  {
    entry: { "local/instrumentation": "src/local/instrumentation.ts" },
    format: ["cjs"],
    sourcemap: !isProduction,
    clean: true,
  },
  {
    entry: { "lambda/handler": "src/lambda/handler.ts" },
    format: ["cjs"],
    sourcemap: !isProduction,
    noExternal: [/.*/],
    clean: false, // MUST be false, or it wipes the local/ output above
  },
]);
