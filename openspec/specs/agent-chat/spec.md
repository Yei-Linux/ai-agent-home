# agent-chat Specification

## Purpose

Lets the user talk to one agent of a Room, with the answer streaming in as it is generated and each conversation saved, while keeping the model key, the agents' instructions and other users' data out of reach.

## Requirements

### Requirement: Read the conversation with an agent
`GET /api/rooms/:roomId/agents/:agentId/messages` SHALL return the saved messages of the current user with that agent, oldest first, as `{ "items": [...], "nextCursor": null }`. Each item SHALL have `id`, `role`, `parts` and `createdAt`. Each agent SHALL have its own conversation, separate from the others.

#### Scenario: A conversation that has not started
- **GIVEN** no message was sent to the scriptwriter
- **WHEN** a client requests its messages
- **THEN** the response status is `200`
- **AND** `items` is empty

#### Scenario: Conversations are separate per agent
- **GIVEN** a message was sent to the topic researcher
- **WHEN** a client requests the messages of the scriptwriter
- **THEN** `items` does not contain the message sent to the topic researcher

#### Scenario: An agent of another Room
- **GIVEN** an agent that belongs to a different Room than the one in the path
- **WHEN** a client requests its messages
- **THEN** the response status is `404`
- **AND** the code is `AGENT_NOT_FOUND`

### Requirement: Send a message and receive the answer as a stream
`POST /api/rooms/:roomId/agents/:agentId/messages` SHALL save the user's message and then stream the agent's answer, so that the first part of the answer reaches the client before the answer is complete.

#### Scenario: The answer arrives in parts
- **GIVEN** a model that produces its answer in several parts
- **WHEN** a client sends a message to an agent
- **THEN** the response status is `200`
- **AND** the client receives more than one part of the answer before the response ends

#### Scenario: The user message is saved first
- **WHEN** a client sends a message to an agent
- **THEN** the user's message is saved before the first part of the answer is sent

### Requirement: The agent answers according to its own data
The model call SHALL use the agent's instructions as the system instructions and the agent's own model. It SHALL send only the messages of that agent's conversation, in order, and SHALL NOT send the messages of other agents.

#### Scenario: Instructions and model
- **WHEN** a client sends a message to the scriptwriter
- **THEN** the model receives the scriptwriter's instructions as system instructions
- **AND** the model used is the one stored for the scriptwriter

#### Scenario: Other conversations are not sent
- **GIVEN** the topic researcher has a conversation
- **WHEN** a client sends a message to the scriptwriter
- **THEN** the model receives no message from the topic researcher's conversation

### Requirement: The finished answer is saved
When the answer is complete, the API SHALL save it as an assistant message in the same conversation. The saved messages SHALL be returned by the next read of the conversation, in order.

#### Scenario: Reloading keeps the conversation
- **GIVEN** a message was sent and its answer finished
- **WHEN** a client reads the messages of that agent
- **THEN** `items` has the user's message followed by the assistant's answer
- **AND** the assistant's text equals the text that was streamed

### Requirement: The answer is saved when the client leaves
If the client disconnects before the answer ends, the API SHALL let the answer finish and SHALL save it, up to a fixed maximum length for an answer.

#### Scenario: The client disconnects early
- **GIVEN** a message was sent and the client disconnects after the first part of the answer
- **WHEN** the answer finishes in the API
- **THEN** a later read of the conversation includes the complete assistant message

### Requirement: Only one answer at a time per conversation
While an answer is being generated for a conversation, the API SHALL reject another message for the same conversation with status `409` and the code `CONVERSATION_BUSY`, and SHALL NOT save that message. Conversations of other agents SHALL NOT be affected.

#### Scenario: A second message during an answer
- **GIVEN** an answer is being generated for the scriptwriter
- **WHEN** a client sends another message to the scriptwriter
- **THEN** the response status is `409`
- **AND** the code is `CONVERSATION_BUSY`
- **AND** the second message is not saved

#### Scenario: Another agent is not blocked
- **GIVEN** an answer is being generated for the scriptwriter
- **WHEN** a client sends a message to the media planner
- **THEN** the response status is `200`

### Requirement: Messages are validated
A message SHALL contain only text parts, and its text SHALL be at least 1 and at most 10000 characters after trimming. Any other message SHALL be rejected with status `400` and the code `VALIDATION_FAILED`, and SHALL NOT be saved or sent to the model.

#### Scenario: An empty message
- **WHEN** a client sends a message whose text is only spaces
- **THEN** the response status is `400`
- **AND** the code is `VALIDATION_FAILED`
- **AND** the model is not called

#### Scenario: A message that is too long
- **WHEN** a client sends a message of 10001 characters
- **THEN** the response status is `400`
- **AND** the message is not saved

#### Scenario: A part that is not text
- **WHEN** a client sends a message with a file part
- **THEN** the response status is `400`

#### Scenario: A message that claims to be from the agent
- **WHEN** a client sends a message whose role is `assistant` or `system`
- **THEN** the response status is `400`

### Requirement: Model failures are reported without internals
When the model provider fails, including when it rejects the key, the stream SHALL end with an error that carries only the code `MODEL_UNAVAILABLE`, so the client can show its own generic message. The user's message SHALL stay saved and no assistant message SHALL be saved. The error SHALL NOT contain the text of the provider's error.

#### Scenario: The provider fails
- **GIVEN** the model fails with an error that contains internal details
- **WHEN** a client sends a message
- **THEN** the stream carries the code `MODEL_UNAVAILABLE` and no other text
- **AND** the details of the provider error are not in the response
- **AND** a later read of the conversation has the user's message and no assistant message for it

#### Scenario: The model fails after part of the answer
- **GIVEN** the model sends part of the answer and then fails
- **WHEN** a client sends a message
- **THEN** the stream carries the code `MODEL_UNAVAILABLE`
- **AND** no assistant message is saved
- **AND** the conversation accepts a new message afterwards

#### Scenario: The answer takes too long
- **GIVEN** the model does not finish within the fixed time limit for an answer
- **WHEN** the limit is reached
- **THEN** the API stops the answer and does not save it
- **AND** the conversation accepts a new message afterwards

#### Scenario: The provider rejects the key
- **GIVEN** the provider rejects the configured key
- **WHEN** a client sends a message
- **THEN** the client receives the code `MODEL_UNAVAILABLE`
- **AND** the message does not say that the key was wrong or show any part of it

### Requirement: The model key never leaves the API
The value of `ANTHROPIC_API_KEY` SHALL NOT appear in any HTTP response, any stream, any log line or any saved message, including when a provider error contains it.

#### Scenario: A provider error that contains the key
- **GIVEN** the configured key is a recognizable test value
- **AND** the model fails with an error whose text contains that value
- **WHEN** a client sends a message
- **THEN** the test value is not in the response or the stream
- **AND** the test value is not in the captured log output
