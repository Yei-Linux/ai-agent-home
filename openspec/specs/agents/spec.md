# agents Specification

## Purpose

Defines an agent as configuration stored as data, and the three agents of the YouTube Room, so that adding or changing an agent never needs new code and every agent runs on the same generic behavior.

## Requirements

### Requirement: An agent is data
An agent SHALL be stored as data with an identifier, the Room it belongs to, a name, a role, its instructions, and a model given as a provider and a model name. The behavior of an agent SHALL come only from this data.

#### Scenario: The stored fields
- **WHEN** an agent is read from the database
- **THEN** it has an identifier, a Room, a name, a role, instructions, a model provider and a model name

#### Scenario: A new agent needs no code
- **GIVEN** a new definition file for a fourth agent is added next to the others
- **WHEN** `pnpm db:seed` is run
- **THEN** the Room has four agents
- **AND** the fourth one can be chatted with without any change to the code

### Requirement: The YouTube Room has three agents
`pnpm db:seed` SHALL create one Room for the local user with three agents, in this order: the topic researcher, the scriptwriter and the media planner. Each agent's instructions SHALL come from a definition file in the repository, and the database SHALL be the source used when the agent runs.

#### Scenario: The three agents after seeding
- **WHEN** `pnpm db:seed` has been run
- **THEN** the Room has exactly three agents
- **AND** their roles, in order, are topic researcher, scriptwriter and media planner

#### Scenario: Changing the instructions
- **GIVEN** the instructions file of the scriptwriter is edited
- **WHEN** `pnpm db:seed` is run again
- **THEN** the scriptwriter in the database has the new instructions
- **AND** its conversation is kept

### Requirement: The scriptwriter and the media planner use fixed structures
The scriptwriter's instructions SHALL require a script with a topic and a list of segments, each with `start`, `end`, `text` and `mediaKind`, where `mediaKind` is `image` or `video`. The media planner's instructions SHALL require a list of items, each with a segment and a `prompt`.

#### Scenario: The scriptwriter's structure
- **WHEN** the scriptwriter's instructions are read
- **THEN** they name `topic`, `segments`, `start`, `end`, `text` and `mediaKind` with the values `image` and `video`

#### Scenario: The media planner's structure
- **WHEN** the media planner's instructions are read
- **THEN** they name `items`, `segment` and `prompt`

### Requirement: List the agents of a Room
`GET /api/rooms/:roomId/agents` SHALL return the agents of that Room in their defined order, as `{ "items": [...], "nextCursor": null }`. Each item SHALL have only `id`, `name` and `role`. The response SHALL NOT include the instructions or the model.

#### Scenario: Listing the agents
- **GIVEN** the seeded Room
- **WHEN** a client requests `GET /api/rooms/:roomId/agents`
- **THEN** the response status is `200`
- **AND** `items` has three agents in the defined order
- **AND** each item has only `id`, `name` and `role`

#### Scenario: Instructions are not exposed
- **WHEN** a client requests the agents of a Room
- **THEN** no part of the response contains the text of any agent's instructions
