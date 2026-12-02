import { bnGenitive } from "@/lib/bn";
import type { InvitationContent, InvitationType, Tradition } from "@/lib/types";

/**
 * Starter copy for the "নমুনা লেখা বসান" action: warm, natural Bengali the
 * owner edits into the client's own words. Each entry names the content
 * field it fills, so the studio can fill only the empty ones.
 */

export interface SampleField {
  /** Admin-facing name of the field, used in the confirmation prompt. */
  label: string;
  value: string;
  read: (content: InvitationContent) => string;
  write: (content: InvitationContent, value: string) => InvitationContent;
}

const WEDDING_OPENINGS: Record<Tradition, string> = {
  islamic:
    "মহান আল্লাহর অশেষ রহমতে আমাদের দুই পরিবারের প্রিয় দুটি মুখ নতুন জীবনের পথে একসঙ্গে পা রাখতে চলেছে।",
  hindu:
    "প্রজাপতির নির্বন্ধে আমাদের দুই পরিবারের প্রিয় দুটি মুখ শুভ পরিণয়সূত্রে আবদ্ধ হতে চলেছে।",
  universal:
    "দুটি হৃদয়, দুটি পরিবার — ভালোবাসার এক নতুন বন্ধনে বাঁধা পড়তে চলেছে।",
};

const WEDDING_CLOSINGS: Record<Tradition, string> = {
  islamic:
    "এই আনন্দঘন শুভক্ষণে আপনার সপরিবারে উপস্থিতি ও আন্তরিক দোয়া আমাদের একান্ত কাম্য। আপনার আগমনেই পূর্ণ হবে আমাদের আনন্দ।",
  hindu:
    "এই মঙ্গলময় শুভক্ষণে আপনার সপরিবারে উপস্থিতি ও আশীর্বাদ আমাদের একান্ত কাম্য। আপনার আগমনেই পূর্ণ হবে আমাদের আনন্দ।",
  universal:
    "জীবনের এই আনন্দঘন শুভক্ষণে আপনার সপরিবারে উপস্থিতি ও শুভকামনা আমাদের একান্ত কাম্য। আপনার আগমনেই পূর্ণ হবে আমাদের আনন্দ।",
};

const message: Pick<SampleField, "read" | "write"> = {
  read: (content) => content.message,
  write: (content, value) => ({ ...content, message: value }),
};

const hostsLine: Pick<SampleField, "read" | "write"> = {
  read: (content) => content.hosts_line,
  write: (content, value) => ({ ...content, hosts_line: value }),
};

export function getSampleFields(
  type: InvitationType,
  content: InvitationContent,
): SampleField[] {
  if (type === "wedding") {
    const tradition = content.wedding.tradition;
    return [
      {
        label: "Invitation message",
        value: `${WEDDING_OPENINGS[tradition]}\n\n${WEDDING_CLOSINGS[tradition]}`,
        ...message,
      },
      {
        label: "Hosts line",
        value: "বিনীত নিবেদনে — বর ও কনের পরিবারবর্গ",
        ...hostsLine,
      },
    ];
  }

  if (type === "birthday_invite") {
    const name = content.birthday.honoree_name_bn.trim();
    const whose = name ? `আমাদের আদরের ${bnGenitive(name)}` : "আমাদের ছোট্ট সোনামণির";
    return [
      {
        label: "Invitation message",
        value: `${whose} জীবনে আরও একটি সুন্দর বছর পূর্ণ হতে চলেছে! কেক কাটা, হাসি-আনন্দ আর মজার খেলায় ভরা এই খুশির আয়োজনে আপনাকে জানাই সাদর আমন্ত্রণ।\n\nআপনার উপস্থিতি আর ভালোবাসায় দিনটি হয়ে উঠুক আরও রঙিন।`,
        ...message,
      },
      {
        label: "Hosts line",
        value: name ? `আমন্ত্রণে — ${bnGenitive(name)} বাবা ও মা` : "আমন্ত্রণে — বাবা ও মা",
        ...hostsLine,
      },
    ];
  }

  const name = content.wish.recipient_name_bn.trim();
  return [
    {
      label: "Greeting under the name",
      value:
        "আজকের দিনটা শুধুই তোমার। তোমার হাসি, তোমার স্বপ্ন আর তোমার সব ভালো থাকার জন্য রইল অনেক অনেক শুভকামনা।",
      ...message,
    },
    {
      label: "Salutation",
      value: name ? `প্রিয় ${name},` : "প্রিয়,",
      read: (content) => content.wish.letter_title,
      write: (content, value) => ({ ...content, wish: { ...content.wish, letter_title: value } }),
    },
    {
      label: "Letter",
      value: [
        "আজ তোমার জন্মদিন। সকাল থেকেই মনে হচ্ছে পৃথিবীটা আজ একটু বেশি সুন্দর — কারণ এই দিনেই তো তুমি এসেছিলে।",
        "তোমার সঙ্গে কাটানো প্রতিটি মুহূর্ত আমার কাছে অমূল্য। তোমার হাসি, তোমার যত্ন, তোমার ছোট ছোট পাগলামি — সবকিছুই আমার দিনগুলোকে আলোয় ভরিয়ে রাখে।",
        "নতুন বছরটা তোমার ভরে উঠুক অনেক আনন্দে, ভালোবাসায় আর পূরণ হওয়া স্বপ্নে। যেখানেই থাকো, ভালো থেকো — সব সময়।",
      ].join("\n\n"),
      read: (content) => content.wish.letter_body,
      write: (content, value) => ({ ...content, wish: { ...content.wish, letter_body: value } }),
    },
    {
      label: "Surprise note",
      value: "তুমি আমার জীবনের সবচেয়ে সুন্দর উপহার। আজ, কাল আর সারা জীবন — শুভ জন্মদিন।",
      read: (content) => content.wish.surprise_note,
      write: (content, value) => ({ ...content, wish: { ...content.wish, surprise_note: value } }),
    },
  ];
}

/** Apply sample copy; `replace` also overwrites fields that already have text. */
export function applySampleFields(
  content: InvitationContent,
  fields: SampleField[],
  replace: boolean,
): InvitationContent {
  return fields.reduce(
    (next, field) =>
      replace || field.read(next).trim() === "" ? field.write(next, field.value) : next,
    content,
  );
}
