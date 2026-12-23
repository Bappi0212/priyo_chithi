import { DEMO_SLUGS } from "../constants";
import { createEmptyContent, createEmptyEvent } from "../invitation";
import type { GuestWish, ImageAsset, Invitation } from "../types";

/**
 * Showcase content: the three demo invitations and their sample guest wishes.
 *
 * The storage adapters seed these on first run and the landing page features
 * them, so this file is the product's shop window. Rules it follows:
 *
 * - Fully deterministic — fixed ids, fixed timestamps, no clock, no randomness.
 * - Every person, phone number and venue is fictional.
 * - Image paths and pixel sizes mirror the artwork in `public/demo/`; captions
 *   describe what each illustration actually shows.
 * - Free text never names a weekday, a calendar date or a season for an
 *   upcoming event: the UI formats event dates itself and
 *   `withEvergreenDemoDates` rolls them forward once they have passed.
 */

const WEDDING_ID = "demo-wedding";
const BIRTHDAY_INVITE_ID = "demo-birthday-invite";
const BIRTHDAY_WISH_ID = "demo-birthday-wish";

function image(
  url: string,
  width: number,
  height: number,
  caption: string,
): ImageAsset {
  return { url, width, height, caption };
}

/** Joins paragraphs with the blank line that `splitParagraphs` splits on. */
function paragraphs(...parts: string[]): string {
  return parts.join("\n\n");
}

/* ------------------------------------------------------------------ *
 * 1. Wedding — /rony-sadia (Royal Maroon)
 * ------------------------------------------------------------------ */

