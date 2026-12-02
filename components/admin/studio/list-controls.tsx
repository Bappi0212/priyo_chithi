"use client";

import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";
import { IconButton } from "@/components/ui";

export interface ListControlsProps {
  /** Id of the item; its wrapper must carry `data-item-id={itemId}`. */
  itemId: string;
  index: number;
  count: number;
  /** What one item is called in button labels, e.g. "event". */
  noun: string;
  onMove: (from: number, to: number) => void;
  onDuplicate?: (index: number) => void;
  onRemove: (index: number) => void;
  /** Duplicating is not possible (the list is full). */
  full?: boolean;
}

/** Move up / move down / duplicate / delete buttons for one item of a builder list. */
export function ListControls({
  itemId,
  index,
  count,
  noun,
  onMove,
  onDuplicate,
  onRemove,
  full = false,
}: ListControlsProps) {
  const position = `${noun} ${index + 1}`;
  return (
    <div className="flex items-center gap-0.5">
      <IconButton
        variant="ghost"
        size="md"
        icon={<ArrowUp />}
        data-move="up"
        aria-label={`Move ${position} up`}
        title="Move up"
        disabled={index === 0}
        onClick={() => {
          onMove(index, index - 1);
          refocusMovedItem(itemId, "up");
        }}
      />
      <IconButton
        variant="ghost"
        size="md"
        icon={<ArrowDown />}
        data-move="down"
        aria-label={`Move ${position} down`}
        title="Move down"
        disabled={index === count - 1}
        onClick={() => {
          onMove(index, index + 1);
          refocusMovedItem(itemId, "down");
        }}
      />
      {onDuplicate ? (
        <IconButton
          variant="ghost"
          size="md"
          icon={<Copy />}
          aria-label={`Duplicate ${position}`}
          title="Duplicate"
          disabled={full}
          onClick={() => onDuplicate(index)}
        />
      ) : null}
      <IconButton
        variant="ghost"
        size="md"
        icon={<Trash2 />}
        aria-label={`Delete ${position}`}
        title="Delete"
        className="hover:text-red-700"
        onClick={() => onRemove(index)}
      />
    </div>
  );
}

/** Immutable move of one list item. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return [...items];
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Keep keyboard focus on the moved item's arrow button after a reorder (the
 * DOM node moves, which would otherwise drop focus). Falls back to the other
 * arrow when the item reached the end of the list.
 */
function refocusMovedItem(itemId: string, direction: "up" | "down") {
  requestAnimationFrame(() => {
    const item = document.querySelector<HTMLElement>(`[data-item-id="${CSS.escape(itemId)}"]`);
    if (!item) return;
    const preferred = item.querySelector<HTMLButtonElement>(`[data-move="${direction}"]`);
    const other = item.querySelector<HTMLButtonElement>(
      `[data-move="${direction === "up" ? "down" : "up"}"]`,
    );
    const target = preferred && !preferred.disabled ? preferred : other;
    target?.focus();
  });
}
