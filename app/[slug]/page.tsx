import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { InvitationExperience } from "@/components/invitation/InvitationExperience";
import { LetterLoading } from "@/components/invitation/LetterLoading";
import { UnavailableLetter } from "@/components/invitation/UnavailableLetter";
import { BRAND, DEMO_SLUG_LIST } from "@/lib/constants";
import { getPublicInvitationView } from "@/lib/data/public";
import { getMetaDescription, getMetaTitle, getDisplayName } from "@/lib/invitation";
import { DEFAULT_OG_IMAGE_PATH, OG_SIZE, getOgImagePath } from "@/lib/og";
import { absoluteUrl } from "@/lib/site";
import { resolveTheme } from "@/lib/themes";
import { ThemeColor } from "./_components/theme-color";

type PageParams = Promise<{ slug: string }>;

/**
 * The three showcase letters are prerendered at build; every other slug is
 * rendered on its first visit and then served from the cache.
 */
export async function generateStaticParams() {
  return DEMO_SLUG_LIST.map((slug) => ({ slug }));
}

const SITE_NAME = `${BRAND.name_bn} — ${BRAND.name_en}`;

const NEUTRAL_TITLES = {
  unknown: "চিঠিটি খুঁজে পাওয়া যায়নি",
  unavailable: "চিঠিটি এখন খোলা নেই",
} as const;

/*
 * Metadata reads `params`, so for on-demand slugs it is request-time work that
 * streams alongside the page body; for the prerendered showcase slugs the same
 * code runs at build against cached data. The invitation lookup is a tagged
 * "use cache" read, so the build never asks for a dynamic marker.
 */
export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { slug } = await params;
  const view = await getPublicInvitationView(slug);

  if (!view || view.availability !== "live") {
    const title = view ? NEUTRAL_TITLES.unavailable : NEUTRAL_TITLES.unknown;
    const image = {
      url: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
      width: OG_SIZE.width,
      height: OG_SIZE.height,
      type: "image/jpeg",
      alt: SITE_NAME,
    };
    return {
      title,
      description: BRAND.tagline_bn,
      robots: { index: false, follow: false },
      openGraph: { type: "website", locale: "bn_BD", siteName: SITE_NAME, title, description: BRAND.tagline_bn, images: [image] },
      twitter: { card: "summary_large_image", title, description: BRAND.tagline_bn, images: [image.url] },
    };
  }

  const { invitation } = view;
  const title = getMetaTitle(invitation);
  const description = getMetaDescription(invitation);
  const url = absoluteUrl(`/${encodeURIComponent(invitation.slug)}`);
  const imageUrl = absoluteUrl(getOgImagePath(invitation));
  const imageAlt = `${getDisplayName(invitation)} — ${BRAND.name_bn}`;

  return {
    // The root template appends " | প্রিয় চিঠি" for the browser tab only;
    // og:title and twitter:title stay the plain invitation title. A share
    // title the admin wrote by hand is used verbatim in the tab as well.
    title: invitation.content.meta_title.trim() ? { absolute: title } : title,
    description,
    alternates: { canonical: `/${invitation.slug}` },
    // Client invitations hold private family details: keep them out of search
    // engines while link previews (which ignore robots) keep working.
    robots: invitation.is_demo
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      type: "website",
      locale: "bn_BD",
      siteName: SITE_NAME,
      url,
      title,
      description,
      images: [
        { url: imageUrl, width: OG_SIZE.width, height: OG_SIZE.height, type: "image/jpeg", alt: imageAlt },
      ],
    },
    twitter: { card: "summary_large_image", title, description, images: [imageUrl] },
  };
}

export default function InvitationPage({ params }: { params: PageParams }) {
  return (
    <Suspense fallback={<LetterLoading />}>
      <Invitation params={params} />
    </Suspense>
  );
}

async function Invitation({ params }: { params: PageParams }) {
  const { slug } = await params;
  const view = await getPublicInvitationView(slug);
  if (!view) notFound();

  if (view.availability !== "live") {
    return <UnavailableLetter reason={view.availability} />;
  }

  // Only pin the share URL when the site address is configured; otherwise the
  // client uses the address the guest actually opened (LAN, preview deployments).
  const pageUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim()
    ? absoluteUrl(`/${encodeURIComponent(view.invitation.slug)}`)
    : undefined;

  return (
    <>
      <ThemeColor color={resolveTheme(view.invitation.theme, view.invitation.type).chrome} />
      <InvitationExperience
        invitation={view.invitation}
        wishes={view.wishes}
        brand={view.brand}
        pageUrl={pageUrl}
      />
    </>
  );
}
