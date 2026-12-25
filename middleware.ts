import { NextRequest, NextResponse } from "next/server";

function wantsMarkdown(req: Request): boolean {
  const method = (req as unknown as { method?: string }).method || "GET";
  if (method !== "GET" && method !== "HEAD") return false;
  const accept = req.headers.get("accept");
  if (!accept) return false;
  const mdMatch = accept.match(/text\/markdown(?:\s*;\s*q=([0-9.]+))?/i);
  if (!mdMatch) return false;
  const mdQ = mdMatch[1] ? parseFloat(mdMatch[1]!) : 1;
  if (Number.isNaN(mdQ) || mdQ === 0) return false;
  const htmlMatch = accept.match(/text\/html(?:\s*;\s*q=([0-9.]+))?/i);
  if (!htmlMatch) return true;
  const htmlQ = htmlMatch[1] ? parseFloat(htmlMatch[1]!) : 1;
  if (Number.isNaN(htmlQ)) return true;
  return mdQ >= htmlQ;
}

const STATIC_PUBLIC_FILES = new Set([
  "/manifest.json",
  "/offline.html",
  "/sw.js",
  "/sitemap.xml",
  "/robots.txt",
  "/llms.txt",
  "/llms-full.txt",
  "/feed.xml",
  "/favicon.ico",
]);

export default function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  if (
    pathname.startsWith("/api/") ||
    STATIC_PUBLIC_FILES.has(pathname)
  ) {
    return NextResponse.next();
  }

  if (wantsMarkdown(req as unknown as Request)) {
    const url = req.nextUrl.clone();
    url.pathname = "/api/markdown";
    url.searchParams.set("path", pathname);
    const headers = new Headers(req.headers);
    headers.set("x-markdown-path", pathname);
    return NextResponse.rewrite(url, { request: { headers } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
