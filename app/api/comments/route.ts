import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  deriveAuthorTag,
  getClientIp,
  hashClientIp,
  hashCommentPassword,
  isAdminAuthorized,
  isAdminCommentKey,
  isValidUuid,
  toPublicComment,
  validateContent,
  validateNickname,
  validatePassword,
} from "@/lib/comment-auth";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const COMMENT_SELECT_COLUMNS =
  "id, content, created_at, updated_at, parent_comment_id, author_name, author_tag, is_admin, password_hash";

const COOLDOWN_MS = 10_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_COMMENTS_PER_WINDOW = 10;
const DUPLICATE_WINDOW_MS = 60_000;
const RESERVED_NICK_PROBE_LIMIT = 10;
const RESERVED_NICK_PROBE_WINDOW_MS = 10 * 60 * 1000;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const patchLogId = searchParams.get("patch_log_id");
    const rawLimit = parseInt(searchParams.get("limit") || "100", 10);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(rawLimit, 1), 200)
      : 100;

    if (!isValidUuid(patchLogId)) {
      return NextResponse.json(
        { success: false, error: "유효한 patch_log_id가 필요합니다." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("comments")
      .select(COMMENT_SELECT_COLUMNS)
      .eq("patch_log_id", patchLogId)
      .eq("is_deleted", false)
      .order("created_at", { ascending: true })
      .limit(limit);

    if (error) {
      throw error;
    }

    const rows = (data ?? []).map((row) => toPublicComment(row));

    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error("Error fetching comments:", error);
    return NextResponse.json(
      { success: false, error: "댓글을 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      patch_log_id?: unknown;
      author_name?: unknown;
      password?: unknown;
      content?: unknown;
      parent_comment_id?: unknown;
      website?: unknown;
    } | null;

    if (!body) {
      return NextResponse.json(
        { success: false, error: "잘못된 요청 형식입니다." },
        { status: 400 }
      );
    }

    // Honeypot trap for simple automated bots
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json(
        { success: false, error: "잘못된 요청입니다." },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(request);
    const ipHash = hashClientIp(clientIp);

    const isAdminByHeader = isAdminAuthorized(request);
    const isAdminByKey = isAdminCommentKey(body.password);
    const isAdmin = isAdminByHeader || isAdminByKey;

    if (!isValidUuid(body.patch_log_id)) {
      return NextResponse.json(
        { success: false, error: "유효한 패치노트 ID가 필요합니다." },
        { status: 400 }
      );
    }

    const nicknameResult = validateNickname(
      body.author_name ?? (isAdmin ? "Patchlog" : ""),
      isAdmin
    );
    if (!nicknameResult.ok) {
      // Rate-limit repeated reserved-nickname attempts to prevent probing ADMIN_COMMENT_KEY
      if (nicknameResult.code === "RESERVED") {
        const probeLimit = rateLimit(
          `reserved-nick:${ipHash}`,
          RESERVED_NICK_PROBE_LIMIT,
          RESERVED_NICK_PROBE_WINDOW_MS
        );
        if (!probeLimit.ok) {
          return NextResponse.json(
            {
              success: false,
              error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
            },
            { status: 429, headers: { "Retry-After": String(probeLimit.retryAfter) } }
          );
        }
      }
      return NextResponse.json(
        { success: false, error: nicknameResult.error },
        { status: 400 }
      );
    }

    let passwordHash: string | null = null;
    if (!isAdmin) {
      const passwordResult = validatePassword(body.password);
      if (!passwordResult.ok) {
        return NextResponse.json(
          { success: false, error: passwordResult.error },
          { status: 400 }
        );
      }
      passwordHash = hashCommentPassword(passwordResult.value);
    }

    const contentResult = validateContent(body.content);
    if (!contentResult.ok) {
      return NextResponse.json(
        { success: false, error: contentResult.error },
        { status: 400 }
      );
    }

    let parentCommentId: string | null = null;
    if (
      body.parent_comment_id !== undefined &&
      body.parent_comment_id !== null &&
      body.parent_comment_id !== ""
    ) {
      if (!isValidUuid(body.parent_comment_id)) {
        return NextResponse.json(
          { success: false, error: "유효하지 않은 답글 대상입니다." },
          { status: 400 }
        );
      }
      const { data: parentRow, error: parentError } = await supabaseAdmin
        .from("comments")
        .select("id, patch_log_id, parent_comment_id, is_deleted")
        .eq("id", body.parent_comment_id)
        .maybeSingle();

      if (
        parentError ||
        !parentRow ||
        parentRow.is_deleted ||
        parentRow.patch_log_id !== body.patch_log_id
      ) {
        return NextResponse.json(
          { success: false, error: "답글을 달 원본 댓글을 찾을 수 없습니다." },
          { status: 404 }
        );
      }

      if (parentRow.parent_comment_id) {
        return NextResponse.json(
          { success: false, error: "답글에는 다시 답글을 달 수 없습니다." },
          { status: 400 }
        );
      }

      parentCommentId = parentRow.id;
    }

    // Verify target patch exists
    const { data: patchRow } = await supabaseAdmin
      .from("steam_patch_logs")
      .select("id")
      .eq("id", body.patch_log_id)
      .maybeSingle();

    if (!patchRow) {
      return NextResponse.json(
        { success: false, error: "존재하지 않는 패치노트입니다." },
        { status: 404 }
      );
    }

    const authorTag = isAdmin ? null : deriveAuthorTag(clientIp);

    if (!isAdmin) {
      const windowStartIso = new Date(Date.now() - WINDOW_MS).toISOString();
      const { data: recentComments, error: rateError } = await supabaseAdmin
        .from("comments")
        .select("id, patch_log_id, content, created_at")
        .eq("ip_hash", ipHash)
        .gte("created_at", windowStartIso)
        .order("created_at", { ascending: false })
        .limit(MAX_COMMENTS_PER_WINDOW);

      if (rateError) {
        throw rateError;
      }

      const now = Date.now();
      const recent = recentComments ?? [];

      if (recent.length > 0) {
        const latestMs = new Date(recent[0].created_at).getTime();
        if (now - latestMs < COOLDOWN_MS) {
          return NextResponse.json(
            {
              success: false,
              error:
                "잠시 후 다시 작성해 주세요. (댓글 작성은 10초 간격으로 가능합니다.)",
            },
            { status: 429 }
          );
        }
      }

      if (recent.length >= MAX_COMMENTS_PER_WINDOW) {
        return NextResponse.json(
          {
            success: false,
            error:
              "단시간에 너무 많은 댓글을 작성했습니다. 잠시 후 다시 시도해 주세요.",
          },
          { status: 429 }
        );
      }

      const isDuplicate = recent.some(
        (item) =>
          item.patch_log_id === body.patch_log_id &&
          item.content === contentResult.value &&
          now - new Date(item.created_at).getTime() < DUPLICATE_WINDOW_MS
      );

      if (isDuplicate) {
        return NextResponse.json(
          { success: false, error: "동일한 댓글이 이미 등록되었습니다." },
          { status: 409 }
        );
      }
    }

    const { data, error } = await supabaseAdmin
      .from("comments")
      .insert({
        patch_log_id: body.patch_log_id,
        user_id: null,
        author_name: nicknameResult.value,
        author_tag: authorTag,
        password_hash: passwordHash,
        ip_hash: isAdmin ? null : ipHash,
        is_admin: isAdmin,
        content: contentResult.value,
        parent_comment_id: parentCommentId,
      })
      .select(COMMENT_SELECT_COLUMNS)
      .single();

    if (error) {
      throw error;
    }

    revalidateTag("patch-engagement", "max");
    revalidatePath("/patch");

    return NextResponse.json(
      { success: true, data: toPublicComment(data) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating comment:", error);
    return NextResponse.json(
      { success: false, error: "댓글 등록 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
