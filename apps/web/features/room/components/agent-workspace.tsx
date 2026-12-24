"use client";

import { useAgentStatuses } from "../hooks/use-agent-statuses";
import { useSelectedAgent } from "../hooks/use-selected-agent";
import styles from "./agent-workspace.module.css";
import { AgentChats } from "./agent-chats";
import { AgentRoster } from "./agent-roster";

type AgentWorkspaceProps = Omit<
  Parameters<typeof AgentChats>[0],
  "selectedAgentId" | "onStatusChange"
>;

export function AgentWorkspace({ agents, ...chatOptions }: AgentWorkspaceProps) {
  const { statuses, updateStatus } = useAgentStatuses();
  const { selectedAgentId, selectAgent } = useSelectedAgent(agents);

  return (
    <div className={styles.layout}>
      <AgentRoster
        agents={agents}
        statuses={statuses}
        selectedAgentId={selectedAgentId}
        onSelect={selectAgent}
      />
      <AgentChats
        agents={agents}
        selectedAgentId={selectedAgentId}
        onStatusChange={updateStatus}
        {...chatOptions}
      />
    </div>
  );
}
