import type { Metadata } from "next";
import { PreviewReceiver } from "@/components/admin/studio/preview-receiver";

export const metadata: Metadata = {
  title: "Live preview",
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Loaded inside the studio's phone-frame iframe. Everything it shows arrives
 * from the parent window by postMessage, so the page itself is fully static.
 */
export default function StudioPreviewPage() {
  return <PreviewReceiver />;
}
