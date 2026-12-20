# Anwyn

A tiny UI library of quiet, crafted effects for React. Each component is its own import, so you only ship what you use.

Docs and live demos: **[ui.surajpathak.com](https://ui.surajpathak.com)**

```sh
npm i anwyn
```

Anwyn needs React 19 or later.

## Components

### Reading line

Where you are in a long read. A glowing pixel rides a line down the article's sections, lighting each one as it passes. On narrow screens it becomes a slim bar across the top.

```tsx
import { ReadingLine } from "anwyn/reading-line";
import "anwyn/reading-line.css";

export default function Post() {
  return (
    <main>
      <ReadingLine />
      <article>{/* your post, with h2s and h3s */}</article>
    </main>
  );
}
```

[Props, styling and accessibility →](https://ui.surajpathak.com/reading-line)

## Styles

Each component ships its own small stylesheet. It never resets your page's styles, and every class is prefixed `anwyn-`, so nothing clashes with yours. Restyle a component by setting its CSS variables.

## License

MIT © Suraj Pathak
