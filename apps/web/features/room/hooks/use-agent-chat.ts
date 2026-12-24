import { useChat } from "@ai-sdk/react";
import type { UIMessage } from "ai";
import { useEffect, useState } from "react";

import { failOnAbort, statusFromChat } from "../helpers";
import { AGENT_STATUS } from "../constants";
import type { AgentStatus, CreateTransport } from "../types";

type UseAgentChatOptions = {
  agentId: string;
  roomId: string;
  initialMessages: UIMessage[];
  createTransport: CreateTransport;
  onStatusChange: (agentId: string, status: AgentStatus) => void;
};

export function useAgentChat(options: UseAgentChatOptions) {
  const { agentId, roomId, initialMessages, createTransport, onStatusChange } = options;
  const [transport] = useState(() => failOnAbort(createTransport(roomId, agentId)));
  const { messages, sendMessage, status, error } = useChat({
    id: agentId,
    messages: initialMessages,
    transport,
  });
  const agentStatus = statusFromChat(status);

  useEffect(() => {
    onStatusChange(agentId, agentStatus);
  }, [agentId, agentStatus, onStatusChange]);

  return {
    messages,
    responding: agentStatus === AGENT_STATUS.responding,
    failed: Boolean(error),
    send: (text: string) => void sendMessage({ text }),
  };
}
