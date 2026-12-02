"use client";

import { ImagePlus, RefreshCw, Replace, Trash2, TriangleAlert } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import { uploadImage } from "@/lib/client/upload";
import type { ImageAsset } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { IconButton } from "./icon-button";
import { SmartImage } from "./smart-image";
import { Spinner } from "./spinner";
import { toneFocus, toneLine, toneText, type Tone } from "./tone";

export type UploaderAspect = "portrait" | "square" | "landscape" | "free";

export interface ImageUploaderProps {
  value: ImageAsset | null;
  onChange: (next: ImageAsset | null) => void;
  label?: ReactNode;
  hint?: ReactNode;
  /** External validation message (e.g. "a photo is required"). */
  error?: ReactNode;
  aspect?: UploaderAspect;
  disabled?: boolean;
  tone?: Tone;
  id?: string;
  className?: string;
  /** Alt text of the stored picture. Defaults to the label. */
  alt?: string;
}

interface UploadJob {
  file: File;
  previewUrl: string;
  stage: "compressing" | "uploading";
  error: string | null;
}

const FRAME_ASPECT: Record<UploaderAspect, string> = {
  portrait: "aspect-[3/4] max-w-64",
  square: "aspect-square max-w-72",
  landscape: "aspect-[3/2]",
  free: "min-h-48",
};

export const DROP_ZONE: Record<Tone, { idle: string; dragging: string }> = {
  brand: {
    idle: "border-gold-500/60 bg-ivory-50 hover:border-gold-600 hover:bg-gold-50",
    dragging: "border-gold-600 bg-gold-100",
  },
  inv: {
    idle: "border-inv-accent/60 bg-inv-surface hover:border-inv-accent hover:bg-inv-accent/10",
    dragging: "border-inv-accent bg-inv-accent/20",
  },
};

export const STAGE_LABEL = {
  compressing: "ছবি ছোট করা হচ্ছে…",
  uploading: "আপলোড হচ্ছে…",
} as const;

/** First image-like file among pasted clipboard items. */
export function filesFromPaste(event: ClipboardEvent): File[] {
  return Array.from(event.clipboardData.files).filter((f) =>
    f.type.startsWith("image/"),
  );
}

export function filesFromDrop(event: DragEvent): File[] {
  return Array.from(event.dataTransfer.files);
}

/** Moving gold bar used while a photo is being prepared and sent. */
export function ProgressBar({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-white/25", className)}
    >
      <div className="shimmer-gold h-full w-full bg-gold-300" />
    </div>
  );
}

/**
 * Upload one picture: choose, drag in or paste. The photo is shrunk in the
 * browser, uploaded, and handed to `onChange` as an `ImageAsset`. Failures
 * keep the preview so the person can retry without picking the file again.
 */
