# API conventions

Read this when adding or changing routes. These conventions apply to every route, so the API stays consistent as it grows.

## URLs

- Every route lives under `/api`. Add a version (`/api/v1`) only when clients depend on the API.
- Nouns in the plural, lowercase, kebab-case for several words: `/api/rooms`, `/api/rooms/:roomId/agents`.
- No verbs in paths. For an action that is not create, read, update or delete, use a sub-path: `POST /api/rooms/:roomId/archive`.
- Nest at most two levels.

The health check lives at `/api/health`. The prefix is applied in one place, when the routes are registered in `app.ts`, so a new route is declared without it and still ends up under `/api`.

## Methods and status codes

| Case | Status |
|---|---|
| Read | `200` |
| Create | `201`, body is the created resource |
| Update | `200`, body is the updated resource |
| Delete | `204`, no body |
| Accepted for background work | `202`, body is the job |
| Invalid input | `400` |
| Not authenticated | `401` |
| Authenticated but not allowed | `403` |
| Resource does not exist, or belongs to someone else | `404` |
| Conflict with the current state | `409` |
| Too many requests | `429`, with `Retry-After` |
| Unexpected failure | `500`, generic message |

Answer `404` and not `403` when a user asks for a resource owned by someone else. It does not reveal that the resource exists. Use `403` only when the user may know the resource exists but cannot perform the action.

## Errors

Every error response has one shape:

```json
{ "error": { "code": "ROOM_NOT_FOUND", "message": "Room not found" } }
```

- `code` is `UPPER_SNAKE_CASE` and stable. Clients may depend on it.
- `message` is readable by a person and never leaks internals (no stack traces, SQL or file paths).
- Validation failures use the code `VALIDATION_FAILED`.
- Services throw domain errors. One plugin turns them into this response.

## JSON

- Property names in `camelCase`.
- Ids are opaque strings (UUIDs). Clients never parse them.
- Dates are ISO 8601 strings in UTC.
- Use `null` only when "no value" has a meaning. Be consistent inside a resource.
- Never return database rows or domain entities directly. Map them to response shapes (DTOs).
- Never include secrets, password hashes or internal fields. A response schema that lists only the allowed properties enforces this, because the serializer drops everything else.

## Lists

Use cursor pagination:

```
GET /api/rooms?limit=20&cursor=<opaque>
```

```json
{ "items": [ ], "nextCursor": "<opaque>" }
```

- `limit` defaults to 20 and has a maximum of 100.
- `nextCursor` is `null` on the last page.
- The order must be stable, for example by creation date and id.
- Allow filtering and sorting only through listed, validated query parameters.

## Safe retries

- `GET`, `PUT` and `DELETE` are idempotent.
- A `POST` that clients may retry accepts an `Idempotency-Key` header, once the need appears.

## Long-running work

Respond `202` with the job (`{ "id": "...", "status": "queued" }`). The client reads `GET /api/jobs/:jobId` or follows a stream. Do not hold the request open.

## Other

- Return the request id in the `x-request-id` header and include it in logs.
- Document the API from the schemas, so the schemas stay the single source of truth.
