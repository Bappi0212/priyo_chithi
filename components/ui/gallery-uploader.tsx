"use client";

import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  RefreshCw,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toBnDigits } from "@/lib/bn";
import { LIMITS } from "@/lib/constants";
import { uploadImage } from "@/lib/client/upload";
import type { ImageAsset } from "@/lib/types";
import { cn, createId } from "@/lib/utils";
import { IconButton } from "./icon-button";
import {
  DROP_ZONE,
  ProgressBar,
  STAGE_LABEL,
  filesFromDrop,
  filesFromPaste,
} from "./image-uploader";
import { Input } from "./input";
import { SmartImage } from "./smart-image";
import { Spinner } from "./spinner";
import { toneFocus, toneLine, toneText, type Tone } from "./tone";

export interface GalleryUploaderProps {
  value: ImageAsset[];
  onChange: (next: ImageAsset[]) => void;
  label?: ReactNode;
  hint?: ReactNode;
  /** Maximum number of pictures. Defaults to `LIMITS.gallery`. */
  max?: number;
  /** Show a caption field under each picture. */
  captions?: boolean;
  disabled?: boolean;
  tone?: Tone;
  className?: string;
}

interface PendingUpload {
  id: string;
  file: File;
  previewUrl: string;
  stage: "compressing" | "uploading";
  /** Waiting for a free upload slot. */
  queued: boolean;
  error: string | null;
}

/** Pictures uploaded at the same time — kind to phones on mobile data. */
const CONCURRENCY = 2;

/**
 * Several pictures at once: each one shows its own progress, can be
 * captioned, removed, or moved earlier/later with the arrow buttons.
 */
