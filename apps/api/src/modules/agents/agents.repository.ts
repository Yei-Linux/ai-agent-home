import { and, asc, eq } from "drizzle-orm";

import type { Database } from "../../db/client";
import { agents } from "../../db/schema";
import type { Agent, AgentSummary } from "./agents.types";

export interface AgentRepository {
  listByRoom(roomId: string): Promise<AgentSummary[]>;
  findInRoom(roomId: string, agentId: string): Promise<Agent | null>;
}

const SUMMARY_COLUMNS = { id: agents.id, name: agents.name, role: agents.role };

export class PostgresAgentRepository implements AgentRepository {
  constructor(private readonly db: Database) {}

  async listByRoom(roomId: string): Promise<AgentSummary[]> {
    return this.db
      .select(SUMMARY_COLUMNS)
      .from(agents)
      .where(eq(agents.roomId, roomId))
      .orderBy(asc(agents.position), asc(agents.id));
  }

  async findInRoom(roomId: string, agentId: string): Promise<Agent | null> {
    const [row] = await this.db
      .select()
      .from(agents)
      .where(and(eq(agents.roomId, roomId), eq(agents.id, agentId)))
      .limit(1);
    return row ? toAgent(row) : null;
  }
}

function toAgent(row: typeof agents.$inferSelect): Agent {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    instructions: row.instructions,
    model: { provider: row.modelProvider, name: row.modelName },
  };
}
