import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/config/tools";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Private PDF & Image Tools`,
    short_name: SITE_NAME,
    description:
      "Privacy-first, 100% client-side PDF and image utility suite. Merge, split, compress, resize, crop, and convert files offline in your browser.",
    start_url: "/",
    display: "standalone",
    background_color: "#020617",
    theme_color: "#0f172a",
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
