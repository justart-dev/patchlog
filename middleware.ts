import { NextFetchEvent, NextRequest, NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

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

const clerkPublicRoute = createRouteMatcher([
  "/",
  "/patch(.*)",
  "/tier-list(.*)",
  "/hero(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api(.*)",
  "/_next(.*)",
  "/(assets|images|icons|favicon.ico)(/.*)?",
  "/manifest.json",
  "/offline.html",
  "/sw.js",
  "/sitemap.xml",
  "/robots.txt",
  "/llms.txt",
  "/llms-full.txt",
  "/feed.xml",
]);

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

function isPublicContentPage(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/patch" ||
    pathname.startsWith("/patch/") ||
    pathname === "/tier-list" ||
    pathname.startsWith("/tier-list/") ||
    pathname === "/hero" ||
    pathname.startsWith("/hero/")
  );
}

const handleClerk = clerkMiddleware(async (auth, req) => {
  if (!clerkPublicRoute(req)) {
    await auth.protect();
  }
});

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  const pathname = req.nextUrl.pathname;

  if (
    pathname.startsWith("/api/markdown") ||
    pathname.startsWith("/api/og") ||
    STATIC_PUBLIC_FILES.has(pathname)
  ) {
    return NextResponse.next();
  }

  const isPublicPage = isPublicContentPage(pathname);

  if (wantsMarkdown(req as unknown as Request)) {
    const shouldRewriteMarkdown = isPublicPage || !clerkPublicRoute(req);
    if (shouldRewriteMarkdown) {
      const url = req.nextUrl.clone();
      url.pathname = "/api/markdown";
      url.searchParams.set("path", pathname);
      const headers = new Headers(req.headers);
      headers.set("x-markdown-path", pathname);
      return NextResponse.rewrite(url, { request: { headers } });
    }
  }

  // 공개 정적/ISR 콘텐츠 페이지는 Clerk 서버 핸드셰이크(dev-browser 307 리다이렉트)를
  // 우회해 검색엔진·AI 크롤러(Googlebot, GPTBot, PerplexityBot 등)에 즉시 200 HTML을 반환한다.
  // 클라이언트 로그인 UI와 /api/comments 인증은 각각 ClerkProvider와 아래 handleClerk가 처리한다.
  if (isPublicPage) {
    return NextResponse.next();
  }

  return handleClerk(req, event);
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
