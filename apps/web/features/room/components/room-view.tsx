import type { UIMessage } from "ai";

import type { Agent, Room } from "../../../lib/api-types";
import { NO_AGENTS_TEXT } from "../constants";
import type { CreateTransport } from "../types";
import { AgentWorkspace } from "./agent-workspace";
import styles from "./room-view.module.css";

type RoomViewProps = {
  room: Room;
  agents: Agent[];
  initialMessages: Record<string, UIMessage[]>;
  createTransport?: CreateTransport;
};

export function RoomView({ room, agents, initialMessages, createTransport }: RoomViewProps) {
  const hasAgents = agents.length > 0;

  return (
    <main className={styles.room}>
      <h1 className={styles.title}>{room.name}</h1>
      {hasAgents ? (
        <AgentWorkspace
          roomId={room.id}
          agents={agents}
          initialMessages={initialMessages}
          createTransport={createTransport}
        />
      ) : (
        <p>{NO_AGENTS_TEXT}</p>
      )}
    </main>
  );
}
