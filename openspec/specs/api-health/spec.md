# api-health Specification

## Purpose

Lets operators, developers and tooling check that the API service is up and able to respond, without depending on any other system.

## Requirements

### Requirement: Health check route
The API SHALL expose `GET /api/health`. While the service is running it SHALL respond with status `200` and a JSON body equal to `{"status":"ok"}`.

#### Scenario: Service is running
- **WHEN** a client sends `GET /api/health` to the running API
- **THEN** the response status is `200`
- **AND** the response body is the JSON object `{"status":"ok"}`
- **AND** the response content type is JSON

#### Scenario: No credentials needed
- **WHEN** a client sends `GET /api/health` without any credentials or headers beyond the defaults
- **THEN** the API responds with `200` and `{"status":"ok"}`

### Requirement: Health check is read-only and self-contained
The health check SHALL NOT change any state and SHALL NOT depend on any external service, so that it reports only whether the API process itself can respond.

#### Scenario: Repeated calls
- **WHEN** a client sends `GET /api/health` several times in a row
- **THEN** every response is `200` with `{"status":"ok"}`
- **AND** no state is modified between calls

### Requirement: Unknown routes are rejected
The API SHALL respond with status `404` to any request whose route is not defined.

#### Scenario: Undefined route
- **WHEN** a client sends `GET /does-not-exist`
- **THEN** the response status is `404`

### Requirement: Configurable listening port
The API SHALL listen on the port given by the `PORT` environment variable, and on port `3001` when `PORT` is not set. A `PORT` defined in the optional `apps/api/.env` file counts as set, and a `PORT` set in the shell takes precedence over the file. It SHALL refuse to start, with a clear error message, when `PORT` is not a valid port number.

#### Scenario: Default port
- **WHEN** the API starts and `PORT` is set neither in the shell nor in `apps/api/.env`
- **THEN** it listens on port `3001`

#### Scenario: Custom port
- **WHEN** the API starts with `PORT` set in the shell to a valid port number
- **THEN** it listens on that port

#### Scenario: Custom port from the file
- **GIVEN** `apps/api/.env` sets `PORT` to a valid port number and `PORT` is not set in the shell
- **WHEN** the API starts
- **THEN** it listens on the port from the file

#### Scenario: The shell wins over the file
- **GIVEN** `apps/api/.env` sets `PORT` to one valid port number
- **WHEN** the API starts with `PORT` set in the shell to a different valid port number
- **THEN** it listens on the port from the shell

#### Scenario: Invalid port
- **WHEN** the API starts with `PORT` set, in the shell or in the file, to a value that is not a valid port number
- **THEN** the process exits with a non-zero code
- **AND** an error message states that `PORT` is invalid

### Requirement: API routes live under the /api prefix
Every route the API defines SHALL be served under the `/api` prefix. A request for the same path without the prefix SHALL receive status `404`.

#### Scenario: A prefixed route is served
- **WHEN** a client sends `GET /api/health`
- **THEN** the response status is `200`

#### Scenario: The unprefixed path is not served
- **WHEN** a client sends `GET /health`
- **THEN** the response status is `404`
