import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AASRA Fashion",
    short_name: "AASRA",
    description: "Wear your shelter.",
    start_url: "/",
    display: "standalone",
    background_color: "#e8eef2",
    theme_color: "#4a0c1e",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
