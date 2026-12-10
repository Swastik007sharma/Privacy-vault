import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/config/tools";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Private PDF, Image & Video Tools`,
    short_name: SITE_NAME,
    description:
      "Privacy-first, 100% client-side PDF, image, video, and security utility suite. Process files locally offline in your browser.",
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
    share_target: {
      action: "/share-target",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        title: "title",
        text: "text",
        url: "url",
        files: [
          {
            name: "files",
            accept: ["application/pdf", "image/*", "video/*", ".vault", ".enc"],
          },
        ],
      },
    },
    file_handlers: [
      {
        action: "/share-target?source=file-handler",
        accept: {
          "application/pdf": [".pdf"],
          "image/png": [".png"],
          "image/jpeg": [".jpg", ".jpeg"],
          "image/webp": [".webp"],
          "video/mp4": [".mp4"],
          "video/quicktime": [".mov"],
          "video/webm": [".webm"],
          "video/x-matroska": [".mkv"],
          "application/octet-stream": [".vault"],
        },
      },
    ],
  };
}
