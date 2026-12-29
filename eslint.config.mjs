import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import hooks from "eslint-plugin-react-hooks";
import ts from "typescript-eslint";

export default [
  {
    ignores: [
      ".output/**",
      "dist/**",
      ".nitro/**",
      ".tanstack/**",
      ".vercel/**",
      "app/routeTree.gen.ts",
    ],
  },
  js.configs.recommended,
  { languageOptions: { globals: { ...globals.node, Bun: "readonly" } } },
  ...ts.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    settings: { react: { version: "detect" } },
    plugins: { react, "react-hooks": hooks },
    rules: {
      ...hooks.configs.recommended.rules,
      "react/no-multi-comp": "error",
    },
  },
];
