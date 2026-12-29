import { PatchCollectionStructuredData } from "../components/StructuredData";
import PatchPageClient from "./PatchPageClient";
import { getLatestMarvelVideo } from "@/lib/marvel-latest-video";
import { getPatches } from "@/lib/patches";
import { getCommentCountsByPatchIds, getRecentComments } from "@/lib/community";

export const revalidate = 1800;

export default async function PatchPage() {
  const [rawPatchLogs, latestVideo, recentComments] = await Promise.all([
    getPatches(20),
    getLatestMarvelVideo().catch(() => null),
    getRecentComments(5).catch(() => []),
  ]);

  const commentCounts = await getCommentCountsByPatchIds(
    rawPatchLogs.map((patch) => patch.id)
  ).catch(() => ({} as Record<string, number>));

  const patchLogs = rawPatchLogs.map((patch) => ({
    ...patch,
    comment_count: commentCounts[patch.id] ?? 0,
  }));

  return (
    <>
      <PatchCollectionStructuredData patches={patchLogs} />
      <PatchPageClient
        patchLogs={patchLogs}
        latestVideo={latestVideo}
        recentComments={recentComments}
        recentPatches={patchLogs.map((patch) => ({
          id: patch.id,
          title: patch.title,
          publishedAt: patch.published_at,
        }))}
      />
    </>
  );
}
