"use client";

import { ErrorLetter } from "./[slug]/_components/error-letter";

export default function AppError({ retry }: { error: Error; retry: () => void }) {
  return (
    <ErrorLetter
      onRetry={retry}
      title="পাতাটি এই মুহূর্তে খোলা যাচ্ছে না"
      body="কোথাও একটু সমস্যা হয়েছে, এতে আপনার কোনো দোষ নেই। ইন্টারনেট সংযোগ দেখে নিয়ে আরেকবার চেষ্টা করুন।"
    />
  );
}
