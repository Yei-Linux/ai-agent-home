import type { AgentDefinition } from "../modules/agents";

export function toAgentValues(agent: AgentDefinition) {
  return {
    position: agent.position,
    name: agent.name,
    role: agent.role,
    instructions: agent.instructions,
    modelProvider: agent.model.provider,
    modelName: agent.model.name,
  };
}

export function seededMessage(roomName: string, agentCount: number): string {
  return `Seeded "${roomName}" with ${agentCount} agents.`;
}
