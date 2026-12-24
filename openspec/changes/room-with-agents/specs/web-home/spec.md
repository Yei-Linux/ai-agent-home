# Spec Delta

## ADDED Requirements

### Requirement: Home page links to the room
The home page SHALL contain a link to `/room`. The link SHALL be present without the page calling the API, so the "Home page is independent of the API" requirement still holds.

#### Scenario: The link is on the page
- **WHEN** a user opens `/`
- **THEN** the page contains a link to `/room`

#### Scenario: The link without the API
- **GIVEN** the API service is stopped
- **WHEN** a user opens `/`
- **THEN** the page responds with `200`, displays "Hello World" and contains the link to `/room`