const wedding: Invitation = {
  id: WEDDING_ID,
  slug: DEMO_SLUGS.wedding,
  type: "wedding",
  theme: "royal_maroon",
  title: "রনি ও সাদিয়া — বিয়ে",
  is_active: true,
  expires_at: null,
  is_demo: true,
  admin_note:
    "শোকেস ডেমো — রয়্যাল প্রিমিয়াম ওয়েডিং প্যাকেজের নমুনা। নতুন ক্লায়েন্টকে এই লিংকটিই দেখাই। নাম, ফোন নম্বর ও ভেন্যু সবই কাল্পনিক; পেজটি বন্ধ করা বা মুছে ফেলা যাবে না।",
  content: {
    ...createEmptyContent(),
    meta_title: "",
    cover: image(
      "/demo/wedding/cover.svg",
      1200,
      1500,
      "গোধূলির আলোয় ফুলের তোরণের নিচে রনি ও সাদিয়া",
    ),
    message: paragraphs(
      "আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ।",
      "পরম করুণাময় আল্লাহর অশেষ রহমতে জনাব আনোয়ার হোসেন ও মিসেস নাসরিন আক্তারের জ্যেষ্ঠ পুত্র তানভীর হোসেন রনির সঙ্গে জনাব শফিকুল ইসলাম ও মিসেস ফরিদা ইয়াসমিনের কনিষ্ঠ কন্যা সাদিয়া ইসলামের শুভ বিবাহ অনুষ্ঠিত হবে, ইনশাআল্লাহ।",
      "দুই পরিবারের এই আনন্দ আয়োজনে সপরিবারে উপস্থিত থেকে নবদম্পতিকে দোয়া করার জন্য আপনাকে সাদর আমন্ত্রণ জানাচ্ছি। পত্র দ্বারা নিমন্ত্রণের ত্রুটি মার্জনীয়।",
    ),
    hosts_line: "নিবেদনে — উভয় পরিবারের পক্ষে আনোয়ার হোসেন ও শফিকুল ইসলাম",
    contact_phone: "01700-000000",
    music_enabled: true,
    music_url: "",
    rsvp_enabled: true,
    wishes_enabled: true,
    events: [
      createEmptyEvent("holud", {
        title: "গায়ে হলুদ",
        date: "2027-01-13",
        time: "18:30",
        venue: "বাগানবিলাস রুফটপ গার্ডেন",
        address: "লেভেল ৯, সাত মসজিদ রোড, ধানমন্ডি, ঢাকা ১২০৯",
        dress_code: "হলুদ ও সবুজের ছোঁয়ায় দেশীয় সাজ",
        note: "গান, নাচ আর মেহেদির আসর বসবে সন্ধ্যা থেকেই। পিঠাপুলি ও নৈশভোজের আয়োজন থাকছে।",
      }),
      createEmptyEvent("wedding", {
        title: "শুভ বিবাহ",
        date: "2027-01-15",
        time: "19:00",
        venue: "চন্দ্রমল্লিকা কনভেনশন হল",
        address: "গুলশান অ্যাভিনিউ, গুলশান-২, ঢাকা ১২১২",
        dress_code: "মার্জিত ঐতিহ্যবাহী পোশাক",
        note: "আকদ শেষে নৈশভোজের আয়োজন রয়েছে। ভেন্যুর নিজস্ব পার্কিংয়ে গাড়ি রাখা যাবে।",
        is_main: true,
      }),
      createEmptyEvent("boubhat", {
        title: "বৌভাত",
        date: "2027-01-17",
        time: "13:00",
        venue: "মেঘমল্লার ব্যাংকুয়েট হল",
        address: "সোনারগাঁও জনপথ, সেক্টর ১১, উত্তরা, ঢাকা ১২৩০",
        dress_code: "হালকা রঙের মার্জিত পোশাক",
        note: "বরের পরিবারের পক্ষ থেকে মধ্যাহ্নভোজের আয়োজন। নবদম্পতিকে দোয়া করে যাবেন।",
      }),
    ],
    gallery_title: "ফ্রেমে বাঁধা কিছু মুহূর্ত",
    gallery: [
      image(
        "/demo/wedding/gallery-1.svg",
        1200,
        900,
        "কাঁসার থালায় বাটা হলুদ, গাঁদা ফুল আর মাটির প্রদীপ — গায়ে হলুদের আয়োজন",
      ),
      image(
        "/demo/wedding/gallery-2.svg",
        900,
        1200,
        "মেহেদিরাঙা দুই হাত — নকশার ভাঁজে লুকিয়ে আছে একটি নাম",
      ),
      image(
        "/demo/wedding/gallery-3.svg",
        1200,
        900,
        "কৃষ্ণচূড়ার ছায়ায় সেই রিকশা, যার হুডের আড়ালে জমেছিল কত গল্প",
      ),
      image(
        "/demo/wedding/gallery-4.svg",
        900,
        1200,
        "বৃষ্টিভেজা বিকেলে টং দোকানের দুই কাপ চা",
      ),
      image(
        "/demo/wedding/gallery-5.svg",
        1200,
        900,
        "পদ্মার বুকে সূর্যাস্ত — এই নৌকাতেই বলা হয়েছিল মনের কথা",
      ),
      image(
        "/demo/wedding/gallery-6.svg",
        900,
        1200,
        "রজনীগন্ধা আর গোলাপের মালায় আংটিবদলের সন্ধ্যা",
      ),
    ],
    wedding: {
      tradition: "islamic",
      groom: {
        name_bn: "রনি",
        name_en: "Rony",
        photo: image(
          "/demo/wedding/groom.svg",
          800,
          1000,
          "শেরওয়ানি ও পাগড়িতে বর রনি",
        ),
        father: "জনাব আনোয়ার হোসেন",
        mother: "মিসেস নাসরিন আক্তার",
        about: "তানভীর হোসেন রনি — পরিবারের জ্যেষ্ঠ পুত্র, পেশায় সফটওয়্যার প্রকৌশলী",
      },
      bride: {
        name_bn: "সাদিয়া",
        name_en: "Sadia",
        photo: image(
          "/demo/wedding/bride.svg",
          800,
          1000,
          "ওড়না ও টিকলিতে কনে সাদিয়া",
        ),
        father: "জনাব শফিকুল ইসলাম",
        mother: "মিসেস ফরিদা ইয়াসমিন",
        about: "সাদিয়া ইসলাম — পরিবারের কনিষ্ঠ কন্যা, পেশায় স্থপতি",
      },
      story_title: "দুজনের গল্প",
      story: [
        {
          id: "first-meet",
          title: "প্রথম দেখা",
          date_label: "বসন্ত ২০২২",
          text: "পহেলা ফাল্গুনের সকাল, চারুকলার বকুলতলা। বাসন্তী শাড়ি, খোঁপায় গাঁদা ফুল — সাদিয়া গাইছিল দলের সঙ্গে। বন্ধুর জোরাজুরিতে আসা রনি সেদিন বাড়ি ফিরেছিল আনমনা হয়ে।",
        },
        {
          id: "friendship",
          title: "বন্ধুত্বের দিনগুলো",
          date_label: "বর্ষা ২০২২",
          text: "তারপর টং দোকানের দুই কাপ চায়ে কত বিকেল যে গড়িয়ে সন্ধ্যা হয়েছে! বৃষ্টি নামলেই হুড-তোলা রিকশায় ধানমন্ডি থেকে টিএসসি — গল্প ফুরাত না, পথই ফুরিয়ে যেত।",
        },
        {
          id: "proposal",
          title: "মনের কথা",
          date_label: "শরৎ ২০২৪",
          text: "পদ্মার বুকে সূর্য তখন ডুবুডুবু। দুলতে থাকা নৌকায় রনি সেদিন বলেই ফেলল মনের কথা। অনেকক্ষণ চুপ থেকে সাদিয়া শুধু বলল, ‘এত দেরি করলে কেন?’",
        },
        {
          id: "together",
          title: "নতুন পথের শুরু",
          date_label: "অবশেষে",
          text: "রজনীগন্ধার সুবাসে ভরা এক সন্ধ্যায়, দুই পরিবারের সম্মতিতে আংটিবদল। সেই ফাল্গুনের বন্ধুত্ব এবার নতুন নাম পাচ্ছে — আপনাদের দোয়ায় শুরু হোক দুজনের একসঙ্গে পথচলা।",
        },
      ],
    },
  },
  created_at: "2026-11-22T05:30:00.000Z",
  updated_at: "2026-11-25T13:10:00.000Z",
};

