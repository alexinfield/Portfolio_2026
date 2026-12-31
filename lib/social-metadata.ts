import type { Metadata } from "next";
import { projectDefinitions } from "./portfolio";

// Each is a sentence already on that page, word for word.
export const introduction = "I'm Alex Infield, an industrial designer based in Brooklyn, New York.";
export const projectDescriptions: Record<string, string> = {
  "ping": "Ping is a voice messaging device that keeps families connected without smartphone distractions.",
  "molekule-go": "A portable air purifier designed for the Molekule brand.",
  "luma": "Luma is a dial designed to bring smart home controls into physical space, rather than depending on voice or phones.",
  "niche": "Niche is a furniture system for the workplace.",
  "hyphae": "The Hyphae light is a fixture concept modeled on the microscopic growth patterns of mycelium, introducing the future material to users through form.",
  "mode": "Folio is a bedside table designed for the routines of modern life.",
};

export function projectShareImage(project: (typeof projectDefinitions)[number]) {
  const width = 1200;
  return {
    url: `/assets/share/${project.slug}.webp`,
    width,
    height: 628,
    alt: project.coverAlt,
  };
}

export function socialMetadata(
  title: string,
  description: string,
  route: string,
  image: { url: string; width: number; height: number; alt: string } = projectShareImage(projectDefinitions[1]),
): Metadata {
  const absoluteImage = new URL(image.url, "https://alexinfield.com").href;
  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "Alex Infield",
      title,
      description,
      url: new URL(route === "/" ? route : route.replace(/\/+$/, "") + "/", "https://alexinfield.com").href,
      images: [{ ...image, url: absoluteImage }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteImage],
    },
  };
}
