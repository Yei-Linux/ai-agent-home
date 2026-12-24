"use client";

import type { UIMessage } from "ai";

import type { Agent } from "../../../lib/api-types";
import { useAgentChat } from "../hooks/use-agent-chat";
import type { AgentStatus, CreateTransport } from "../types";
import styles from "./agent-chat.module.css";
import { MessageForm } from "./message-form";
import { MessageList } from "./message-list";

type AgentChatProps = {
  agent: Agent;
  initialMessages: UIMessage[];
  roomId: string;
  createTransport: CreateTransport;
  active: boolean;
  onStatusChange: (agentId: string, status: AgentStatus) => void;
};

export function AgentChat({ agent, active, ...chatOptions }: AgentChatProps) {
  const chat = useAgentChat({ agentId: agent.id, ...chatOptions });

  return (
    <section className={styles.chat} hidden={!active} aria-label={`Chat with ${agent.name}`}>
      <MessageList
        messages={chat.messages}
        agentName={agent.name}
        responding={chat.responding}
        failed={chat.failed}
      />
      <MessageForm agent={agent} responding={chat.responding} onSend={chat.send} />
    </section>
  );
}
