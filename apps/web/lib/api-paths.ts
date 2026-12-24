export const ROOMS_PATH = "/api/rooms";

export function agentsPath(roomId: string): string {
  return `${ROOMS_PATH}/${encodeURIComponent(roomId)}/agents`;
}

export function messagesPath(roomId: string, agentId: string): string {
  return `${agentsPath(roomId)}/${encodeURIComponent(agentId)}/messages`;
}
