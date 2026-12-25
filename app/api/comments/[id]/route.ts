import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  isAdminAuthorized,
  isValidUuid,
  toPublicComment,
  validateContent,
  verifyCommentPassword,
} from "@/lib/comment-auth";

export const runtime = "nodejs";

const COMMENT_SELECT_COLUMNS =
  "id, content, created_at, updated_at, parent_comment_id, author_name, author_tag, is_admin, password_hash";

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

    const isAdmin = isAdminAuthorized(request);
    const password = typeof body.password === "string" ? body.password : "";

    if (!isAdmin && !password) {
      return NextResponse.json(
        { success: false, error: "비밀번호를 입력해 주세요." },
        { status: 400 }
      );
    }

    const { data: comment, error: fetchError } = await supabaseAdmin
      .from("comments")
      .select("id, password_hash, is_deleted")
      .eq("id", id)
      .eq("is_deleted", false)
      .maybeSingle();

    if (fetchError || !comment) {
      return NextResponse.json(
        { success: false, error: "댓글을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    if (!isAdmin && !verifyCommentPassword(password, comment.password_hash)) {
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

    const isAdmin = isAdminAuthorized(request);
    const password =
      typeof body?.password === "string"
        ? body.password
        : request.headers.get("x-comment-password") || "";

    if (!isAdmin && !password) {
      return NextResponse.json(
        { success: false, error: "비밀번호를 입력해 주세요." },
        { status: 400 }
      );
    }

    const { data: comment, error: fetchError } = await supabaseAdmin
      .from("comments")
      .select("id, password_hash, is_deleted")
      .eq("id", id)
      .eq("is_deleted", false)
      .maybeSingle();

    if (fetchError || !comment) {
      return NextResponse.json(
        { success: false, error: "댓글을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    if (!isAdmin && !verifyCommentPassword(password, comment.password_hash)) {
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

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting comment:", error);
    return NextResponse.json(
      { success: false, error: "댓글 삭제 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
