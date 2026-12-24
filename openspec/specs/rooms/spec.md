# rooms Specification

## Purpose

Defines Rooms as resources owned by one user and the rule that a user can reach only their own Rooms, so isolation is enforced by the backend from the first query and accounts can be added later without rewriting access checks.

## Requirements

### Requirement: A Room has one owner
Every Room SHALL store the identifier of its owner. The data SHALL NOT allow a Room without an owner.

#### Scenario: The seeded Room has the local user as owner
- **WHEN** `pnpm db:seed` has been run
- **THEN** the YouTube Room exists
- **AND** its owner is the fixed local user

#### Scenario: A Room without an owner
- **WHEN** a Room is stored without an owner
- **THEN** the database rejects it

### Requirement: Every request is made by the current user
The API SHALL resolve "the current user" in one place for every request. Until accounts exist, that user SHALL be one fixed local user. Every access check SHALL use the current user and SHALL NOT read a user identifier from the request.

#### Scenario: A user identifier sent by the client is ignored
- **WHEN** a client sends a header or a body field that names another user
- **THEN** the API still treats the request as made by the fixed local user

### Requirement: List the Rooms of the current user
`GET /api/rooms` SHALL return the Rooms owned by the current user, in the shape `{ "items": [...], "nextCursor": null }`. Each item SHALL have only `id` and `name`.

#### Scenario: Listing Rooms
- **GIVEN** the seeded Room exists
- **WHEN** a client requests `GET /api/rooms`
- **THEN** the response status is `200`
- **AND** `items` has one Room with an `id` and a `name`
- **AND** `nextCursor` is `null`

#### Scenario: Rooms of other owners are not listed
- **GIVEN** a Room owned by another user exists
- **WHEN** a client requests `GET /api/rooms`
- **THEN** the other owner's Room is not in `items`

### Requirement: A Room of another owner is not reachable
Every route under `/api/rooms/:roomId` SHALL answer `404` with the code `ROOM_NOT_FOUND` when the Room does not exist or is owned by someone else. The two cases SHALL be indistinguishable.

#### Scenario: A Room owned by another user
- **GIVEN** a Room owned by another user
- **WHEN** a client requests its agents, its messages or sends a message to one of its agents
- **THEN** each response status is `404`
- **AND** the code is `ROOM_NOT_FOUND`

#### Scenario: A Room that does not exist
- **WHEN** a client requests the agents of a Room that does not exist
- **THEN** the response status is `404`
- **AND** the response body is identical to the one for a Room owned by another user

### Requirement: Identifiers are validated
Every identifier in a path SHALL be validated before use. A malformed identifier SHALL be rejected with status `400` and the code `VALIDATION_FAILED`.

#### Scenario: A malformed Room identifier
- **WHEN** a client requests `GET /api/rooms/not-a-uuid/agents`
- **THEN** the response status is `400`
- **AND** the code is `VALIDATION_FAILED`

### Requirement: Errors have one shape and reveal nothing internal
Every error response from the Room, agent and chat routes SHALL have the shape `{ "error": { "code": "...", "message": "..." } }`. The message SHALL NOT contain a stack trace, a SQL statement, a file path, a secret or the text of a provider error.

#### Scenario: An unexpected failure
- **GIVEN** the database fails while a request is handled
- **WHEN** the client receives the response
- **THEN** the status is `500`
- **AND** the body has the error shape with a generic message
- **AND** the message does not contain the database address or any SQL
