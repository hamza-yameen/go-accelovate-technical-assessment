import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import checkFile from "eslint-plugin-check-file";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.{ts,tsx,mts}"],
    plugins: { "check-file": checkFile },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-ignore": true, "ts-nocheck": true, "ts-expect-error": "allow-with-description" },
      ],
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.{ts,tsx,mts}": "KEBAB_CASE" },
        { ignoreMiddleExtensions: true },
      ],
      "check-file/folder-naming-convention": [
        "error",
        // App Router folders may be (group), [param], [...catchAll]; everything else kebab-case.
        { "src/app/**/": "NEXT_JS_APP_ROUTER_CASE", "{src,tests,prisma}/!(app)/**/": "KEBAB_CASE" },
      ],
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "default", format: ["camelCase"], leadingUnderscore: "allow" },
        // PascalCase for React components; UPPER_CASE for module constants.
        {
          selector: "variable",
          format: ["camelCase", "PascalCase", "UPPER_CASE"],
          leadingUnderscore: "allow",
        },
        { selector: "function", format: ["camelCase", "PascalCase"] },
        { selector: "import", format: ["camelCase", "PascalCase"] },
        { selector: "typeLike", format: ["PascalCase"] },
        { selector: "enumMember", format: ["PascalCase", "UPPER_CASE"] },
        // Keys that must be quoted (HTTP headers, Prisma/JSON fields) are not ours to rename.
        {
          selector: ["objectLiteralProperty", "typeProperty"],
          modifiers: ["requiresQuotes"],
          format: null,
        },
        // Keys set by other APIs: S3 command inputs, the HTTP Authorization header, PostHog options, web app manifest.
        {
          selector: "objectLiteralProperty",
          filter: {
            regex:
              "^(Bucket|Key|Body|ContentType|Authorization|api_host|capture_pageview|person_profiles|short_name|start_url|background_color|theme_color)$",
            match: true,
          },
          format: null,
        },
      ],
    },
  },
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/generated/**",
  ]),
]);

export default eslintConfig;
