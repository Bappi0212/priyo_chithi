"use client";

import { FileText, Link2, RefreshCw, Trash2, TriangleAlert, Upload } from "lucide-react";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { Button, Field, Input, Spinner, Switch, Textarea } from "@/components/ui";
import { ProgressBar } from "@/components/ui/image-uploader";
import { formatVoiceClock } from "@/components/invitation/voice/format";
import { toBnDigits } from "@/lib/bn";
import { LIMITS, UPLOAD } from "@/lib/constants";
import { readSrtFile, uploadAudio } from "@/lib/client/upload";
import type { BirthdayWishContent } from "@/lib/types";
import { buildVoiceAlignment, judgeVoiceFit, parseSrt, type VoiceAlignmentStats, type VoiceFitKind } from "@/lib/voice";

type WishUpdate = (update: (wish: BirthdayWishContent) => BirthdayWishContent) => void;

export interface VoiceFieldsProps {
  wish: BirthdayWishContent;
  onChange: WishUpdate;
  errors: Record<string, string>;
}

const PATH = "content.wish";
const MAX_MB = Math.round(UPLOAD.audio.maxBytes / (1024 * 1024));

/** `235.7` → `৩:৫৫` — the same clock the page's player bar shows. */
const formatClock = formatVoiceClock;

type SrtCheck =
  | { kind: "empty" }
  | { kind: "invalid" }
  | { kind: "ok"; cues: number; end: number; stats: VoiceAlignmentStats };

/**
 * What the studio says about each `judgeVoiceFit` verdict — the same verdict
 * that decides whether the public page lights phrases. `warn` remarks are
 * amber; the others are plain notes.
 */
const FIT_REMARKS: Partial<Record<VoiceFitKind, { warn: boolean; text: string }>> = {
  mismatch: {
    warn: true,
    text: "SRT-এর লেখা চিঠির সঙ্গে মিলছে না — সঠিক ফাইল দিয়েছেন কি? এভাবে থাকলে পেজে ভয়েস বাজবে, কিন্তু কোনো লাইন হাইলাইট হবে না।",
  },
  weak: {
    warn: true,
    text: "SRT-এর অনেকটাই চিঠির সঙ্গে মিলছে না — কিছু জায়গায় হাইলাইট ঠিক লাইনে না-ও পড়তে পারে।",
  },
  partial: {
    warn: false,
    text: "ভয়েসে চিঠির শুধু একটা অংশ পড়া হয়েছে — পেজে কেবল সেই অংশটুকুই হাইলাইট হবে।",
  },
  extra: {
    warn: false,
    text: "ভয়েসে এমন কিছু কথাও আছে, যা চিঠিতে নেই — সেগুলো বাজার সময় হাইলাইট সামনে এগোবে না।",
  },
};

function checkSrt(title: string, body: string, srt: string): SrtCheck {
  if (!srt.trim()) return { kind: "empty" };
  const cues = parseSrt(srt);
  const alignment = cues.length > 0 ? buildVoiceAlignment(title, body, srt) : null;
  if (!alignment) return { kind: "invalid" };
  return {
    kind: "ok",
    cues: cues.length,
    end: cues.reduce((latest, cue) => Math.max(latest, cue.end), 0),
    stats: alignment.stats,
  };
}

function SrtReport({ check }: { check: SrtCheck }) {
  if (check.kind === "empty") return null;
  if (check.kind === "invalid") {
    return (
      <p
        role="alert"
        className="mt-3 flex items-start gap-2 rounded-xl border border-red-600/30 bg-red-50 px-3.5 py-3 text-[15px] leading-[1.7] font-medium text-red-700"
      >
        <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
        <span lang="bn">এই লেখা থেকে কোনো সাবটাইটেল পড়া যায়নি — SRT ফাইলের লেখাটি পুরো বসিয়েছেন কি?</span>
      </p>
    );
  }

  const { stats } = check;
  const percent = Math.round(stats.matchRatio * 100);
  const remark = stats.letterWords > 0 ? FIT_REMARKS[judgeVoiceFit(stats).kind] : undefined;

  return (
    <div className="mt-3 space-y-2" aria-live="polite">
      <p lang="bn" className="text-[15px] leading-[1.7] font-medium text-ink-700">
        {toBnDigits(check.cues)}টি লাইন · {formatClock(check.end)}
      </p>
      {stats.letterWords === 0 ? (
        <p lang="bn" className="text-[15px] leading-[1.7] text-ink-500">
          মিলিয়ে দেখতে আগে চিঠিটি লিখুন।
        </p>
      ) : (
        <div>
          <p lang="bn" className="text-[15px] leading-[1.7] font-medium text-ink-700">
            চিঠির {toBnDigits(percent)}% শব্দ ভয়েসের সঙ্গে মিলেছে
          </p>
          <p lang="bn" className="text-[13px] leading-[1.6] text-ink-500">
            হুবহু {toBnDigits(stats.exact)} · কাছাকাছি {toBnDigits(stats.fuzzy)} · বদলানো{" "}
            {toBnDigits(stats.substituted)}
          </p>
        </div>
      )}
      {remark?.warn ? (
        <p
          role="status"
          lang="bn"
          className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-50 px-3.5 py-3 text-[15px] leading-[1.7] font-medium text-amber-900"
        >
          <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
          <span>{remark.text}</span>
        </p>
      ) : remark ? (
        <p
          role="status"
          lang="bn"
          className="rounded-xl border border-gold-500/30 bg-gold-50/70 px-3.5 py-3 text-[15px] leading-[1.7] text-ink-700"
        >
          {remark.text}
        </p>
      ) : null}
    </div>
  );
}

