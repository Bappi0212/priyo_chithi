import { BRAND } from "@/lib/constants";
import { getSiteSettings } from "@/lib/data/public";
import { getSiteUrl } from "@/lib/site";
import { safeHttpUrl } from "@/lib/utils";

/**
 * schema.org Organization for the brand. Rendered inside a Suspense boundary
 * by the page; `<` is escaped so stored text can never close the script tag.
 */
export async function OrganizationJsonLd() {
  const settings = await getSiteSettings();
  const siteUrl = getSiteUrl();
  const facebook = safeHttpUrl(settings.facebook_url);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND.name_en,
    alternateName: BRAND.name_bn,
    url: `${siteUrl}/`,
    logo: `${siteUrl}/icon.svg`,
    description: BRAND.tagline_en,
    ...(facebook && /^https?:\/\//.test(facebook) ? { sameAs: [facebook] } : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
    />
  );
}
