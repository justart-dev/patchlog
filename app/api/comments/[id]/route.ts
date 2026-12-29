import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  getClientIp,
  hashClientIp,
  isAdminAuthorized,
  isAdminCommentKey,
  isValidUuid,
  toPublicComment,
  validateContent,
  verifyCommentPassword,
} from "@/lib/comment-auth";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const COMMENT_SELECT_COLUMNS =
  "id, content, created_at, updated_at, parent_comment_id, author_name, author_tag, is_admin, password_hash";

const MUTATE_WINDOW_MS = 5 * 60_000;
const MUTATE_LIMIT_PER_COMMENT = 10;
const MUTATE_LIMIT_PER_IP = 20;

function checkMutateRateLimit(request: Request, commentId: string) {
  const ipHash = hashClientIp(getClientIp(request));
  const perComment = rateLimit(
    `comment-mutate:${ipHash}:${commentId}`,
    MUTATE_LIMIT_PER_COMMENT,
    MUTATE_WINDOW_MS
  );
  if (!perComment.ok) return perComment;
  return rateLimit(
    `comment-mutate-ip:${ipHash}`,
    MUTATE_LIMIT_PER_IP,
    MUTATE_WINDOW_MS
  );
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await Promise.resolve(params);
    if (!isValidUuid(id)) {
      return NextResponse.json(
        { success: false, error: "유효하지 않은 댓글 ID입니다." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      content?: unknown;
      password?: unknown;
    } | null;

    if (!body) {
      return NextResponse.json(
        { success: false, error: "잘못된 요청 형식입니다." },
        { status: 400 }
      );
    }

    const contentResult = validateContent(body.content);
    if (!contentResult.ok) {
      return NextResponse.json(
        { success: false, error: contentResult.error },
        { status: 400 }
      );
    }

    const isAdminByHeader = isAdminAuthorized(request);
    if (!isAdminByHeader) {
      const limit = checkMutateRateLimit(request, id);
      if (!limit.ok) {
        return NextResponse.json(
          {
            success: false,
            error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
          },
          { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
        );
      }
    }

    const password = typeof body.password === "string" ? body.password : "";
    if (!isAdminByHeader && !password) {
      return NextResponse.json(
        { success: false, error: "비밀번호를 입력해 주세요." },
        { status: 400 }
      );
    }

    const { data: comment, error: fetchError } = await supabaseAdmin
      .from("comments")
      .select("id, password_hash, is_admin, is_deleted")
      .eq("id", id)
      .eq("is_deleted", false)
      .maybeSingle();

    if (fetchError || !comment) {
      return NextResponse.json(
        { success: false, error: "댓글을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const canEditAsAdmin =
      isAdminByHeader || (comment.is_admin && isAdminCommentKey(password));
    const canEditWithPassword = verifyCommentPassword(
      password,
      comment.password_hash
    );

    if (!canEditAsAdmin && !canEditWithPassword) {
      return NextResponse.json(
        { success: false, error: "비밀번호가 일치하지 않습니다." },
        { status: 403 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("comments")
      .update({
        content: contentResult.value,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select(COMMENT_SELECT_COLUMNS)
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true, data: toPublicComment(data) });
  } catch (error) {
    console.error("Error updating comment:", error);
    return NextResponse.json(
      { success: false, error: "댓글 수정 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await Promise.resolve(params);
    if (!isValidUuid(id)) {
      return NextResponse.json(
        { success: false, error: "유효하지 않은 댓글 ID입니다." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      password?: unknown;
    };

    const isAdminByHeader = isAdminAuthorized(request);
    if (!isAdminByHeader) {
      const limit = checkMutateRateLimit(request, id);
      if (!limit.ok) {
        return NextResponse.json(
          {
            success: false,
            error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
          },
          { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
        );
      }
    }

    const password =
      typeof body?.password === "string"
        ? body.password
        : request.headers.get("x-comment-password") || "";

    if (!isAdminByHeader && !password) {
      return NextResponse.json(
        { success: false, error: "비밀번호를 입력해 주세요." },
        { status: 400 }
      );
    }

    const { data: comment, error: fetchError } = await supabaseAdmin
      .from("comments")
      .select("id, password_hash, is_admin, is_deleted")
      .eq("id", id)
      .eq("is_deleted", false)
      .maybeSingle();

    if (fetchError || !comment) {
      return NextResponse.json(
        { success: false, error: "댓글을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // Admin comment key can delete any comment (including spam moderation from the browser UI)
    const canDeleteAsAdmin = isAdminByHeader || isAdminCommentKey(password);
    const canDeleteWithPassword = verifyCommentPassword(
      password,
      comment.password_hash
    );

    if (!canDeleteAsAdmin && !canDeleteWithPassword) {
      return NextResponse.json(
        { success: false, error: "비밀번호가 일치하지 않습니다." },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("comments")
      .update({
        is_deleted: true,
        updated_at: now,
      })
      .or(`id.eq.${id},parent_comment_id.eq.${id}`);

    if (error) {
      throw error;
    }

    revalidateTag("comments-summary", "max");
    revalidatePath("/patch");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting comment:", error);
    return NextResponse.json(
      { success: false, error: "댓글 삭제 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
