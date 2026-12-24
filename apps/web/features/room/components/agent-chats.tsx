"use client";

import type { UIMessage } from "ai";

import type { Agent } from "../../../lib/api-types";
import { createAgentTransport } from "../api";
import type { AgentStatus, CreateTransport } from "../types";
import { AgentChat } from "./agent-chat";

type AgentChatsProps = {
  roomId: string;
  agents: Agent[];
  initialMessages: Record<string, UIMessage[]>;
  selectedAgentId: string;
  createTransport?: CreateTransport;
  onStatusChange: (agentId: string, status: AgentStatus) => void;
};

export function AgentChats({
  agents,
  initialMessages,
  selectedAgentId,
  createTransport = createAgentTransport,
  ...chatOptions
}: AgentChatsProps) {
  return (
    <div>
      {agents.map((agent) => (
        <AgentChat
          key={agent.id}
          agent={agent}
          initialMessages={initialMessages[agent.id] ?? []}
          active={agent.id === selectedAgentId}
          createTransport={createTransport}
          {...chatOptions}
        />
      ))}
    </div>
  );
}
