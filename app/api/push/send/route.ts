import { NextResponse } from "next/server";
import { isAdminAuthorized } from "@/lib/comment-auth";
import { sendPushToAll } from "@/lib/web-push";

export async function POST(request: Request) {
  if (!isAdminAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const title =
    typeof body?.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 80)
      : "새 패치가 올라왔어요";
  const message =
    typeof body?.body === "string" && body.body.trim()
      ? body.body.trim().slice(0, 180)
      : "패치로그에 새 패치노트가 등록됐어요.";
  const url =
    typeof body?.url === "string" && body.url.startsWith("/")
      ? body.url
      : "/patch";

  try {
    const result = await sendPushToAll({
      title,
      body: message,
      url,
      tag: "patchlog-test",
    });
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error(
      "Push send failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return NextResponse.json(
      { error: "Failed to send push notification" },
      { status: 500 }
    );
  }
}
