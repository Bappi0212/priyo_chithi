import { PortraitPlaceholder } from "@/components/art";
import { SmartImage } from "@/components/ui";
import type { ImageAsset } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Must match the geometry of `PortraitPlaceholder` so a failed load swaps in seamlessly. */
const SHAPES = {
  arch: {
    frame: "aspect-[3/4] rounded-tl-[50%_37.5%] rounded-tr-[50%_37.5%] rounded-b-[7%_5.25%]",
    inner: "rounded-tl-[50%_36.5%] rounded-tr-[50%_36.5%] rounded-b-[5%_4%]",
  },
  circle: { frame: "aspect-square rounded-full", inner: "rounded-full" },
  rounded: { frame: "aspect-[4/5] rounded-[1.75rem]", inner: "rounded-[1.25rem]" },
} as const;

export type InvitationImageShape = keyof typeof SHAPES;

export interface InvitationImageProps {
  image: ImageAsset | null;
  alt: string;
  /** Initial shown on the placeholder when there is no picture (one grapheme). */
  initial: string;
  /** `arch` 3:4 window (default), `circle` 1:1, `rounded` 4:5. */
  shape?: InvitationImageShape;
  /** `sizes` for the responsive image, e.g. `"(min-width: 640px) 320px, 70vw"`. */
  sizes: string;
  priority?: boolean;
  /** Placeholder colouring: `soft` on the page base, `rich` on a primary panel. */
  placeholderVariant?: "soft" | "rich";
  /** Draw a thin gold double hairline inside the frame (default `true`). */
  framed?: boolean;
  /** Width comes from here (or the parent); the shape sets the height. */
  className?: string;
}

/**
 * Cover / portrait picture that can never look broken: the photo fills a
 * shaped frame (object-cover), and a themed portrait placeholder stands in
 * when there is no picture or it fails to load.
 */
export function InvitationImage({
  image,
  alt,
  initial,
  shape = "arch",
  sizes,
  priority = false,
  placeholderVariant = "soft",
  framed = true,
  className,
}: InvitationImageProps) {
  const geometry = SHAPES[shape];
  const placeholder = (
    <PortraitPlaceholder initial={initial} shape={shape} variant={placeholderVariant} />
  );

  if (!image) {
    return (
      <div role="img" aria-label={alt} className={cn("w-full", className)}>
        {placeholder}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative isolate w-full overflow-hidden bg-inv-base-2",
        geometry.frame,
        className,
      )}
    >
      <SmartImage
        src={image.url}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
        fallback={placeholder}
        fallbackClassName="bg-inv-base-2"
      />
      {framed ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_var(--inv-line)]",
            geometry.frame,
          )}
        >
          <div
            className={cn(
              // A pale mat line over the photograph itself, so it reads on any picture.
              "absolute inset-[4%] border border-white/50",
              geometry.inner,
            )}
          />
        </div>
      ) : null}
    </div>
  );
}
