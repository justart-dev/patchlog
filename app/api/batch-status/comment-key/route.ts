import { NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/comment-auth";

export const runtime = "nodejs";

// 운영 진단용: ADMIN_COMMENT_KEY가 서버에 설정되어 있는지만 알려준다 (값은 절대 노출하지 않음).
// CRON_SECRET 인증이 필요하다.
export async function GET(request: Request) {
  if (!isAdminAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = process.env.ADMIN_COMMENT_KEY;
  const trimmed = raw?.trim() ?? "";

  return NextResponse.json({
    configured: Boolean(raw),
    length: trimmed.length,
    hasSurroundingWhitespace: Boolean(raw) && raw !== trimmed,
    meetsMinLength: trimmed.length >= 8,
  });
}
