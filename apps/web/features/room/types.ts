import type { ChatTransport, UIMessage } from "ai";

import type { Agent, Room } from "../../lib/api-types";
import type { AGENT_STATUS } from "./constants";

export type AgentStatus = (typeof AGENT_STATUS)[keyof typeof AGENT_STATUS];

export type CreateTransport = (roomId: string, agentId: string) => ChatTransport<UIMessage>;

export type LoadedRoom =
  | { status: "ready"; room: Room; agents: Agent[]; messages: Record<string, UIMessage[]> }
  | { status: "empty" }
  | { status: "unavailable" };
