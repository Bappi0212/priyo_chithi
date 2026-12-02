import { bnGenitive } from "./bn";
import { BRAND } from "./constants";
import { getAgeLabel, getDisplayName } from "./invitation";
import type { Invitation } from "./types";
import { normalizePhone } from "./utils";

/**
 * WhatsApp deep links and the ready-made Bengali messages the product sends:
 * package orders from the landing page, guest-to-guest sharing, and the
 * admin's "your link is ready" delivery note to a client.
 */

type Shareable = Pick<Invitation, "type" | "title" | "content">;

/**
 * `https://wa.me/…` link with a pre-filled message.
 * With a phone number it opens that chat; without one WhatsApp asks whom to send it to.
 */
export function buildWhatsAppLink(
  text: string,
  phone?: string | null,
): string {
  const digits = normalizePhone(phone);
  const query = `text=${encodeURIComponent(text)}`;
  return digits ? `https://wa.me/${digits}?${query}` : `https://wa.me/?${query}`;
}

/** Landing page → business chat: "I want to order {package}". */
export function buildOrderMessage(packageName: string, price?: string): string {
  const priceLine = price ? ` (${price})` : "";
  return [
    "আসসালামু আলাইকুম 🌸",
    "",
    `আমি ${BRAND.name_bn} থেকে “${packageName}”${priceLine} প্যাকেজটি অর্ডার করতে চাই।`,
    "অনুগ্রহ করে বিস্তারিত জানাবেন।",
  ].join("\n");
}

/** Generic landing-page enquiry (hero / footer CTA). */
export function buildEnquiryMessage(): string {
  return [
    "আসসালামু আলাইকুম 🌸",
    "",
    `${bnGenitive(BRAND.name_bn)} ডিজিটাল ইনভাইটেশন সম্পর্কে বিস্তারিত জানতে চাই।`,
  ].join("\n");
}

/** Credit-footer CTA on an invitation page: "make one like this for me". */
export function buildReferralMessage(pageUrl: string): string {
  return [
    "আসসালামু আলাইকুম 🌸",
    "",
    "এই ডিজিটাল চিঠিটি দেখে খুব ভালো লাগল —",
    pageUrl,
    "",
    "আমার অনুষ্ঠানের জন্যও এমন একটি বানাতে চাই।",
  ].join("\n");
}

/** Guest-facing share text for the "WhatsApp-এ শেয়ার করুন" button. */
export function buildShareMessage(invitation: Shareable, pageUrl: string): string {
  const name = getDisplayName(invitation);

  if (invitation.type === "wedding") {
    const headline = name
      ? `💌 ${bnGenitive(name)} শুভ বিবাহের নিমন্ত্রণ`
      : "💌 শুভ বিবাহের নিমন্ত্রণ";
    return [headline, "", "চিঠিটি খুলে বিস্তারিত দেখুন:", pageUrl].join("\n");
  }

  if (invitation.type === "birthday_invite") {
    const label = getAgeLabel(invitation.content.birthday);
    const headline = name
      ? `🎂 ${bnGenitive(name)} ${label} — আপনি আমন্ত্রিত!`
      : `🎂 ${label} — আপনি আমন্ত্রিত!`;
    return [headline, "", "নিমন্ত্রণপত্রটি খুলে দেখুন:", pageUrl].join("\n");
  }

  // Guests share this page with friends as well as with the birthday person,
  // so the text names the recipient instead of addressing anyone as "তুমি".
  const headline = name ? `🎉 শুভ জন্মদিন, ${name}!` : "🎉 শুভ জন্মদিন!";
  const letter = name
    ? `${bnGenitive(name)} জন্য ভালোবাসায় লেখা একটি চিঠি — খামটি খুলে দেখুন:`
    : "ভালোবাসায় লেখা একটি জন্মদিনের চিঠি — খামটি খুলে দেখুন:";
  return [headline, "", letter, pageUrl].join("\n");
}

/**
 * Admin → client delivery note ("Copy ready-made Bangla WhatsApp message").
 * Sent once the page is built, with the live link and how to use it.
 */
export function buildClientDeliveryMessage(
  invitation: Shareable,
  pageUrl: string,
): string {
  const name = getDisplayName(invitation);
  const tradition =
    invitation.type === "wedding" ? invitation.content.wedding.tradition : null;
  const greeting =
    tradition === "hindu"
      ? "নমস্কার 🌸"
      : tradition === "universal"
        ? "শুভেচ্ছা নেবেন 🌸"
        : "আসসালামু আলাইকুম 🌸";

  let ready: string;
  let usage: string;
  if (invitation.type === "wedding") {
    ready = name
      ? `${bnGenitive(name)} শুভ বিবাহের ডিজিটাল নিমন্ত্রণপত্রটি প্রস্তুত! 💌`
      : "আপনাদের শুভ বিবাহের ডিজিটাল নিমন্ত্রণপত্রটি প্রস্তুত! 💌";
    usage =
      "লিংকটি আত্মীয়স্বজন ও বন্ধুদের হোয়াটসঅ্যাপ বা মেসেঞ্জারে পাঠিয়ে দিন। অতিথিরা এখান থেকেই অনুষ্ঠানের সময়, ঠিকানা ও ম্যাপ দেখতে পারবেন, উপস্থিতি জানাতে পারবেন এবং শুভেচ্ছা লিখে যেতে পারবেন।";
  } else if (invitation.type === "birthday_invite") {
    const label = getAgeLabel(invitation.content.birthday);
    ready = name
      ? `${bnGenitive(name)} ${bnGenitive(label)} ডিজিটাল নিমন্ত্রণপত্রটি প্রস্তুত! 🎂`
      : "জন্মদিনের ডিজিটাল নিমন্ত্রণপত্রটি প্রস্তুত! 🎂";
    usage =
      "লিংকটি অতিথিদের হোয়াটসঅ্যাপ বা মেসেঞ্জারে পাঠিয়ে দিন। তাঁরা এখান থেকেই পার্টির সময়, ঠিকানা ও ম্যাপ দেখতে পারবেন এবং উপস্থিতি জানাতে পারবেন।";
  } else {
    ready = name
      ? `${bnGenitive(name)} জন্য জন্মদিনের শুভেচ্ছা পেজটি প্রস্তুত! 🎉`
      : "জন্মদিনের শুভেচ্ছা পেজটি প্রস্তুত! 🎉";
    usage =
      "জন্মদিনের দিন লিংকটি প্রিয় মানুষটিকে পাঠিয়ে দিন — খাম খুললেই চিঠি, স্মৃতির ছবি আর মোমবাতি নিভিয়ে সারপ্রাইজ!";
  }

  return [
    greeting,
    "",
    ready,
    "",
    "নিচের লিংকে ক্লিক করে চিঠিটি খুলুন:",
    `👉 ${pageUrl}`,
    "",
    usage,
    "",
    "কোনো তথ্য বা ছবি বদলাতে চাইলে আমাদের জানাবেন।",
    `ধন্যবাদ — ${BRAND.name_bn} (${BRAND.domain})`,
  ].join("\n");
}
