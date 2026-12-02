import type { Metadata } from "next";
import { UnavailableLetter } from "@/components/invitation/UnavailableLetter";

export const metadata: Metadata = {
  title: "চিঠিটি খুঁজে পাওয়া যায়নি",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <UnavailableLetter reason="unknown" />;
}
