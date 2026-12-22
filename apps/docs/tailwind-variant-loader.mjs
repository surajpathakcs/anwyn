import { dirname } from "node:path";
import { compile } from "@tailwindcss/node";

/**
 * Compiles the library's stylesheets, whose only Tailwind feature is `@variant` (their dark values).
 * @tailwindcss/turbopack 4.3.3 returns such files untouched, so browsers got the raw `@variant` rules
 * and dropped every dark value. Files that never use `@variant` pass through to the official loader.
 */
export default async function tailwindVariantLoader(source) {
  const done = this.async();
  if (!/@variant\b/.test(source)) {
    done(null, source);
    return;
  }
  try {
    const compiler = await compile(source, {
      from: this.resourcePath,
      base: dirname(this.resourcePath),
      shouldRewriteUrls: true,
      onDependency: (path) => this.addDependency(path),
    });
    done(null, compiler.build([]));
  } catch (error) {
    done(error);
  }
}
