import { toBnDigits } from "@/lib/bn";

function split(seconds: number): { minutes: number; rest: number } {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds + 1e-6 : 0));
  return { minutes: Math.floor(total / 60), rest: total % 60 };
}

/** `65.4` → `১:০৫`. */
export function formatVoiceClock(seconds: number): string {
  const { minutes, rest } = split(seconds);
  return toBnDigits(`${minutes}:${String(rest).padStart(2, "0")}`);
}

/** `65.4` → `১ মিনিট ৫ সেকেন্ড`, `5` → `৫ সেকেন্ড`, `120` → `২ মিনিট` (screen-reader wording). */
export function formatVoiceSpoken(seconds: number): string {
  const { minutes, rest } = split(seconds);
  if (minutes === 0) return `${toBnDigits(rest)} সেকেন্ড`;
  if (rest === 0) return `${toBnDigits(minutes)} মিনিট`;
  return `${toBnDigits(minutes)} মিনিট ${toBnDigits(rest)} সেকেন্ড`;
}
