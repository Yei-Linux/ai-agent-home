import { DefaultChatTransport, type ChatTransport, type UIMessage } from "ai";

import { ApiRequestError } from "../../lib/api-errors";
import { messagesPath } from "../../lib/api-paths";
import type { RoomReader, StoredMessage } from "../../lib/api-types";
import type { LoadedRoom } from "./types";

export function createAgentTransport(
  roomId: string,
  agentId: string,
  fetchFn?: typeof fetch,
): ChatTransport<UIMessage> {
  return new DefaultChatTransport({
    api: messagesPath(roomId, agentId),
    fetch: fetchFn,
    prepareSendMessagesRequest: ({ messages }) => ({
      body: { message: messages[messages.length - 1] },
    }),
  });
}

async function readMessagesByAgent(
  reader: RoomReader,
  roomId: string,
  agentIds: string[],
): Promise<Record<string, StoredMessage[]>> {
  const saved = await Promise.all(agentIds.map((id) => reader.listMessages(roomId, id)));
  return Object.fromEntries(agentIds.map((id, index) => [id, saved[index] ?? []]));
}

async function readFirstRoom(reader: RoomReader): Promise<LoadedRoom> {
  const [room] = await reader.listRooms();
  if (!room) {
    return { status: "empty" };
  }
  const agents = await reader.listAgents(room.id);
  const agentIds = agents.map((agent) => agent.id);
  const messages = await readMessagesByAgent(reader, room.id, agentIds);
  return { status: "ready", room, agents, messages };
}

export async function loadRoom(reader: RoomReader): Promise<LoadedRoom> {
  try {
    return await readFirstRoom(reader);
  } catch (error) {
    if (error instanceof ApiRequestError) {
      return { status: "unavailable" };
    }
    throw error;
  }
}
