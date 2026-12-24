import { resolveApiUrl } from "../scripts/api-url";
import {
  API_ERROR_STATUS,
  API_ERROR_UNEXPECTED_SHAPE,
  API_ERROR_UNREACHABLE,
  API_OK_STATUS,
  API_TIMEOUT_MS,
} from "./api-constants";
import { ApiRequestError } from "./api-errors";
import { agentsPath, messagesPath, ROOMS_PATH } from "./api-paths";
import { parseAgent, parseMessage, parseRoom, readItems } from "./api-parsers";
import type { Agent, Room, RoomReader, StoredMessage } from "./api-types";

export class ApiClient implements RoomReader {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: typeof fetch = fetch,
    private readonly timeoutMs: number = API_TIMEOUT_MS,
  ) {}

  listRooms(): Promise<Room[]> {
    return this.getItems(ROOMS_PATH, parseRoom);
  }

  listAgents(roomId: string): Promise<Agent[]> {
    return this.getItems(agentsPath(roomId), parseAgent);
  }

  listMessages(roomId: string, agentId: string): Promise<StoredMessage[]> {
    return this.getItems(messagesPath(roomId, agentId), parseMessage);
  }

  private async getItems<T>(path: string, parse: (item: unknown) => T | undefined): Promise<T[]> {
    const response = await this.get(path);
    const items = await readItems(response);
    return items.map((item) => this.parseOrFail(parse, item));
  }

  private parseOrFail<T>(parse: (item: unknown) => T | undefined, item: unknown): T {
    const parsed = parse(item);
    if (parsed === undefined) {
      throw new ApiRequestError(API_ERROR_UNEXPECTED_SHAPE);
    }
    return parsed;
  }

  private async get(path: string): Promise<Response> {
    const response = await this.send(path);
    if (response.status !== API_OK_STATUS) {
      throw new ApiRequestError(`${API_ERROR_STATUS} ${response.status}`);
    }
    return response;
  }

  private async send(path: string): Promise<Response> {
    try {
      return await this.fetchFn(`${this.baseUrl}${path}`, {
        cache: "no-store",
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch {
      throw new ApiRequestError(API_ERROR_UNREACHABLE);
    }
  }
}

export function getApiClient(): ApiClient {
  return new ApiClient(resolveApiUrl(process.env));
}
