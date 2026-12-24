"use client";

import type { Agent } from "../../../lib/api-types";
import { AGENT_STATUS } from "../constants";
import type { AgentStatus } from "../types";
import styles from "./agent-list.module.css";

type AgentListProps = {
  agents: Agent[];
  statuses: Record<string, AgentStatus>;
  selectedAgentId: string;
  onSelect: (agentId: string) => void;
};

export function AgentList({ agents, statuses, selectedAgentId, onSelect }: AgentListProps) {
  return (
    <ul className={styles.list}>
      {agents.map((agent) => {
        const selected = agent.id === selectedAgentId;
        return (
          <li key={agent.id}>
            <button
              type="button"
              className={selected ? `${styles.agent} ${styles.selected}` : styles.agent}
              aria-current={selected ? "true" : undefined}
              onClick={() => onSelect(agent.id)}
            >
              <span className={styles.name}>{agent.name}</span>
              <span className={styles.role}>{agent.role}</span>
              <span className={styles.status}>{statuses[agent.id] ?? AGENT_STATUS.ready}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
