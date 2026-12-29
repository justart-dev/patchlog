import { PatchCollectionStructuredData } from "../components/StructuredData";
import PatchPageClient from "./PatchPageClient";
import { getLatestMarvelVideo } from "@/lib/marvel-latest-video";
import { getPatches } from "@/lib/patches";
import { getPatchEngagementCountsByIds } from "@/lib/comment-counts";

export const revalidate = 1800;

export default async function PatchPage() {
  const [rawPatchLogs, latestVideo] = await Promise.all([
    getPatches(20),
    getLatestMarvelVideo().catch(() => null),
  ]);

  const engagement = await getPatchEngagementCountsByIds(
    rawPatchLogs.map((patch) => patch.id)
  ).catch(() => ({ comments: {} as Record<string, number>, reactions: {} as Record<string, number> }));

  const patchLogs = rawPatchLogs.map((patch) => ({
    ...patch,
    comment_count: engagement.comments[patch.id] ?? 0,
    reaction_count: engagement.reactions[patch.id] ?? 0,
  }));

  return (
    <>
      <PatchCollectionStructuredData patches={patchLogs} />
      <PatchPageClient
        patchLogs={patchLogs}
        latestVideo={latestVideo}
        recentPatches={patchLogs.map((patch) => ({
          id: patch.id,
          title: patch.title,
          publishedAt: patch.published_at,
        }))}
      />
    </>
  );
}