/* ------------------------------------------------------------------ *
 * 2. Birthday invitation — /arian-5th (Pastel Joy)
 * ------------------------------------------------------------------ */

const birthdayInvite: Invitation = {
  id: BIRTHDAY_INVITE_ID,
  slug: DEMO_SLUGS.birthday_invite,
  type: "birthday_invite",
  theme: "pastel_joy",
  title: "আরিয়ান — ৫ম জন্মদিন",
  is_active: true,
  expires_at: null,
  is_demo: true,
  admin_note:
    "শোকেস ডেমো — জন্মদিনের নিমন্ত্রণ প্যাকেজের নমুনা। বাচ্চাদের জন্মদিনের অর্ডার এলে এই লিংক পাঠাই। সব তথ্য কাল্পনিক; মুছে ফেলা যাবে না।",
  content: {
    ...createEmptyContent(),
    meta_title: "",
    cover: image(
      "/demo/birthday/cover.svg",
      1000,
      1000,
      "পার্টি-টুপি মাথায়, হাতে এক গোছা বেলুন — আরিয়ানের প্রিয় টেডি",
    ),
    message: paragraphs(
      "দেখতে দেখতে আমাদের ছোট্ট আরিয়ান পাঁচ বছরে পা দিচ্ছে! এই তো সেদিনও যে হামাগুড়ি দিত, সে এখন সারা বাড়ি মাথায় তুলে রাখে — আর রোজ সকালে ঘুম ভেঙেই জানতে চায়, ‘আজ কি আমার জন্মদিন?’",
      "ওর এই খুশির দিনটা আপনাদের সবাইকে নিয়ে কাটাতে চাই। কেক, বেলুন, খেলা আর জাদুর আসরে সপরিবারে আসার সাদর নিমন্ত্রণ রইল।",
      "আরিয়ানের নিজের আবদার: ‘সবাই আসবে কিন্তু! আর কেক কাটার আগে কেউ চলে যাবে না।’",
    ),
    hosts_line: "আমন্ত্রণে — আরিয়ানের বাবা ও মা, ফাহিম ও নাদিয়া",
    contact_phone: "01800-000000",
    music_enabled: true,
    music_url: "",
    rsvp_enabled: true,
    wishes_enabled: true,
    events: [
      createEmptyEvent("party", {
        title: "জন্মদিনের পার্টি",
        date: "2027-01-08",
        time: "16:00",
        venue: "হাওয়াই মিঠাই পার্টি লাউঞ্জ",
        address: "লেভেল ৬, কামাল আতাতুর্ক অ্যাভিনিউ, বনানী, ঢাকা ১২১৩",
        dress_code: "রংধনুর যেকোনো রং — যত রঙিন, তত মজা",
        note: "খুদে অতিথিদের জন্য আলাদা খেলার কর্নার থাকছে। ঠিক সন্ধ্যা ৬টায় কেক কাটা — একটু আগেভাগেই চলে আসবেন।",
        is_main: true,
      }),
    ],
    gallery_title: "আরিয়ানের রঙিন দুনিয়া",
    gallery: [
      image(
        "/demo/birthday/gallery-1.svg",
        1200,
        900,
        "পাঁচ মোমবাতির কেক — ফুঁ দেওয়ার মহড়া চলছে পুরোদমে",
      ),
      image(
        "/demo/birthday/gallery-2.svg",
        900,
        1200,
        "ছাদ পেরিয়ে মেঘের দেশে পাড়ি দিল এক ঝাঁক রঙিন বেলুন",
      ),
      image(
        "/demo/birthday/gallery-3.svg",
        1200,
        900,
        "খেলনা ট্রেন, ব্লক আর ছোট্ট গাড়ি — আরিয়ানের নিজের রাজ্য",
      ),
      image(
        "/demo/birthday/gallery-4.svg",
        900,
        1200,
        "ঝলমলে আকাশে ঘুড়ির মেলা — নাটাই কিন্তু আরিয়ানের হাতে",
      ),
      image(
        "/demo/birthday/gallery-5.svg",
        1200,
        900,
        "উপহারের বাক্স, পার্টি-টুপি আর কনফেটি — সব তৈরি!",
      ),
    ],
    birthday: {
      honoree_name_bn: "আরিয়ান",
      honoree_name_en: "Arian",
      age: 5,
      age_label: "",
      highlights: [
        {
          id: "welcome",
          time_label: "বিকাল ৪টা",
          title: "বেলুন দিয়ে বরণ",
          description:
            "দরজায় দাঁড়িয়ে আরিয়ান নিজেই সবার হাতে তুলে দেবে একটি করে বেলুন।",
          icon: "balloon",
        },
        {
          id: "games",
          time_label: "বিকাল ৪:৩০",
          title: "খেলার আসর",
          description:
            "মিউজিক্যাল চেয়ার, বালিশ খেলা আর গুপ্তধন খোঁজা — জিতলেই পুরস্কার।",
          icon: "games",
        },
        {
          id: "magic",
          time_label: "বিকাল ৫:১৫",
          title: "জাদুর খেলা",
          description: "জাদুকর আঙ্কেলের টুপি থেকে কী বেরোবে, কেউ জানে না!",
          icon: "sparkles",
        },
        {
          id: "cake",
          time_label: "সন্ধ্যা ৬টা",
          title: "কেক কাটা",
          description:
            "পাঁচটি মোমবাতি, এক ফুঁ — আর সবাই মিলে গলা ছেড়ে ‘হ্যাপি বার্থডে’।",
          icon: "cake",
        },
        {
          id: "dinner",
          time_label: "সন্ধ্যা ৬:৩০",
          title: "খাওয়াদাওয়া",
          description:
            "বড়দের জন্য কাচ্চি; ছোটদের জন্য পাস্তা, চিকেন ফ্রাই আর আইসক্রিম।",
          icon: "food",
        },
        {
          id: "gifts",
          time_label: "বিদায়বেলায়",
          title: "ফিরতি উপহার",
          description:
            "বাড়ি ফেরার সময় প্রত্যেক খুদে অতিথির হাতে একটি করে উপহারের ব্যাগ।",
          icon: "gift",
        },
      ],
    },
  },
  created_at: "2026-11-21T09:15:00.000Z",
  updated_at: "2026-11-24T08:40:00.000Z",
};

