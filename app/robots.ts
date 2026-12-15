import type { MetadataRoute } from "next";
import { buildCanonicalUrl, SITE_URL } from "@/lib/site";

const AI_CRAWLERS = [
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/"],
        disallow: ["/api/", "/admin/"],
      },
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: ["/"],
        disallow: ["/api/", "/admin/"],
      })),
    ],
    sitemap: buildCanonicalUrl("/sitemap.xml"),
    host: SITE_URL,
  };
}
