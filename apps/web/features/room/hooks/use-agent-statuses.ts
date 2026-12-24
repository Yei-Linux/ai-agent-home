import { useCallback, useState } from "react";

import type { AgentStatus } from "../types";

export function useAgentStatuses() {
  const [statuses, setStatuses] = useState<Record<string, AgentStatus>>({});

  const updateStatus = useCallback((agentId: string, status: AgentStatus) => {
    setStatuses((current) =>
      current[agentId] === status ? current : { ...current, [agentId]: status },
    );
  }, []);

  return { statuses, updateStatus };
}
