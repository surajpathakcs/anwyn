import js from "@eslint/js";
import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

// Colour literals belong in the stylesheets (or a colours.ts of documented defaults), never in components.
const colourLiteral = {
  selector: "Literal[value=/^(#[0-9a-fA-F]{3,8}|rgba?\\(|hsla?\\(|oklch\\(|oklab\\()/]",
  message: "Colours live in CSS variables (CONVENTIONS §6). Use a --anwyn-* variable, or a colours.ts default.",
};
const colourTemplate = {
  selector: "TemplateElement[value.raw=/(^|[^\\w-])(#[0-9a-fA-F]{6}|rgba?\\()/]",
  message: "Colours live in CSS variables (CONVENTIONS §6).",
};

export default defineConfig([
  globalIgnores([".types/**", "dist/**", "test/browser/dist/**"]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  reactHooks.configs.flat.recommended,
  comments.recommended,
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description", minimumDescriptionLength: 10 },
      ],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@eslint-community/eslint-comments/require-description": ["error", { ignore: [] }],
      "@eslint-community/eslint-comments/no-unlimited-disable": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "always"],
      // The helpers in src/internal use no-op defaults (() => {}) and arrow shorthand that returns void; both are intended.
      "@typescript-eslint/no-empty-function": ["error", { allow: ["arrowFunctions"] }],
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
    },
  },
  {
    files: ["src/**/*.tsx"],
    rules: { "no-restricted-syntax": ["error", colourLiteral, colourTemplate] },
  },
  {
    // A finished link has a signature of its own. Merged with the others, as this rule asks, TypeScript can't tell
    // what `onClick` is given beside `render`, and every `(event) =>` there is an error in a strict app.
    files: ["src/button/*.tsx"],
    rules: { "@typescript-eslint/unified-signatures": "off" },
  },
  {
    files: ["**/*.test.ts", "**/*.test.tsx", "test/**"],
    rules: {
      "no-restricted-syntax": "off",
      "@typescript-eslint/no-floating-promises": "off", // node:test's describe/it return promises
    },
  },
  {
    // Test stubs patch DOM prototypes with loose casts and empty methods on purpose.
    files: ["test/**"],
    rules: {
      "@typescript-eslint/no-unnecessary-type-assertion": "off",
      "@typescript-eslint/no-empty-function": "off",
      "@typescript-eslint/unbound-method": "off",
    },
  },
  {
    // Node scripts: plain ESM run by node, with its globals.
    files: ["**/*.mjs"],
    languageOptions: { globals: { process: "readonly", console: "readonly", URL: "readonly" } },
    rules: { "no-console": "off" },
  },
  {
    files: ["**/*.mjs", "test/browser/**"],
    extends: [tseslint.configs.disableTypeChecked],
  },
]);
