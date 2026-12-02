"use client";

import { ErrorLetter } from "./_components/error-letter";

export default function InvitationError({ retry }: { error: Error; retry: () => void }) {
  return <ErrorLetter onRetry={retry} />;
}
