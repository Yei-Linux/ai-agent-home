import { loadRoom, RoomNotice, RoomView } from "../../features/room";
import { getApiClient } from "../../lib/api-client";

export const dynamic = "force-dynamic";

export default async function RoomPage() {
  const loaded = await loadRoom(getApiClient());

  if (loaded.status !== "ready") {
    return <RoomNotice kind={loaded.status} />;
  }
  return <RoomView room={loaded.room} agents={loaded.agents} initialMessages={loaded.messages} />;
}
