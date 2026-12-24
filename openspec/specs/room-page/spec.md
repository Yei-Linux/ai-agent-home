# room-page Specification

## Purpose

Defines the 2D room page: the list of agents and the chat with the selected one. It is the accessible alternative to the 3D room and shows the same information from the same state.

## Requirements

### Requirement: The room page shows the agents
The web app SHALL serve a page at `/room` for the current user's Room. It SHALL show the Room's name and a list of its agents, each with its name, its role and its status. The status SHALL be "Ready" or "Responding".

#### Scenario: Opening the room
- **GIVEN** the seeded Room
- **WHEN** a user opens `/room`
- **THEN** the page responds with status `200`
- **AND** it lists three agents with their names, roles and the status "Ready"

#### Scenario: There is no Room yet
- **GIVEN** the database has no Rooms
- **WHEN** a user opens `/room`
- **THEN** the page tells the user that no Room was found and that `pnpm db:seed` creates one
- **AND** the page does not fail

### Requirement: Select an agent to chat
The page SHALL show the chat of one selected agent at a time. The first agent SHALL be selected when the page opens. Selecting another agent SHALL show that agent's own conversation.

#### Scenario: The default selection
- **WHEN** a user opens `/room`
- **THEN** the topic researcher is selected
- **AND** its conversation is shown

#### Scenario: Switching agents
- **GIVEN** the topic researcher has a conversation
- **WHEN** the user selects the scriptwriter
- **THEN** the chat shows the scriptwriter's conversation
- **AND** it does not show the topic researcher's messages

### Requirement: The answer appears as it is generated
When the user sends a message, the page SHALL show it at once, show the answer growing as it arrives, set the agent's status to "Responding", and prevent sending another message to that agent until the answer ends.

#### Scenario: Sending a message
- **WHEN** the user sends a message to the scriptwriter
- **THEN** the message appears in the chat immediately
- **AND** the status of the scriptwriter is "Responding"
- **AND** the send control is disabled

#### Scenario: The answer finishes
- **GIVEN** the answer is arriving
- **WHEN** the answer ends
- **THEN** the status of the agent is "Ready"
- **AND** the user can send another message

#### Scenario: Another agent stays available
- **GIVEN** the scriptwriter is responding
- **WHEN** the user selects the media planner
- **THEN** the user can send a message to the media planner

### Requirement: Conversations survive a reload
The page SHALL load the saved conversation of each agent from the API, so that reloading the page shows the same messages.

#### Scenario: Reloading
- **GIVEN** a conversation with the scriptwriter that has finished
- **WHEN** the user reloads `/room` and selects the scriptwriter
- **THEN** the same messages are shown, in the same order

### Requirement: Failures are shown and recoverable
When the API cannot be reached or the answer fails, the page SHALL show a clear message in the chat, keep the user's message visible, and let the user send again. The message SHALL NOT include technical details of the failure.

#### Scenario: The model fails
- **GIVEN** the API reports `MODEL_UNAVAILABLE`
- **WHEN** the user sends a message
- **THEN** the chat shows a message that the agent could not answer
- **AND** the user's message is still visible
- **AND** the send control is enabled again

#### Scenario: The answer is cut off
- **GIVEN** the API stops an answer before it finishes
- **WHEN** the stream ends without a final answer
- **THEN** the chat shows a message that the agent could not answer
- **AND** the user's message is still visible
- **AND** the send control is enabled again

#### Scenario: The API is stopped
- **GIVEN** the API is not running
- **WHEN** a user opens `/room`
- **THEN** the page shows a message that the Room could not be loaded
- **AND** the page does not crash

### Requirement: Agent text is shown as text
The page SHALL render the text of messages as plain text and SHALL NOT interpret it as HTML or run any code it contains.

#### Scenario: An answer that contains markup
- **GIVEN** an answer that contains `<script>alert(1)</script>`
- **WHEN** the answer is shown
- **THEN** the characters are displayed as text
- **AND** no script runs

### Requirement: The page can be used with the keyboard and a screen reader
Every control of the page SHALL be reachable and usable with the keyboard. The agent list SHALL show which agent is selected in a way that does not depend on color. New messages SHALL be announced to assistive technology without moving the focus.

#### Scenario: Keyboard use
- **WHEN** a user moves through the page with the Tab key and presses Enter or Space
- **THEN** they can select any agent and send a message without a mouse

#### Scenario: The selected agent
- **WHEN** an agent is selected
- **THEN** the selection is exposed to assistive technology, not only shown by color

### Requirement: The browser reaches the API through the web app
The browser SHALL call the API only through paths under `/api` on the origin of the web app, which the web app forwards to the API. The page SHALL work without any cross-origin request.

#### Scenario: Same origin
- **WHEN** the room page loads and the user sends a message
- **THEN** every request the browser makes to the API goes to the origin of the web app

#### Scenario: Streaming through the forward
- **WHEN** the user sends a message and the model answers in several parts
- **THEN** the parts reach the browser as they are produced and not all together at the end
