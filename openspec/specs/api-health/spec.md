# api-health Specification

## Purpose

Lets operators, developers and tooling check that the API service is up and able to respond, without depending on any other system.

## Requirements

### Requirement: Health check route
The API SHALL expose `GET /health`. While the service is running it SHALL respond with status `200` and a JSON body equal to `{"status":"ok"}`.

#### Scenario: Service is running
- **WHEN** a client sends `GET /health` to the running API
- **THEN** the response status is `200`
- **AND** the response body is the JSON object `{"status":"ok"}`
- **AND** the response content type is JSON

#### Scenario: No credentials needed
- **WHEN** a client sends `GET /health` without any credentials or headers beyond the defaults
- **THEN** the API responds with `200` and `{"status":"ok"}`

### Requirement: Health check is read-only and self-contained
The health check SHALL NOT change any state and SHALL NOT depend on any external service, so that it reports only whether the API process itself can respond.

#### Scenario: Repeated calls
- **WHEN** a client sends `GET /health` several times in a row
- **THEN** every response is `200` with `{"status":"ok"}`
- **AND** no state is modified between calls

### Requirement: Unknown routes are rejected
The API SHALL respond with status `404` to any request whose route is not defined.

#### Scenario: Undefined route
- **WHEN** a client sends `GET /does-not-exist`
- **THEN** the response status is `404`

### Requirement: Configurable listening port
The API SHALL listen on the port given by the `PORT` environment variable, and on port `3001` when `PORT` is not set. It SHALL refuse to start, with a clear error message, when `PORT` is set to a value that is not a valid port number.

#### Scenario: Default port
- **WHEN** the API starts and `PORT` is not set
- **THEN** it listens on port `3001`

#### Scenario: Custom port
- **WHEN** the API starts with `PORT` set to a valid port number
- **THEN** it listens on that port

#### Scenario: Invalid port
- **WHEN** the API starts with `PORT` set to a value that is not a valid port number
- **THEN** the process exits with a non-zero code
- **AND** an error message states that `PORT` is invalid
