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

### Rose

A rose drawn from one equation, as a grid of small squares. It blooms when it comes into view and leans toward the pointer. Drag it to turn it; click it and it withers, drops its petals and grows back. It draws to a canvas, so there's no stylesheet.

```tsx
import { Rose } from "anwyn/rose";

export default function Hero() {
  return <Rose className="w-full max-w-sm" />;
}
```

On touch screens, up and down swipes scroll the page by default; pass `touch="turn"` to have every swipe turn the rose.

[Props and options →](https://ui.surajpathak.com/rose)

## Styles

Each component ships its own small stylesheet. It never resets your page's styles, and every class is prefixed `anwyn-`, so nothing clashes with yours. Restyle a component by setting its CSS variables.

## License

MIT © Suraj Pathak
