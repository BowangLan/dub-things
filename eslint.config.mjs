import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
const config = [
  ...next,
  ...ts,
  { files: ["**/*.{jsx,tsx}"], rules: { "react/no-multi-comp": "error" } },
  { ignores: [".next/**", "next-env.d.ts", "out/**"] },
];
export default config;
