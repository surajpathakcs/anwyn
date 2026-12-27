import Image from "next/image";
import type { Slug } from "@/content/pieces";

/** A photograph of the running piece, light or dark as the page is. Made by `scripts/build-pictures.mjs`. */
export function PiecePicture({ slug, sizes, className = "" }: { slug: Slug; sizes: string; className?: string }) {
  return (["light", "dark"] as const).map((theme) => (
    <Image
      key={theme}
      src={`/pieces/${slug}-${theme}.webp`}
      alt=""
      width={1120}
      height={700}
      sizes={sizes}
      className={`${theme}-only w-full ${className}`}
    />
  ));
}
