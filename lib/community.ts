import "server-only";

import { unstable_cache } from "next/cache";
import { supabaseAdmin } from "./supabase-admin";

export interface RecentCommentItem {
  id: string;
  patchLogId: string;
  patchTitle: string;
  authorName: string;
  isAdmin: boolean;
  content: string;
  createdAt: string;
}

export const COMMENTS_SUMMARY_TAG = "comments-summary";

export async function getCommentCountsByPatchIds(
  patchIds: string[]
): Promise<Record<string, number>> {
  const uniqueIds = Array.from(new Set(patchIds.filter(Boolean))).sort();
  if (uniqueIds.length === 0) return {};

  return unstable_cache(
    async () => {
      const { data, error } = await supabaseAdmin
        .from("comments")
        .select("patch_log_id")
        .eq("is_deleted", false)
        .in("patch_log_id", uniqueIds);

      if (error) {
        console.error("Failed to fetch comment counts:", error.message);
        return {};
      }

      const counts: Record<string, number> = {};
      for (const row of data ?? []) {
        const key = row.patch_log_id as string;
        if (!key) continue;
        counts[key] = (counts[key] ?? 0) + 1;
      }
      return counts;
    },
    ["patch-comment-counts", uniqueIds.join(",")],
    { revalidate: 60, tags: [COMMENTS_SUMMARY_TAG] }
  )();
}

export async function getRecentComments(
  limit = 5
): Promise<RecentCommentItem[]> {
  return unstable_cache(
    async () => {
      const { data: comments, error } = await supabaseAdmin
        .from("comments")
        .select("id, patch_log_id, author_name, is_admin, content, created_at")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error || !comments || comments.length === 0) {
        if (error) console.error("Failed to fetch recent comments:", error.message);
        return [];
      }

      const patchIds = Array.from(
        new Set(comments.map((c) => c.patch_log_id as string).filter(Boolean))
      );
      const { data: patches } = await supabaseAdmin
        .from("steam_patch_logs")
        .select("id, title")
        .in("id", patchIds);

      const titleMap = new Map<string, string>();
      for (const patch of patches ?? []) {
        titleMap.set(patch.id as string, (patch.title as string) || "패치노트");
      }

      return comments.map((c) => ({
        id: c.id as string,
        patchLogId: c.patch_log_id as string,
        patchTitle: titleMap.get(c.patch_log_id as string) || "패치노트",
        authorName: (c.author_name as string) || "익명",
        isAdmin: Boolean(c.is_admin),
        content: (c.content as string) || "",
        createdAt: c.created_at as string,
      }));
    },
    ["recent-comments", String(limit)],
    { revalidate: 60, tags: [COMMENTS_SUMMARY_TAG] }
  )();
}
