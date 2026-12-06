import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Classic Strikers",
    short_name: "Strikers",
    description: "Classic Strikers club tournament: register, follow the auction, fixtures and results.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4efe6",
    theme_color: "#6e1b2a",
    icons: [{ src: "/icon.png", sizes: "any", type: "image/png", purpose: "any" }],
  };
}
