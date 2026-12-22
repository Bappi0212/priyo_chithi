"use client";

import { Expand } from "lucide-react";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { SmartImage } from "@/components/ui";
import type { OrnamentStyle } from "@/lib/themes";
import type { ImageAsset } from "@/lib/types";
import { cn } from "@/lib/utils";
import { imageAlt, Lightbox } from "./lightbox";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";
import { getAspectRatio, getPolaroidTilt } from "./utils";

export type PhotoGalleryVariant = "grid" | "masonry" | "polaroid";

export interface PhotoGalleryProps {
  images: ImageAsset[];
  title?: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  variant?: PhotoGalleryVariant;
  /** Alt-text prefix, e.g. "রনি ও সাদিয়ার স্মৃতি" → "… — ছবি ৩". */
  altPrefix: string;
  /** `theme.tone`: polaroid paper is the theme's ink colour on dark themes. */
  tone?: "light" | "dark";
  /** Divider ornament under the heading (`theme.ornament`). */
  ornament?: OrnamentStyle | false;
  className?: string;
}

const POLAROID_MIN_RATIO = 3 / 4;
const POLAROID_MAX_RATIO = 8 / 5;

/** Width / height of a polaroid's photo window: the image's own ratio within [3:4, 8:5]; square when unknown. */
function getPolaroidRatio(image: { width: number | null; height: number | null }): number {
  if (image.width && image.height && image.width > 0 && image.height > 0) {
    return Math.min(POLAROID_MAX_RATIO, Math.max(POLAROID_MIN_RATIO, image.width / image.height));
  }
  return 1;
}

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-inv-accent";

function ExpandHint() {
  return (
    <span
      aria-hidden="true"
      className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-inv-base/75 text-inv-ink opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      <Expand className="size-4" />
    </span>
  );
}

/**
 * Photo gallery in three looks — a tidy grid, an editorial masonry, or
 * tilted polaroid prints with handwritten-feeling captions. Every tile
 * reserves its space from the image's intrinsic size, lazy-loads with
 * accurate `sizes`, and opens the fullscreen Lightbox.
 */
export function PhotoGallery({
  images,
  title,
  subtitle,
  eyebrow,
  variant = "grid",
  altPrefix,
  tone = "light",
  ornament = false,
  className,
}: PhotoGalleryProps) {
  const headingId = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  if (images.length === 0) return null;

  const label = (image: ImageAsset, index: number) => `${imageAlt(altPrefix, image, index)} — বড় করে দেখুন`;
  const oddCount = images.length % 2 === 1;

  let body: ReactNode;
  if (variant === "masonry") {
    body = (
      <div className="columns-2 gap-2.5 sm:columns-3 sm:gap-4">
        {images.map((image, index) => (
          <Reveal key={`${image.url}-${index}`} delay={(index % 3) * 0.06} className="mb-2.5 break-inside-avoid sm:mb-4">
            <button
              type="button"
              onClick={() => setOpenIndex(index)}
              aria-label={label(image, index)}
              className={cn("group relative block w-full overflow-hidden rounded-2xl bg-inv-base-2", FOCUS)}
              style={{ aspectRatio: getAspectRatio(image) }}
            >
              <SmartImage
                src={image.url}
                alt=""
                fill
                sizes="(min-width: 1024px) 320px, (min-width: 640px) 31vw, 46vw"
                className="object-cover transition-transform duration-700 ease-luxe group-hover:scale-[1.03]"
              />
              <ExpandHint />
            </button>
          </Reveal>
        ))}
      </div>
    );
  } else if (variant === "polaroid") {
    const dark = tone === "dark";
    body = (
      <ul className="flex flex-col gap-8 sm:grid sm:grid-cols-2 sm:items-start sm:gap-x-8 sm:gap-y-10 lg:grid-cols-3">
        {images.map((image, index) => {
          const tilt = getPolaroidTilt(index);
          const caption = image.caption.trim();
          return (
            <Reveal
              as="li"
              key={`${image.url}-${index}`}
              delay={(index % 3) * 0.07}
              className={cn("w-[84%] sm:w-full", index % 2 === 0 ? "me-auto" : "ms-auto")}
            >
              <figure
                className="group relative transition-transform duration-500 ease-luxe hover:rotate-0! hover:-translate-y-1"
                style={{ rotate: `${tilt}deg` } as CSSProperties}
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-3 left-1/2 z-10 h-6 w-20 -translate-x-1/2 rotate-[-3deg] bg-inv-accent-soft/55 shadow-sm"
                />
                <div
                  className={cn(
                    "p-3 pb-4 shadow-[0_18px_36px_-18px_rgb(0_0_0/0.45)]",
                    dark ? "bg-inv-ink text-inv-base" : "bg-inv-surface text-inv-ink ring-1 ring-inv-line/60",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(index)}
                    aria-label={label(image, index)}
                    className={cn("relative block w-full overflow-hidden bg-inv-base-2", FOCUS)}
                    style={{ aspectRatio: getPolaroidRatio(image) }}
                  >
                    <SmartImage
                      src={image.url}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 80vw"
                      className="object-cover"
                    />
                  </button>
                  {caption ? (
                    <figcaption
                      className={cn(
                        "mt-3 -rotate-[0.6deg] px-1 text-center font-serif text-[15px] leading-[1.8]",
                        dark ? "text-inv-base/85" : "text-inv-ink/80",
                      )}
                    >
                      {caption}
                    </figcaption>
                  ) : (
                    <span aria-hidden="true" className="block h-6" />
                  )}
                </div>
              </figure>
            </Reveal>
          );
        })}
      </ul>
    );
  } else {
    body = (
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
        {images.map((image, index) => {
          const featured = index === 0 && oddCount;
          return (
            <Reveal
              as="li"
              key={`${image.url}-${index}`}
              delay={(index % 3) * 0.06}
              className={cn(featured && "col-span-2 sm:col-span-1")}
            >
              <button
                type="button"
                onClick={() => setOpenIndex(index)}
                aria-label={label(image, index)}
                className={cn(
                  "group relative block w-full overflow-hidden rounded-2xl bg-inv-base-2",
                  featured ? "aspect-[4/3] sm:aspect-square" : "aspect-square",
                  FOCUS,
                )}
              >
                <SmartImage
                  src={image.url}
                  alt=""
                  fill
                  sizes={
                    featured
                      ? "(min-width: 1024px) 320px, (min-width: 640px) 31vw, 92vw"
                      : "(min-width: 1024px) 320px, (min-width: 640px) 31vw, 46vw"
                  }
                  className="object-cover transition-transform duration-700 ease-luxe group-hover:scale-[1.04]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_0_1px_var(--inv-line)]"
                />
                <ExpandHint />
              </button>
            </Reveal>
          );
        })}
      </ul>
    );
  }

  return (
    <section aria-labelledby={title ? headingId : undefined} aria-label={title ? undefined : altPrefix} className={cn("w-full", className)}>
      {title ? (
        <SectionHeading
          id={headingId}
          eyebrow={eyebrow}
          title={title}
          subtitle={subtitle}
          ornament={ornament}
          tone={tone}
          className="mb-10"
        />
      ) : null}
      <div className="mx-auto max-w-5xl">{body}</div>
      <Lightbox
        images={images}
        index={openIndex}
        onIndexChange={setOpenIndex}
        onClose={() => setOpenIndex(null)}
        altPrefix={altPrefix}
      />
    </section>
  );
}
