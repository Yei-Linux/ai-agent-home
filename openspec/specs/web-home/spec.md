# web-home Specification

## Purpose

Confirms that the web application is running and reachable, by serving a minimal home page that later changes replace with the real House experience.

## Requirements

### Requirement: Home page
The web app SHALL serve a page at `/` that responds with status `200` and displays the text "Hello World".

#### Scenario: Visiting the home page
- **WHEN** a user opens `/` in a browser
- **THEN** the response status is `200`
- **AND** the page displays the text "Hello World"

### Requirement: Home page is independent of the API
The home page SHALL render without calling the API, so that the web app can be verified on its own.

#### Scenario: API is not running
- **GIVEN** the API service is stopped
- **WHEN** a user opens `/`
- **THEN** the page still responds with `200` and displays "Hello World"
