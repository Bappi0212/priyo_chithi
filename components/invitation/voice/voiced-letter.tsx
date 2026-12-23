"use client";

import { useCallback, useMemo, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { VoiceSegment } from "@/lib/voice";
import type { PhraseMark, VoiceEngine } from "./engine";

export interface VoicedLetterProps {
  engine: VoiceEngine;
  /** `letterBlocks(title, body)`: the salutation, then each paragraph — rendered verbatim. */
  blocks: readonly string[];
  /** Timed phrases over `blocks`, in reading order. */
  segments: readonly VoiceSegment[];
  className?: string;
  /** Class of the salutation `<p>`. */
  salutationClassName?: string;
  /** Class of the paragraphs' wrapper. */
  bodyClassName?: string;
  /** Class of each paragraph `<p>`. */
  paragraphClassName?: string;
}

const serverMark = (): PhraseMark => "off";

/**
 * One timed phrase. Re-renders only when its marker changes: lit while it is
 * spoken, fading after a sequential advance, or cleared at once (`data-cut`)
 * when the voice jumped elsewhere, so only one phrase ever looks lit.
 */
function VoicePhrase({ engine, id, children }: { engine: VoiceEngine; id: number; children: string }) {
  const mark = useSyncExternalStore(engine.subscribe, () => engine.getPhraseMark(id), serverMark);
  return (
    <span
      data-voice-seg={id}
      data-active={mark === "on" ? "" : undefined}
      data-cut={mark === "cut" ? "" : undefined}
      className="voice-seg"
    >
      {children}
    </span>
  );
}

/**
 * Cut a block into plain text and timed phrases. Concatenating the pieces
 * gives back `text` exactly; overlapping or out-of-range segments are
 * clipped rather than duplicating or dropping characters.
 */
function renderBlock(engine: VoiceEngine, text: string, segments: readonly VoiceSegment[]): ReactNode[] {
  const pieces: ReactNode[] = [];
  let cursor = 0;
  for (const segment of segments) {
    const from = Math.max(segment.from, cursor);
    const to = Math.min(segment.to, text.length);
    if (to <= from) continue;
    if (from > cursor) pieces.push(text.slice(cursor, from));
    pieces.push(
      <VoicePhrase key={segment.id} engine={engine} id={segment.id}>
        {text.slice(from, to)}
      </VoicePhrase>,
    );
    cursor = to;
  }
  if (cursor < text.length) pieces.push(text.slice(cursor));
  return pieces;
}

/**
 * The letter rendered for read-along: the salutation and paragraphs exactly
 * as written, with each narrated phrase wrapped in a `data-voice-seg` span.
 * The phrase being spoken carries `data-active` (styled by `voice-seg`);
 * tapping a phrase jumps the narration there. One delegated click handler,
 * no focusable phrases — the player bar is the keyboard interface.
 */
export function VoicedLetter({
  engine,
  blocks,
  segments,
  className,
  salutationClassName,
  bodyClassName,
  paragraphClassName,
}: VoicedLetterProps) {
  const rendered = useMemo(() => {
    const byBlock = new Map<number, VoiceSegment[]>();
    for (const segment of segments) {
      const list = byBlock.get(segment.block);
      if (list) list.push(segment);
      else byBlock.set(segment.block, [segment]);
    }
    return blocks.map((text, index) => {
      const list = [...(byBlock.get(index) ?? [])].sort((a, b) => a.from - b.from);
      return renderBlock(engine, text, list);
    });
  }, [blocks, segments, engine]);

  const starts = useMemo(() => new Map(segments.map((segment) => [segment.id, segment.start])), [segments]);

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const phrase = target.closest<HTMLElement>("[data-voice-seg]");
    if (!phrase || !event.currentTarget.contains(phrase)) return;
    // A drag-select or double-click to copy a line is not a request to jump.
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed && selection.toString().trim()) return;
    const start = starts.get(Number(phrase.dataset.voiceSeg));
    if (start === undefined) return;
    engine.setMuted(false);
    engine.seek(Math.max(0, start - 0.05), { play: true });
  };

  const { follow } = engine;
  const attach = useCallback((node: HTMLDivElement | null) => follow.attachLetter(node), [follow]);

  const [salutation = "", ...paragraphs] = blocks;

  return (
    <div ref={attach} onClick={handleClick} className={className}>
      {salutation ? <p className={salutationClassName}>{rendered[0]}</p> : null}
      {paragraphs.length > 0 ? (
        <div className={cn("space-y-4", bodyClassName)}>
          {paragraphs.map((_, index) => (
            <p
              key={index}
              className={cn("leading-[1.9] whitespace-pre-line text-pretty", paragraphClassName)}
            >
              {rendered[index + 1]}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
