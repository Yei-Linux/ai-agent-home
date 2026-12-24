export type Room = { id: string; name: string };

export type Agent = { id: string; name: string; role: string };

export type StoredMessage = {
  id: string;
  role: "user" | "assistant";
  parts: { type: "text"; text: string }[];
};

export type RoomReader = {
  listRooms(): Promise<Room[]>;
  listAgents(roomId: string): Promise<Agent[]>;
  listMessages(roomId: string, agentId: string): Promise<StoredMessage[]>;
};
