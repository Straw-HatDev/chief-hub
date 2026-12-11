import { LeaderboardDashboard } from "@/components/LeaderboardDashboard";
import { listUpdates } from "@/db/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { updates, storageMode } = await listUpdates();

  return (
    <LeaderboardDashboard
      initialUpdates={updates}
      initialStorageMode={storageMode}
    />
  );
}
