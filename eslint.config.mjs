import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const layers = ["engine", "services", "ai", "app"];
export default defineConfig([
  ...next,
  ...typescript,
  ...layers.slice(0, -1).map((layer, index) => ({
    files: [`src/${layer}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: layers
            .slice(index + 1)
            .concat("components")
            .flatMap((name) => [`**/${name}`, `**/${name}/**`]),
        },
      ],
    },
  })),
  globalIgnores([".next/**", "coverage/**", "next-env.d.ts"]),
]);