interface AudioJob {
  file: File;
  error: string | null;
}

function megabytes(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1);
}

/**
 * "Voiceover & SRT" section of a birthday wish: the narration recording, the
 * subtitles that time the highlight, and a live check that the subtitles
 * really are the letter.
 */
export function VoiceFields({ wish, onChange, errors }: VoiceFieldsProps) {
  const patch = (next: Partial<BirthdayWishContent>) => onChange((current) => ({ ...current, ...next }));
  const uid = useId();
  const audioInputRef = useRef<HTMLInputElement>(null);
  const srtInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [job, setJob] = useState<AudioJob | null>(null);
  const [uploadedBytes, setUploadedBytes] = useState<{ url: string; bytes: number } | null>(null);
  const [srtError, setSrtError] = useState<string | null>(null);
  const [srtBusy, setSrtBusy] = useState(false);

  useEffect(() => () => abortRef.current?.abort(), []);

  const startUpload = async (file: File) => {
    abortRef.current?.abort();
    if (file.size > UPLOAD.audio.maxBytes) {
      abortRef.current = null;
      setJob({
        file,
        error: `This recording is ${megabytes(file.size)} MB — the limit is ${MAX_MB} MB. Compress it to a mono MP3, or host it elsewhere and paste the link.`,
      });
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setJob({ file, error: null });
    try {
      const { url, bytes } = await uploadAudio(file, { signal: controller.signal });
      if (controller.signal.aborted) return;
      patch({ voice_url: url });
      setUploadedBytes({ url, bytes });
      setJob(null);
    } catch (caught) {
      if (controller.signal.aborted) return;
      const message =
        caught instanceof Error && caught.message
          ? caught.message
          : "The recording could not be uploaded. Please try again.";
      setJob((current) => (current && current.file === file ? { ...current, error: message } : current));
    }
  };

  const dismissJob = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setJob(null);
  };

  const loadSrt = async (file: File) => {
    setSrtError(null);
    setSrtBusy(true);
    try {
      const text = await readSrtFile(file);
      patch({ voice_srt: text });
    } catch (caught) {
      setSrtError(
        caught instanceof Error && caught.message ? caught.message : "The subtitle file could not be read.",
      );
    } finally {
      setSrtBusy(false);
    }
  };

  // Alignment is the expensive part: follow the letter and subtitles one render behind while typing.
  const deferredTitle = useDeferredValue(wish.letter_title);
  const deferredBody = useDeferredValue(wish.letter_body);
  const deferredSrt = useDeferredValue(wish.voice_srt);
  const check = useMemo(
    () => checkSrt(deferredTitle, deferredBody, deferredSrt),
    [deferredTitle, deferredBody, deferredSrt],
  );

  const busy = job !== null && job.error === null;
  const url = wish.voice_url.trim();
  const sizeNote = uploadedBytes && uploadedBytes.url === wish.voice_url ? megabytes(uploadedBytes.bytes) : null;
  const urlError = errors[`${PATH}.voice_url`];
  const srtFieldError = errors[`${PATH}.voice_srt`] ?? srtError ?? undefined;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gold-500/25 bg-ivory-50 px-4">
        <Switch
          checked={wish.voice_enabled}
          onCheckedChange={(checked) => patch({ voice_enabled: checked })}
          label="Voiceover on · ভয়েসওভার চালু"
          description="Adds a voice button and a player bar to the letter. Background music is lowered while the voice plays."
        />
      </div>
      {errors[`${PATH}.voice_enabled`] ? (
        <p role="alert" className="-mt-3 text-[15px] leading-[1.65] font-medium text-red-700">
          {errors[`${PATH}.voice_enabled`]}
        </p>
      ) : null}

      {wish.voice_enabled && !wish.voice_srt.trim() ? (
        <p lang="bn" className="rounded-xl border border-gold-500/30 bg-gold-50/70 px-3.5 py-3 text-[15px] leading-[1.7] text-ink-700">
          SRT ছাড়া ভয়েস বাজবে, তবে লেখা হাইলাইট হবে না।
        </p>
      ) : null}

      <section aria-labelledby={`${uid}-recording`} className="space-y-3">
        <h3 id={`${uid}-recording`} className="text-[15px] leading-[1.6] font-semibold text-maroon-900">
          Recording · রেকর্ডিং
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Upload />}
            disabled={busy}
            onClick={() => audioInputRef.current?.click()}
          >
            {url ? "Replace recording" : "Upload recording"}
          </Button>
          {url ? (
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<Trash2 />}
              disabled={busy}
              onClick={() => {
                patch({ voice_url: "" });
                setUploadedBytes(null);
              }}
            >
              Remove
            </Button>
          ) : null}
        </div>

        {job ? (
          <div className="rounded-xl border border-gold-500/30 bg-ivory-50 p-3.5">
            <p className="truncate text-[15px] leading-[1.6] font-medium text-ink-700">{job.file.name}</p>
            {busy ? (
              <div role="status" className="mt-2 space-y-2.5">
                <p className="flex items-center gap-2 text-[15px] leading-[1.6] text-ink-700">
                  <Spinner size="sm" /> আপলোড হচ্ছে…
                </p>
                <ProgressBar className="max-w-56 bg-gold-200/60" />
                <Button size="sm" variant="ghost" onClick={dismissJob}>
                  বাতিল করুন
                </Button>
              </div>
            ) : (
              <div className="mt-2 space-y-3">
                <p
                  role="alert"
                  className="flex items-start gap-1.5 text-[15px] leading-[1.65] font-medium text-red-700"
                >
                  <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
                  <span>{job.error}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {job.file.size <= UPLOAD.audio.maxBytes ? (
                    <Button size="sm" leftIcon={<RefreshCw />} onClick={() => void startUpload(job.file)}>
                      আবার চেষ্টা করুন
                    </Button>
                  ) : null}
                  <Button size="sm" variant="ghost" onClick={dismissJob}>
                    বাতিল
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : null}

        <Field
          label="Or paste a link"
          hint={`A path like /audio/voice.mp3, an /uploads/… path or an https:// link. Up to ${MAX_MB} MB for uploads — MP3 (mono, 96–128 kbps) is best.`}
          error={urlError}
        >
          <Input
            type="text"
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            value={wish.voice_url}
            maxLength={LIMITS.url}
            leading={<Link2 />}
            placeholder="/audio/… or https://…/voice.mp3"
            onChange={(event) => patch({ voice_url: event.target.value })}
          />
        </Field>

        {url ? (
          <div className="rounded-xl border border-gold-500/25 bg-ivory-50 p-3">
            <audio key={url} controls preload="none" src={url} className="w-full" />
            {sizeNote ? (
              <p className="mt-2 text-[13px] leading-[1.6] text-ink-500">Uploaded · {sizeNote} MB</p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section aria-labelledby={`${uid}-subtitles`} className="space-y-3">
        <h3 id={`${uid}-subtitles`} className="text-[15px] leading-[1.6] font-semibold text-maroon-900">
          Subtitles · সাবটাইটেল (SRT)
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<FileText />}
            loading={srtBusy}
            onClick={() => srtInputRef.current?.click()}
          >
            Load .srt file
          </Button>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<Trash2 />}
            disabled={!wish.voice_srt}
            onClick={() => {
              patch({ voice_srt: "" });
              setSrtError(null);
            }}
          >
            Clear
          </Button>
        </div>

        <Field
          label="SRT text"
          hint="Paste or edit the subtitles. Each line is highlighted in the letter while it is spoken."
          error={srtFieldError}
        >
          <Textarea
            dir="auto"
            rows={8}
            spellCheck={false}
            showCount
            maxLength={LIMITS.voiceSrt}
            value={wish.voice_srt}
            placeholder={"1\n00:00:00,000 --> 00:00:03,200\nপ্রিয় তানিয়া,"}
            onChange={(event) => {
              setSrtError(null);
              patch({ voice_srt: event.target.value });
            }}
            className="font-mono text-[14px] leading-[1.6]"
          />
        </Field>
        <SrtReport check={check} />
      </section>

      <input
        ref={audioInputRef}
        type="file"
        accept={UPLOAD.audio.accept}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void startUpload(file);
        }}
      />
      <input
        ref={srtInputRef}
        type="file"
        accept={UPLOAD.srt.accept}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void loadSrt(file);
        }}
      />
    </div>
  );
}
