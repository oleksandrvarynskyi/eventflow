import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EventFlow",
    short_name: "EventFlow",
    description: "Event registration and real-time check-in.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0c0b25",
    theme_color: "#19194e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