/* ------------------------------------------------------------------ *
 * 3. Birthday wish letter — /happy-bday-tania (Rose Letter)
 *
 * Written by Tania's best friend Mithila, in the informal "তুই" voice
 * throughout (letter, polaroid captions and surprise note).
 * ------------------------------------------------------------------ */

const birthdayWish: Invitation = {
  id: BIRTHDAY_WISH_ID,
  slug: DEMO_SLUGS.birthday_wish,
  type: "birthday_wish",
  theme: "rose_letter",
  title: "তানিয়া — জন্মদিনের শুভেচ্ছা",
  is_active: true,
  expires_at: null,
  is_demo: true,
  admin_note:
    "শোকেস ডেমো — জন্মদিনের শুভেচ্ছা পেজের নমুনা। চিঠি, পোলারয়েড আর সারপ্রাইজ নোট কেমন দেখায়, ক্লায়েন্টকে বোঝাতে এটি পাঠাই। সব তথ্য কাল্পনিক; মুছে ফেলা যাবে না।",
  content: {
    ...createEmptyContent(),
    meta_title: "",
    cover: image(
      "/demo/wish/cover.svg",
      1000,
      1250,
      "খোঁপায় বেলি ফুল, চারপাশে গোলাপ — আমাদের তানিয়া",
    ),
    message:
      "যে থাকলে সাধারণ একটা দিনও উৎসব হয়ে যায় — আজ সেই মানুষটার জন্মদিন।",
    music_enabled: true,
    music_url: "",
    rsvp_enabled: false,
    wishes_enabled: true,
    events: [],
    gallery_title: "মনে পড়ে সেই দিনগুলো?",
    gallery: [
      image(
        "/demo/wish/memory-1.svg",
        1000,
        1000,
        "আমাদের বেঞ্চ — দুই কাপ চা, না-পড়া বই",
      ),
      image("/demo/wish/memory-2.svg", 1000, 1000, "এক ছাতা, দুজনের জ্বর"),
      image(
        "/demo/wish/memory-3.svg",
        1000,
        1000,
        "বুড়ো হয়েও আসব — কথা দিলাম",
      ),
      image("/demo/wish/memory-4.svg", 1000, 1000, "মামা, ঝাল বেশি!"),
      image(
        "/demo/wish/memory-5.svg",
        1000,
        1000,
        "শখানেক ছবির মধ্যে পাস শুধু এটাই",
      ),
      image(
        "/demo/wish/memory-6.svg",
        1000,
        1000,
        "বারোটা বাজার আগেই ঘুম!",
      ),
    ],
    wish: {
      recipient_name_bn: "তানিয়া",
      recipient_name_en: "Tania",
      recipient_full_name: "",
      sender_name: "মিথিলা",
      signature_closing: "",
      hide_letter_signature: false,
      relation_line: "বন্ধু কম, বোন বেশি",
      formal_address: false,
      birthday_date: "2026-12-14",
      letter_title: "প্রিয় তানিয়া,",
      letter_body: paragraphs(
        "কেমন আছিস? জানি, খামটা খুলেই তুই হাসবি — ‘এই যুগে কেউ চিঠি লেখে নাকি!’ লেখে। কারণ কিছু কথা মেসেঞ্জারের ইমোজিতে আঁটে না। আজ তোর জন্মদিন; আজ অন্তত একবার গুছিয়ে বলা দরকার, তুই আমার কতখানি।",
        "মনে আছে ফার্স্ট ইয়ারের প্রথম ক্লাসটা? আমি ভয়ে ভয়ে শেষ বেঞ্চে বসে ছিলাম, তুই পাশে এসে বললি, ‘একটা কলম হবে? আমারটায় কালি নেই।’ সেই কলম আজও ফেরত পাইনি — বদলে তোকে পেয়েছি, হিসাবে লাভটা আমারই। তারপর থেকে ক্যাম্পাসের ওই বেঞ্চটা আমাদের: দুই কাপ চা, একটা খোলা বই যেটা কোনো দিন পড়া হয়নি, আর রাজ্যের গল্প। ক্লাস শেষে গেটের মামার ফুচকা — ‘মামা, ঝাল বেশি!’ বলে নাকের পানি চোখের পানি এক করে তুই-ই আবার বলতিস, ‘আরেক প্লেট!’",
        "আর সেই বৃষ্টির দিনটা? ছাতা ছিল একটাই, সেটাও আমার। তুই বললি, ‘দুজনে অর্ধেক অর্ধেক ভিজলে কারও ঠান্ডা লাগে না।’ পরদিন দুজনেরই জ্বর — তবু ওটাই আমার জীবনের সেরা বৃষ্টি। শরতের সেই কাশবনও ভুলিনি: সাদা কাশফুলের মাঝখানে নীল শাড়িতে তুই, আর শখানেক ছবি তুলেও তোর মনমতো একটাও তুলতে না পারা আমি।",
        "কক্সবাজারের সেই সন্ধ্যাটা ভাবলে এখনো মনটা কেমন করে ওঠে। সূর্য ডুবছিল, ভেজা বালিতে পাশাপাশি দুই জোড়া পায়ের ছাপ, আর তুই হঠাৎ বললি, ‘বুড়ো হয়েও আমরা এখানে আসব, ঠিক আছে?’ আমি কথা দিয়েছিলাম। কথাটা এখনো বহাল আছে।",
        "গত বছর তোর জন্মদিনের রাতটা মনে পড়ে? ছাদে মরিচবাতি, ছোট্ট একটা কেক, আমরা সবাই বারোটা বাজার অপেক্ষায় — আর তুই তার আগেই ঘুমে ঢুলছিস! ঘুম ঘুম চোখে কেক কেটে বলেছিলি, ‘আমার আর কিছু লাগবে না, তোরা থাকলেই হবে।’ তুই হয়তো ভুলে গেছিস, আমি ভুলিনি। যেমন ভুলিনি সেই তিনটা রাত — বাবা তখন হাসপাতালে, আর তুই করিডরের বেঞ্চে আমার পাশে বসে। কোনো সান্ত্বনা দিসনি, কোনো উপদেশও না; শুধু আমার হাতটা ধরে ছিলি। ওইটুকু যে আমার কাছে কত বড়, কোনো দিন বলা হয়নি। আজ বললাম।",
        "জীবনের নতুন বছরটা তোর মনের মতো হোক। যা চাস, তা-ই যেন পাস; আর যা পাস, তা যেন তোকে হাসিখুশি রাখে। আল্লাহ তোকে খুব ভালো রাখুন। শুভ জন্মদিন, পাগলি — তুই আছিস বলেই আমার দুনিয়াটা এত সুন্দর।",
      ),
      surprise_note: paragraphs(
        "মোমবাতি নেভানোর সময় কী চাইলি, কাউকে বলিস না — বললে নাকি পূরণ হয় না।",
        "তবে আমার একটা ইচ্ছা আমি আগেভাগেই পূরণ করে ফেলেছি। বুড়ো হওয়া পর্যন্ত অপেক্ষা করার ধৈর্য আমার নেই, তাই সামনের মাসেই আমরা আবার কক্সবাজার যাচ্ছি! টিকিট কাটা শেষ; তোর কাজ শুধু ব্যাগ গোছানো আর ছুটি ম্যানেজ করা।",
        "শুভ জন্মদিন, দোস্ত!",
      ),
      surprise_lead: "",
      candle_count: 5,
      voice_enabled: false,
      voice_url: "",
      voice_srt: "",
    },
  },
  created_at: "2026-11-20T15:45:00.000Z",
  updated_at: "2026-11-23T16:20:00.000Z",
};

