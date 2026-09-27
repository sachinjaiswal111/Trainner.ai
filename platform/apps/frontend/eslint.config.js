const baseConfig = require("@trainerr/eslint-config/base.js");
const reactHooks = require("eslint-plugin-react-hooks");
// ESM-only package required from CJS - the plugin lands on `.default`.
const reactRefresh = require("eslint-plugin-react-refresh").default;

module.exports = [
  ...baseConfig,
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
    },
  },
];
