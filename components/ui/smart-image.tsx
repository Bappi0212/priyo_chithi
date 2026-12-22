"use client";

import { ImageOff } from "lucide-react";
import Image, { type ImageProps } from "next/image";
import { useCallback, useState, type ReactNode } from "react";
import { cn, isUnoptimizedImageSrc, safeHttpUrl } from "@/lib/utils";

/** Local folders `next.config.ts` allows through the image optimizer. */
const OPTIMIZABLE_PATH = /^\/(?:uploads|demo|brand|invitations)\/[^?#]*$/;

/** `host[:port]` of the configured Supabase project (the custom-host pattern in next.config.ts). */
let supabaseHost: string | null | undefined;
function getSupabaseHost(): string | null {
  if (supabaseHost === undefined) {
    try {
      const configured = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
      supabaseHost = configured ? new URL(configured).host : null;
    } catch {
      supabaseHost = null;
    }
  }
  return supabaseHost;
}

/**
 * `true` when `next/image` may optimise `src`. Everything else (SVG, blob:,
 * data:, other hosts, query strings) is rendered as-is, because `next/image`
 * throws for sources the config does not list.
 */
function canOptimize(src: string): boolean {
  if (isUnoptimizedImageSrc(src)) return false;
  if (src.startsWith("/")) return OPTIMIZABLE_PATH.test(src);
  try {
    const url = new URL(src);
    return (
      url.protocol === "https:" &&
      !url.search &&
      url.pathname.startsWith("/storage/v1/object/public/") &&
      ((url.hostname.endsWith(".supabase.co") && !url.port) || url.host === getSupabaseHost())
    );
  } catch {
    return false;
  }
}

/** The URL to render, or `null` for anything that is not a safe image source. */
function resolveSrc(src: string | null | undefined): string | null {
  if (!src) return null;
  if (src.startsWith("blob:") || src.startsWith("data:image/")) return src;
  return safeHttpUrl(src);
}

export interface SmartImageProps
  extends Omit<ImageProps, "src" | "alt" | "onError" | "onLoad"> {
  src: string | null | undefined;
  alt: string;
  /**
   * Shown when `src` is empty, unsafe or fails to load. Defaults to a quiet
   * ivory placeholder; pass `null` to render nothing.
   */
  fallback?: ReactNode;
  /** Class for the fallback wrapper (defaults to the image's `className`). */
  fallbackClassName?: string;
  onLoad?: () => void;
  onError?: () => void;
}

/**
 * The one image component for the app: `next/image` plus
 *
 * - automatic `unoptimized` for SVG / `blob:` / `data:` / unlisted hosts,
 * - a fallback instead of a broken-image icon (empty `src` or load error),
 * - a soft fade-in once the picture has loaded.
 *
 * Use either `width` + `height`, or `fill` inside a positioned parent (with
 * `sizes`).
 */
export function SmartImage({
  src,
  alt,
  fallback,
  fallbackClassName,
  className,
  onLoad,
  onError,
  fill,
  width,
  height,
  unoptimized,
  ...props
}: SmartImageProps) {
  const safeSrc = resolveSrc(src);
  // Above-the-fold images must not wait for hydration to become visible.
  const fade = !props.priority && props.loading !== "eager";
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // A picture that finished before hydration never fires onLoad/onError again.
  const attach = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img || !safeSrc || !img.complete) return;
      if (img.naturalWidth > 0) setLoadedSrc(safeSrc);
      else setFailedSrc(safeSrc);
    },
    [safeSrc],
  );

  if (!safeSrc || failedSrc === safeSrc) {
    if (fallback === null) return null;
    const box = cn(fill ? "absolute inset-0" : "max-w-full", fallbackClassName ?? className);
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex items-center justify-center overflow-hidden bg-ivory-200/70 text-gold-600/70",
          box,
        )}
        style={
          fill || typeof width !== "number" || typeof height !== "number"
            ? undefined
            : { width, aspectRatio: `${width} / ${height}` }
        }
      >
        {fallback ?? <ImageOff aria-hidden="true" className="size-1/4 min-h-5 min-w-5 max-h-10 max-w-10" />}
      </div>
    );
  }

  return (
    <Image
      ref={attach}
      src={safeSrc}
      alt={alt}
      fill={fill}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      unoptimized={unoptimized ?? !canOptimize(safeSrc)}
      className={cn(
        fade && "transition-opacity duration-500 ease-luxe",
        fade && loadedSrc !== safeSrc && "opacity-0",
        className,
      )}
      onLoad={() => {
        setLoadedSrc(safeSrc);
        onLoad?.();
      }}
      onError={() => {
        setFailedSrc(safeSrc);
        onError?.();
      }}
      {...props}
    />
  );
}