export const DEMO_INVITATIONS: Invitation[] = [
  wedding,
  birthdayInvite,
  birthdayWish,
];

/* ------------------------------------------------------------------ *
 * Sample guest wishes (oldest first within each invitation)
 * ------------------------------------------------------------------ */

export const DEMO_WISHES: GuestWish[] = [
  /* ---- Wedding: relatives, friends and colleagues ---- */
  {
    id: "demo-wish-01",
    invitation_id: WEDDING_ID,
    name: "শাহেদ মামা ও পরিবার",
    attending: "yes",
    guest_count: 5,
    message:
      "আমাদের রনি দেখতে দেখতে কত বড় হয়ে গেল! মামা হিসেবে আজ গর্বে বুকটা ভরে যাচ্ছে। আল্লাহ তোমাদের সংসার সুখ, শান্তি আর বরকতে ভরিয়ে দিন। আমরা সবাই আসছি, ইনশাআল্লাহ।",
    created_at: "2026-11-23T14:12:00.000Z",
  },
  {
    id: "demo-wish-02",
    invitation_id: WEDDING_ID,
    name: "তাসনিম (সাদিয়ার স্কুলের বন্ধু)",
    attending: "yes",
    guest_count: 2,
    message:
      "যে মেয়ে ক্লাস নাইনে বলত ‘আমি জীবনেও বিয়ে করব না’, তার বিয়ের নিমন্ত্রণ পেয়ে হাসব না কাঁদব বুঝতে পারছি না! অনেক অনেক ভালোবাসা, দোস্ত। হলুদে নাচের দায়িত্ব কিন্তু আমার।",
    created_at: "2026-11-24T16:45:00.000Z",
  },
  {
    id: "demo-wish-03",
    invitation_id: WEDDING_ID,
    name: "ইমতিয়াজ আহমেদ",
    attending: "yes",
    guest_count: 2,
    message:
      "Congratulations, Rony bhai! অফিসে তো মুখই খোলেন না, এদিকে চুপচাপ এত বড় সুখবর! ভাবিকে আমাদের সালাম দেবেন। দুজনের জন্য অনেক শুভকামনা — বিয়ের দিন দেখা হচ্ছে, ইনশাআল্লাহ।",
    created_at: "2026-11-25T05:20:00.000Z",
  },
  {
    id: "demo-wish-04",
    invitation_id: WEDDING_ID,
    name: "বড় ফুপু (চট্টগ্রাম)",
    attending: "no",
    guest_count: 0,
    message:
      "বাবা রনি, তোমার বিয়েতে থাকতে না পারার কষ্ট বলে বোঝাতে পারব না। তোমার ফুপার অপারেশনটা ঠিক ওই সপ্তাহেই পড়েছে। দূর থেকেই দুই হাত তুলে দোয়া করছি — আল্লাহ তোমাদের সুখী করুন, সারা জীবন একসঙ্গে রাখুন। বউমাকে নিয়ে চট্টগ্রামে বেড়াতে এসো কিন্তু।",
    created_at: "2026-11-26T03:05:00.000Z",
  },
  {
    id: "demo-wish-05",
    invitation_id: WEDDING_ID,
    name: "ডা. ফারহানা ইসলাম ও পরিবার",
    attending: "yes",
    guest_count: 4,
    message:
      "নবদম্পতির জন্য আন্তরিক দোয়া ও শুভকামনা। আল্লাহ তোমাদের নতুন জীবন ভালোবাসা, সম্মান আর বোঝাপড়ায় ভরিয়ে রাখুন। আমরা সপরিবারে উপস্থিত থাকব, ইনশাআল্লাহ।",
    created_at: "2026-11-27T13:30:00.000Z",
  },
  {
    id: "demo-wish-06",
    invitation_id: WEDDING_ID,
    name: "অয়ন",
    attending: "yes",
    guest_count: 1,
    message:
      "সেদিন জোর করে বকুলতলায় না নিয়ে গেলে আজ এই দিন আসত? ঘটকালির পাওনা হিসেবে বিয়েতে ডাবল রোস্ট চাই! ঠাট্টা থাক — তোদের দুজনকে একসঙ্গে দেখে সত্যিই খুব ভালো লাগছে। সুখে থাকিস রে।",
    created_at: "2026-11-28T17:02:00.000Z",
  },
  {
    id: "demo-wish-07",
    invitation_id: WEDDING_ID,
    name: "রেহানা আন্টি",
    attending: "yes",
    guest_count: 3,
    message:
      "মাশাআল্লাহ! সাদিয়া মা, তোমাকে সেই ছোট্টবেলা থেকে দেখছি — আজ তোমার বিয়ে, ভাবতেই চোখ ভিজে আসে। অনেক দোয়া রইল।",
    created_at: "2026-11-29T08:48:00.000Z",
  },

  /* ---- Birthday invitation: family and the parents' friends ---- */
  {
    id: "demo-wish-08",
    invitation_id: BIRTHDAY_INVITE_ID,
    name: "নানুভাই ও নানুমণি",
    attending: "yes",
    guest_count: 2,
    message:
      "আমাদের কলিজার টুকরা আরিয়ান ভাইয়া, তোমার জন্মদিনে নানুবাড়ি থেকে আসছে এক ঝুড়ি আদর আর তোমার পছন্দের নারকেলের নাড়ু। অনেক বড় হও, মানুষের মতো মানুষ হও।",
    created_at: "2026-11-23T04:10:00.000Z",
  },
  {
    id: "demo-wish-09",
    invitation_id: BIRTHDAY_INVITE_ID,
    name: "রাইয়ানের আম্মু",
    attending: "yes",
    guest_count: 3,
    message:
      "রাইয়ান তো এখন থেকেই তৈরি — কোন জামা পরবে, সেটাও ঠিক করে ফেলেছে! আরিয়ানকে অনেক আদর। আমরা তিনজনই আসছি, ইনশাআল্লাহ।",
    created_at: "2026-11-24T10:26:00.000Z",
  },
  {
    id: "demo-wish-10",
    invitation_id: BIRTHDAY_INVITE_ID,
    name: "ছোট চাচ্চু",
    attending: "yes",
    guest_count: 1,
    message:
      "আরিয়ান বাবু, তোমার গিফট কিন্তু টপ সিক্রেট! শুধু এটুকু বলি — চারটা চাকা আছে আর খুব জোরে ছোটে। Happy birthday in advance, champ!",
    created_at: "2026-11-26T15:40:00.000Z",
  },
  {
    id: "demo-wish-11",
    invitation_id: BIRTHDAY_INVITE_ID,
    name: "তানজিলা খালামণি (সিডনি থেকে)",
    attending: "no",
    guest_count: 0,
    message:
      "আরিয়ান সোনা, খালামণি এবার আসতে পারছে না বলে মন খুব খারাপ। কেক কাটার সময় কিন্তু ভিডিও কলে থাকব! তোমার উপহার বিমানে চড়ে রওনা দিয়েছে। অনেক অনেক আদর।",
    created_at: "2026-11-28T01:15:00.000Z",
  },
  {
    id: "demo-wish-12",
    invitation_id: BIRTHDAY_INVITE_ID,
    name: "সাব্বির ও লামিয়া",
    attending: "yes",
    guest_count: 4,
    message:
      "ফাহিম ভাই, নাদিয়া আপু — নিমন্ত্রণ পেয়ে খুব ভালো লাগল। আরিয়ানের জন্য অনেক দোয়া ও ভালোবাসা। জাদুর খেলার কথা শুনে আমাদের দুই পিচ্চি এখন থেকেই লাফাচ্ছে!",
    created_at: "2026-11-30T12:05:00.000Z",
  },

  /* ---- Birthday wish page: Tania's friends and family ---- */
  {
    id: "demo-wish-13",
    invitation_id: BIRTHDAY_WISH_ID,
    name: "রাফি",
    attending: "unspecified",
    guest_count: 0,
    message:
      "হ্যাপি বার্থডে, তানিয়া! ট্রিট কবে দিচ্ছিস, সেটা আগে বল — এবার কিন্তু কাচ্চি ছাড়া মানছি না।",
    created_at: "2026-11-27T12:20:00.000Z",
  },
  {
    id: "demo-wish-14",
    invitation_id: BIRTHDAY_WISH_ID,
    name: "অর্পা",
    attending: "unspecified",
    guest_count: 0,
    message:
      "শুভ জন্মদিন রে! মিথিলার চিঠি পড়ে আমারই চোখে পানি চলে এল। তোদের বন্ধুত্বটা সারা জীবন এমনই থাকুক। আর শোন, এরপর কক্সবাজার গেলে আমাকে ফেলে যাবি না।",
    created_at: "2026-11-28T15:10:00.000Z",
  },
  {
    id: "demo-wish-15",
    invitation_id: BIRTHDAY_WISH_ID,
    name: "সিয়াম (ছোট ভাই)",
    attending: "unspecified",
    guest_count: 0,
    message:
      "আপু, শুভ জন্মদিন! তোর গিফট কিনেছি তোরই দেওয়া টাকায় — তবে ভালোবাসাটা কিন্তু আমার নিজের।",
    created_at: "2026-11-29T16:35:00.000Z",
  },
  {
    id: "demo-wish-16",
    invitation_id: BIRTHDAY_WISH_ID,
    name: "নাবিল (ডিপার্টমেন্টের জুনিয়র)",
    attending: "unspecified",
    guest_count: 0,
    message:
      "শুভ জন্মদিন, আপু! আপনার নোট না পেলে আমাদের পুরো ব্যাচ ফেল করত। সব সময় এমন হাসিখুশি থাকবেন — অনেক দোয়া রইল।",
    created_at: "2026-11-30T06:50:00.000Z",
  },
];
