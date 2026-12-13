import type { Metadata } from "next";

export const SONDI_METADATA_BASE =
  "https://www.sondi.bg";

export function withSondiPageMetadata<T extends Metadata>(
  metadata: T,
  pathname: string
) {

  const rawTitle = metadata.title;

  const title =
    typeof rawTitle === "string"
      ? rawTitle
      : rawTitle && "absolute" in rawTitle
        ? rawTitle.absolute
        : rawTitle && "default" in rawTitle
          ? rawTitle.default
          : undefined;

  const description =
    metadata.description || undefined;

  const url = new URL(
    pathname,
    SONDI_METADATA_BASE
  ).toString();

  const image = {
    url: SONDI_METADATA_BASE + "/opengraph-image",
    width: 1200,
    height: 630,
    alt: title || "SONDI.BG",
  };

  const social: Metadata = {
    metadataBase: new URL(SONDI_METADATA_BASE),

    openGraph: {
      type: "website",
      locale: "bg_BG",
      siteName: "SONDI.BG",
      url,
      title: title || undefined,
      description,
      images: [image],
      ...metadata.openGraph,
    },

    twitter: {
      card: "summary_large_image",
      title: title || undefined,
      description,
      images: [image.url],
      ...metadata.twitter,
    },
  };

  return {
    ...metadata,
    metadataBase: social.metadataBase,
    openGraph: social.openGraph,
    twitter: social.twitter,
  };
}