export function GalleryUploader({
  value,
  onChange,
  label,
  hint,
  max = LIMITS.gallery,
  captions = true,
  disabled = false,
  tone = "brand",
  className,
}: GalleryUploaderProps) {
  const uid = useId();
  const labelId = `${uid}-label`;
  const inputRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const valueRef = useRef(value);
  const queueRef = useRef<PendingUpload[]>([]);
  const activeRef = useRef(0);
  const controllersRef = useRef(new Map<string, AbortController>());
  const previewsRef = useRef(new Map<string, string>());
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    const controllers = controllersRef.current;
    const previews = previewsRef.current;
    return () => {
      for (const controller of controllers.values()) controller.abort();
      for (const url of previews.values()) URL.revokeObjectURL(url);
    };
  }, []);

  const commit = (next: ImageAsset[]) => {
    valueRef.current = next;
    onChange(next);
  };

  const patch = (id: string, change: Partial<PendingUpload>) =>
    setPending((list) =>
      list.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );

  const drop = (id: string) => {
    controllersRef.current.get(id)?.abort();
    controllersRef.current.delete(id);
    queueRef.current = queueRef.current.filter((item) => item.id !== id);
    const url = previewsRef.current.get(id);
    if (url) URL.revokeObjectURL(url);
    previewsRef.current.delete(id);
    setPending((list) => list.filter((item) => item.id !== id));
  };

  const run = async (item: PendingUpload) => {
    const controller = new AbortController();
    controllersRef.current.set(item.id, controller);
    patch(item.id, { queued: false, error: null, stage: "compressing" });
    try {
      const asset = await uploadImage(item.file, {
        signal: controller.signal,
        onStage: (stage) => patch(item.id, { stage }),
      });
      if (controller.signal.aborted) return;
      commit([...valueRef.current, asset]);
      drop(item.id);
    } catch (caught) {
      if (controller.signal.aborted) return;
      patch(item.id, {
        error:
          caught instanceof Error && caught.message
            ? caught.message
            : "ছবিটি আপলোড করা যায়নি। আবার চেষ্টা করুন।",
      });
    }
  };

  const pump = () => {
    while (activeRef.current < CONCURRENCY && queueRef.current.length > 0) {
      const next = queueRef.current.shift();
      if (!next) break;
      activeRef.current += 1;
      void run(next).finally(() => {
        activeRef.current -= 1;
        pump();
      });
    }
  };

  const enqueue = (item: PendingUpload) => {
    queueRef.current.push(item);
    pump();
  };

  const addFiles = (files: File[]) => {
    if (disabled || files.length === 0) return;
    const room = Math.max(0, max - valueRef.current.length - pending.length);
    const accepted = files.slice(0, room);
    setNotice(
      accepted.length < files.length
        ? `সর্বোচ্চ ${toBnDigits(max)}টি ছবি যোগ করা যায় — বাকি ছবিগুলো বাদ দেওয়া হয়েছে।`
        : null,
    );
    const items = accepted.map<PendingUpload>((file) => {
      const id = createId("up");
      const previewUrl = URL.createObjectURL(file);
      previewsRef.current.set(id, previewUrl);
      return { id, file, previewUrl, stage: "compressing", queued: true, error: null };
    });
    setPending((list) => [...list, ...items]);
    for (const item of items) enqueue(item);
  };

  const retry = (item: PendingUpload) => {
    patch(item.id, { queued: true, error: null });
    enqueue(item);
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    const list = valueRef.current;
    if (target < 0 || target >= list.length) return;
    const next = [...list];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
    setAnnouncement(
      `ছবি ${toBnDigits(index + 1)} এখন ${toBnDigits(target + 1)} নম্বরে আছে।`,
    );
    const side = direction === -1 ? "left" : "right";
    requestAnimationFrame(() => {
      const tile = gridRef.current?.querySelector(`[data-tile="${target}"]`);
      const button =
        tile?.querySelector<HTMLButtonElement>(`[data-move="${side}"]:not(:disabled)`) ??
        tile?.querySelector<HTMLButtonElement>("[data-move]:not(:disabled)");
      button?.focus();
    });
  };

  const remove = (index: number) => {
    commit(valueRef.current.filter((_, i) => i !== index));
    setAnnouncement(`ছবি ${toBnDigits(index + 1)} সরানো হয়েছে।`);
  };

  const setCaption = (index: number, caption: string) =>
    commit(
      valueRef.current.map((asset, i) => (i === index ? { ...asset, caption } : asset)),
    );

  const total = value.length + pending.length;
  const full = total >= max;

  return (
    <div
      role="group"
      aria-labelledby={label ? labelId : undefined}
      className={cn("flex min-w-0 flex-col", className)}
      onDragOver={(event) => {
        if (disabled || full) return;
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
        addFiles(filesFromDrop(event));
      }}
      onPaste={(event) => {
        const files = filesFromPaste(event);
        if (files.length > 0) {
          event.preventDefault();
          addFiles(files);
        }
      }}
    >
      <div className="mb-1.5 flex items-end justify-between gap-3">
        {label ? (
          <span
            id={labelId}
            className={cn("text-[15px] leading-[1.6] font-semibold", toneText.label[tone])}
          >
            {label}
          </span>
        ) : (
          <span />
        )}
        <span className={cn("text-[15px] leading-[1.6] tabular-nums", toneText.muted[tone])}>
          {toBnDigits(total)}/{toBnDigits(max)}
        </span>
      </div>

      <ul
        ref={gridRef}
        className={cn(
          "grid grid-cols-2 gap-3 rounded-2xl sm:grid-cols-3 lg:grid-cols-4",
          dragging && "ring-4 ring-gold-300/60 ring-offset-4 ring-offset-transparent",
        )}
      >
        {value.map((asset, index) => (
          <li
            key={asset.url}
            data-tile={index}
            className={cn(
              "flex min-w-0 flex-col overflow-hidden rounded-2xl border",
              toneLine[tone],
              tone === "brand" ? "bg-ivory-50" : "bg-inv-surface",
            )}
          >
            <div className="relative aspect-square">
              <SmartImage
                src={asset.url}
                alt={asset.caption || `গ্যালারির ছবি ${toBnDigits(index + 1)}`}
                fill
                sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 45vw"
                className="object-cover"
              />
              <span className="absolute start-2 top-2 inline-flex min-w-7 items-center justify-center rounded-full bg-maroon-950/75 px-2 text-sm leading-[1.7] font-semibold text-ivory-50 backdrop-blur-sm">
                {toBnDigits(index + 1)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-1 px-1.5 py-1">
              <div className="flex items-center">
                <IconButton
                  data-move="left"
                  aria-label={`ছবি ${toBnDigits(index + 1)} আগে সরান`}
                  icon={<ArrowLeft />}
                  size="sm"
                  tone={tone}
                  disabled={disabled || index === 0}
                  onClick={() => move(index, -1)}
                />
                <IconButton
                  data-move="right"
                  aria-label={`ছবি ${toBnDigits(index + 1)} পরে সরান`}
                  icon={<ArrowRight />}
                  size="sm"
                  tone={tone}
                  disabled={disabled || index === value.length - 1}
                  onClick={() => move(index, 1)}
                />
              </div>
              <IconButton
                aria-label={`ছবি ${toBnDigits(index + 1)} সরিয়ে দিন`}
                icon={<Trash2 />}
                size="sm"
                variant="danger"
                tone={tone}
                disabled={disabled}
                onClick={() => remove(index)}
              />
            </div>
            {captions ? (
              <div className="px-2 pb-2">
                <Input
                  inputSize="sm"
                  tone={tone}
                  value={asset.caption}
                  maxLength={LIMITS.caption}
                  disabled={disabled}
                  aria-label={`ছবি ${toBnDigits(index + 1)}-এর ক্যাপশন`}
                  placeholder="ক্যাপশন (ঐচ্ছিক)"
                  onChange={(event) => setCaption(index, event.target.value)}
                />
              </div>
            ) : null}
          </li>
        ))}

        {pending.map((item) => (
          <li
            key={item.id}
            className={cn(
              "flex min-w-0 flex-col overflow-hidden rounded-2xl border",
              toneLine[tone],
              tone === "brand" ? "bg-ivory-50" : "bg-inv-surface",
            )}
          >
            <div className="relative aspect-square">
              <SmartImage
                src={item.previewUrl}
                alt=""
                fill
                sizes="(min-width: 1024px) 240px, 45vw"
                className={cn("object-cover", item.error && "opacity-45 grayscale")}
              />
              {item.error === null ? (
                <div
                  role="status"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-maroon-950/55 px-4 text-center text-ivory-50"
                >
                  <Spinner size="md" />
                  <p className="text-[15px] leading-[1.6] font-medium">
                    {item.queued ? "অপেক্ষায় আছে…" : STAGE_LABEL[item.stage]}
                  </p>
                  <ProgressBar className="max-w-24" />
                </div>
              ) : null}
            </div>
            {item.error !== null ? (
              <div className="flex flex-col gap-1 p-2.5">
                <p
                  role="alert"
                  className={cn(
                    "flex items-start gap-1.5 text-[15px] leading-[1.6] font-medium",
                    toneText.danger[tone],
                  )}
                >
                  <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
                  <span>{item.error}</span>
                </p>
                <div className="flex items-center gap-1">
                  <IconButton
                    aria-label="আবার চেষ্টা করুন"
                    icon={<RefreshCw />}
                    size="sm"
                    variant="secondary"
                    tone={tone}
                    onClick={() => retry(item)}
                  />
                  <IconButton
                    aria-label="বাতিল করুন"
                    icon={<X />}
                    size="sm"
                    tone={tone}
                    onClick={() => drop(item.id)}
                  />
                </div>
              </div>
            ) : (
              <div className="flex justify-end px-1.5 py-1">
                <IconButton
                  aria-label="আপলোড বাতিল করুন"
                  icon={<X />}
                  size="sm"
                  tone={tone}
                  onClick={() => drop(item.id)}
                />
              </div>
            )}
          </li>
        ))}

        {!full ? (
          <li className="min-w-0">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className={cn(
                "flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-3 text-center transition-colors duration-200 disabled:opacity-60",
                dragging ? DROP_ZONE[tone].dragging : DROP_ZONE[tone].idle,
                toneFocus[tone],
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-11 items-center justify-center rounded-full border [&>svg]:size-5",
                  toneLine[tone],
                  toneText.accent[tone],
                )}
              >
                <ImagePlus />
              </span>
              <span
                className={cn("text-base leading-[1.6] font-semibold", toneText.strong[tone])}
              >
                ছবি যোগ করুন
              </span>
              <span className={cn("text-[15px] leading-[1.7]", toneText.muted[tone])}>
                একসঙ্গে অনেকগুলো ছবি বেছে নেওয়া যায়
              </span>
            </button>
          </li>
        ) : null}
      </ul>

      {hint ? (
        <p className={cn("mt-2 text-[15px] leading-[1.65]", toneText.muted[tone])}>{hint}</p>
      ) : null}
      {notice ? (
        <p
          role="status"
          className={cn("mt-2 text-[15px] leading-[1.65] font-medium", toneText.warning[tone])}
        >
          {notice}
        </p>
      ) : null}
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          addFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </div>
  );
}
