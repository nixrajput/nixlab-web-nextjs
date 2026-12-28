import coreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...coreWebVitals,
  ...nextTypescript,
  // The site is one page. Plain anchors do the job, also without JavaScript.
  { rules: { "@next/next/no-html-link-for-pages": "off" } },
  { ignores: [".next/**", "next-env.d.ts", "playwright-report/**", "test-results/**"] },
];

export default eslintConfig;
