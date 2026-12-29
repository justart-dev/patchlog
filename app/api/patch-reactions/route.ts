import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getClientIp, hashClientIp, isValidUuid } from "@/lib/comment-auth";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const VALID_REACTIONS = ["good", "ok", "bad"] as const;
type ReactionType = (typeof VALID_REACTIONS)[number];

function isValidReaction(value: unknown): value is ReactionType {
  return (
    typeof value === "string" &&
    (VALID_REACTIONS as readonly string[]).includes(value)
  );
}

async function getReactionSummary(patchLogId: string, voterHash: string) {
  const { data, error } = await supabaseAdmin
    .from("patch_reactions")
    .select("reaction, voter_hash")
    .eq("patch_log_id", patchLogId);

  if (error) {
    throw error;
  }

  const counts: Record<ReactionType, number> = { good: 0, ok: 0, bad: 0 };
  let myReaction: ReactionType | null = null;

  for (const row of data ?? []) {
    if (isValidReaction(row.reaction)) {
      counts[row.reaction] += 1;
      if (row.voter_hash === voterHash) {
        myReaction = row.reaction;
      }
    }
  }

  const total = counts.good + counts.ok + counts.bad;
  return { counts, total, myReaction };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const patchLogId = searchParams.get("patch_log_id");

    if (!isValidUuid(patchLogId)) {
      return NextResponse.json(
        { success: false, error: "유효한 patch_log_id가 필요합니다." },
        { status: 400 }
      );
    }

    const voterHash = hashClientIp(getClientIp(request));
    const summary = await getReactionSummary(patchLogId, voterHash);

    return NextResponse.json({ success: true, ...summary });
  } catch (error) {
    console.error("Error fetching patch reactions:", error);
    return NextResponse.json(
      { success: false, error: "투표 정보를 불러오지 못했습니다." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      patch_log_id?: unknown;
      reaction?: unknown;
    } | null;

    if (!body || !isValidUuid(body.patch_log_id) || !isValidReaction(body.reaction)) {
      return NextResponse.json(
        { success: false, error: "잘못된 요청입니다." },
        { status: 400 }
      );
    }

    const voterHash = hashClientIp(getClientIp(request));
    const rl = rateLimit(`patch-reaction:${voterHash}`, 30, 60_000);
    if (!rl.ok) {
      return NextResponse.json(
        { success: false, error: "잠시 후 다시 시도해 주세요." },
        { status: 429 }
      );
    }

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("patch_reactions")
      .select("id, reaction")
      .eq("patch_log_id", body.patch_log_id)
      .eq("voter_hash", voterHash)
      .maybeSingle();

    if (fetchError) {
      throw fetchError;
    }

    if (existing && existing.reaction === body.reaction) {
      // 같은 항목을 다시 누르면 투표 취소
      const { error: deleteError } = await supabaseAdmin
        .from("patch_reactions")
        .delete()
        .eq("id", existing.id);
      if (deleteError) throw deleteError;
    } else if (existing) {
      const { error: updateError } = await supabaseAdmin
        .from("patch_reactions")
        .update({
          reaction: body.reaction,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabaseAdmin
        .from("patch_reactions")
        .insert({
          patch_log_id: body.patch_log_id,
          voter_hash: voterHash,
          reaction: body.reaction,
        });
      if (insertError) throw insertError;
    }

    revalidateTag("patch-engagement", "max");
    revalidatePath("/patch");

    const summary = await getReactionSummary(body.patch_log_id, voterHash);
    return NextResponse.json({ success: true, ...summary });
  } catch (error) {
    console.error("Error updating patch reaction:", error);
    return NextResponse.json(
      { success: false, error: "투표를 저장하지 못했습니다." },
      { status: 500 }
    );
  }
}
