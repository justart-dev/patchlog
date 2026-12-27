import { PatchCollectionStructuredData } from "../components/StructuredData";
import PatchPageClient from "./PatchPageClient";
import ShareModal from "../components/ShareModal";
import { getLatestMarvelVideo, type LatestVideo } from "@/lib/marvel-latest-video";
import { getPatches } from "@/lib/patches";

export const revalidate = 1800;

export default async function PatchPage() {
  const [recentPatches, latestVideo] = await Promise.all([
    getPatches(40),
    getLatestMarvelVideo().catch(() => null),
  ]);
  const patchLogs = recentPatches.slice(0, 20);

  return (
    <>
      <PatchCollectionStructuredData patches={patchLogs} />
      <PatchPageClient
        patchLogs={patchLogs}
        latestVideo={latestVideo}
        recentPatches={recentPatches.map((patch) => ({
          id: patch.id,
          title: patch.title,
          publishedAt: patch.published_at,
        }))}
      />
      <ShareModal />
    </>
  );
}
