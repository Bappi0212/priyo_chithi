import {
  Balloon,
  Cake,
  Camera,
  Gamepad2,
  Gift,
  Music,
  Sparkles,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type { HighlightIcon } from "@/lib/types";

/** The lucide icon drawn for each party-programme icon choice. */
export const HIGHLIGHT_ICON_COMPONENTS: Record<HighlightIcon, LucideIcon> = {
  cake: Cake,
  gift: Gift,
  music: Music,
  games: Gamepad2,
  food: UtensilsCrossed,
  camera: Camera,
  balloon: Balloon,
  sparkles: Sparkles,
};

export function getHighlightIcon(icon: HighlightIcon): LucideIcon {
  return HIGHLIGHT_ICON_COMPONENTS[icon] ?? Sparkles;
}