export function ImageUploader({
  value,
  onChange,
  label,
  hint,
  error,
  aspect = "landscape",
  disabled = false,
  tone = "brand",
  id,
  className,
  alt,
}: ImageUploaderProps) {
  const uid = useId();
  const labelId = `${uid}-label`;
  const hintId = `${uid}-hint`;
  const messageId = `${uid}-message`;
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const previewRef = useRef<string | null>(null);
  const [job, setJob] = useState<UploadJob | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  const releasePreview = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
  };

  const start = async (file: File) => {
    abortRef.current?.abort();
    releasePreview();
    const controller = new AbortController();
    abortRef.current = controller;
    const previewUrl = URL.createObjectURL(file);
    previewRef.current = previewUrl;
    setJob({ file, previewUrl, stage: "compressing", error: null });

    try {
      const asset = await uploadImage(file, {
        signal: controller.signal,
        onStage: (stage) =>
          setJob((current) =>
            current && current.file === file ? { ...current, stage } : current,
          ),
      });
      if (controller.signal.aborted) return;
      onChange(asset);
      releasePreview();
      setJob(null);
    } catch (caught) {
      if (controller.signal.aborted) return;
      const message =
        caught instanceof Error && caught.message
          ? caught.message
          : "ছবিটি আপলোড করা যায়নি। আবার চেষ্টা করুন।";
      setJob((current) =>
        current && current.file === file ? { ...current, error: message } : current,
      );
    }
  };

  const dismissJob = () => {
    abortRef.current?.abort();
    releasePreview();
    setJob(null);
  };

  const pick = (files: File[]) => {
    if (disabled || files.length === 0) return;
    void start(files[0]);
  };

  const openPicker = () => inputRef.current?.click();
  const busy = job !== null && job.error === null;
  const shownError = job?.error ?? (error ? String(error) : null);
  const describedBy =
    [hint ? hintId : null, shownError ? messageId : null].filter(Boolean).join(" ") ||
    undefined;
  const pictureAlt = alt ?? (typeof label === "string" ? label : "আপলোড করা ছবি");

  const frameStyle =
    aspect === "free" && value?.width && value.height && !job
      ? { aspectRatio: `${value.width} / ${value.height}` }
      : undefined;
  const hasPicture = job !== null || value !== null;

  return (
    <div
      role="group"
      aria-labelledby={label ? labelId : undefined}
      aria-describedby={describedBy}
      className={cn("flex min-w-0 flex-col", className)}
    >
      {label ? (
        <span
          id={labelId}
          className={cn(
            "mb-1.5 text-[15px] leading-[1.6] font-semibold",
            toneText.label[tone],
          )}
        >
          {label}
        </span>
      ) : null}

      <div
        onDragOver={(event) => {
          if (disabled) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          pick(filesFromDrop(event));
        }}
        onPaste={(event) => {
          const files = filesFromPaste(event);
          if (files.length > 0) {
            event.preventDefault();
            pick(files);
          }
        }}
        style={frameStyle}
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border",
          FRAME_ASPECT[aspect],
          hasPicture
            ? cn("border-solid", toneLine[tone], dragging && "ring-4 ring-gold-300/60")
            : cn(
                "border-dashed transition-colors duration-200",
                dragging ? DROP_ZONE[tone].dragging : DROP_ZONE[tone].idle,
              ),
          disabled && "opacity-60",
        )}
      >
        {job ? (
          <>
            <SmartImage
              src={job.previewUrl}
              alt=""
              fill
              sizes="(min-width: 640px) 320px, 90vw"
              className={cn("object-cover", job.error && "opacity-45 grayscale")}
            />
            {busy ? (
              <div
                role="status"
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-maroon-950/55 px-6 text-center text-ivory-50"
              >
                <Spinner size="lg" />
                <p className="text-base leading-[1.6] font-medium">
                  {STAGE_LABEL[job.stage]}
                </p>
                <ProgressBar className="max-w-40" />
              </div>
            ) : null}
          </>
        ) : value ? (
          <SmartImage
            src={value.url}
            alt={pictureAlt}
            fill
            sizes="(min-width: 640px) 320px, 90vw"
            className="object-cover"
          />
        ) : (
          <button
            type="button"
            id={id}
            disabled={disabled}
            onClick={openPicker}
            aria-describedby={describedBy}
            aria-labelledby={label ? labelId : undefined}
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center gap-2 px-5 text-center",
              toneFocus[tone],
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-12 items-center justify-center rounded-full border [&>svg]:size-6",
                toneLine[tone],
                toneText.accent[tone],
              )}
            >
              <ImagePlus />
            </span>
            <span className={cn("text-base leading-[1.6] font-semibold", toneText.strong[tone])}>
              ছবি বেছে নিন
            </span>
            <span className={cn("text-[15px] leading-[1.6]", toneText.muted[tone])}>
              অথবা এখানে টেনে এনে ছাড়ুন
            </span>
          </button>
        )}
      </div>

      {job && !busy ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            tone={tone}
            leftIcon={<RefreshCw />}
            onClick={() => void start(job.file)}
          >
            আবার চেষ্টা করুন
          </Button>
          <Button size="sm" variant="ghost" tone={tone} onClick={dismissJob}>
            বাতিল
          </Button>
        </div>
      ) : null}

      {job && busy ? (
        <div className="mt-3">
          <Button size="sm" variant="ghost" tone={tone} onClick={dismissJob}>
            বাতিল করুন
          </Button>
        </div>
      ) : null}

      {!job && value ? (
        <div className="mt-3 flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            tone={tone}
            disabled={disabled}
            leftIcon={<Replace />}
            onClick={openPicker}
          >
            ছবি বদলান
          </Button>
          <IconButton
            aria-label="ছবিটি সরিয়ে দিন"
            icon={<Trash2 />}
            variant="danger"
            tone={tone}
            shape="square"
            disabled={disabled}
            onClick={() => onChange(null)}
          />
        </div>
      ) : null}

      {hint ? (
        <p
          id={hintId}
          className={cn("mt-2 text-[15px] leading-[1.65]", toneText.muted[tone])}
        >
          {hint}
        </p>
      ) : null}

      <div aria-live="polite">
        {shownError ? (
          <p
            id={messageId}
            className={cn(
              "mt-2 flex items-start gap-1.5 text-[15px] leading-[1.65] font-medium",
              toneText.danger[tone],
            )}
          >
            <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
            <span>{shownError}</span>
          </p>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          pick(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </div>
  );
}
