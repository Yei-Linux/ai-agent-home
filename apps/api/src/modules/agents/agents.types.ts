import type { MODEL_PROVIDERS } from "./agents.constants";

export interface AgentSummary {
  id: string;
  name: string;
  role: string;
}

export type AgentDto = AgentSummary;

export interface Agent extends AgentSummary {
  instructions: string;
  model: { provider: string; name: string };
}

export interface AgentDefinition {
  key: string;
  position: number;
  name: string;
  role: string;
  instructions: string;
  model: { provider: (typeof MODEL_PROVIDERS)[number]; name: string };
}

export interface RoomDefinition {
  key: string;
  name: string;
  agents: AgentDefinition[];
}
