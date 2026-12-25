import Image from "next/image";
import type { Slug } from "@/content/pieces";

/** A photograph of the running piece, light or dark as the page is. Made by `scripts/build-pictures.mjs`. */
export function PiecePicture({ slug, sizes }: { slug: Slug; sizes: string }) {
  return (["light", "dark"] as const).map((theme) => (
    <Image
      key={theme}
      src={`/pieces/${slug}-${theme}.webp`}
      alt=""
      width={1120}
      height={700}
      sizes={sizes}
      className={`${theme}-only w-full rounded-xl border border-rule transition-colors group-hover:border-foreground/25`}
    />
  ));
}
