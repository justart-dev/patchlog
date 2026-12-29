import "server-only";

import { unstable_cache } from "next/cache";
import { supabaseAdmin } from "./supabase-admin";

export const PATCH_ENGAGEMENT_TAG = "patch-engagement";

export interface PatchEngagementCounts {
  comments: Record<string, number>;
  reactions: Record<string, number>;
}

export async function getPatchEngagementCountsByIds(
  patchIds: string[]
): Promise<PatchEngagementCounts> {
  const uniqueIds = Array.from(new Set(patchIds.filter(Boolean))).sort();
  if (uniqueIds.length === 0) return { comments: {}, reactions: {} };

  return unstable_cache(
    async () => {
      const [commentRes, reactionRes] = await Promise.all([
        supabaseAdmin
          .from("comments")
          .select("patch_log_id")
          .eq("is_deleted", false)
          .in("patch_log_id", uniqueIds),
        supabaseAdmin
          .from("patch_reactions")
          .select("patch_log_id")
          .in("patch_log_id", uniqueIds),
      ]);

      const comments: Record<string, number> = {};
      if (commentRes.error) {
        console.error("Failed to fetch comment counts:", commentRes.error.message);
      } else {
        for (const row of commentRes.data ?? []) {
          const key = row.patch_log_id as string;
          if (!key) continue;
          comments[key] = (comments[key] ?? 0) + 1;
        }
      }

      const reactions: Record<string, number> = {};
      if (reactionRes.error) {
        console.error("Failed to fetch reaction counts:", reactionRes.error.message);
      } else {
        for (const row of reactionRes.data ?? []) {
          const key = row.patch_log_id as string;
          if (!key) continue;
          reactions[key] = (reactions[key] ?? 0) + 1;
        }
      }

      return { comments, reactions };
    },
    ["patch-engagement-counts", uniqueIds.join(",")],
    { revalidate: 60, tags: [PATCH_ENGAGEMENT_TAG] }
  )();
}
