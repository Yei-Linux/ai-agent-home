import { useState } from "react";

import type { Agent } from "../../../lib/api-types";

export function useSelectedAgent(agents: Agent[]) {
  const [selectedAgentId, selectAgent] = useState(agents[0]?.id ?? "");
  return { selectedAgentId, selectAgent };
}
