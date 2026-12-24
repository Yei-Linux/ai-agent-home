# environment-config Specification

## Purpose

Lets each app read its own settings from its own file, so that a setting for one app never changes the other, and so that local values stay out of git.

## Requirements

### Requirement: Each app reads its own optional settings file
Each app SHALL read its settings from its own optional file: `apps/api/.env` for the API and `apps/web/.env.local` for the web app. An app SHALL start with its default values when its file does not exist, unless a setting it requires has no value, from the file or from the shell.

#### Scenario: The API starts without a settings file
- **GIVEN** `apps/api/.env` does not exist
- **AND** the required settings are set in the shell
- **WHEN** the API starts
- **THEN** it starts without error and listens on port `3001`

#### Scenario: The web app starts without a settings file
- **GIVEN** `apps/web/.env.local` does not exist
- **WHEN** the web app starts in development
- **THEN** it starts without error and listens on port `3000`

### Requirement: Settings do not leak between apps
A setting in one app's file SHALL NOT change the other app. The web app's port SHALL come only from `WEB_PORT`, so that a `PORT` set in the shell does not change it.

#### Scenario: Changing only the API port
- **GIVEN** `apps/api/.env` sets `PORT` to `4001`
- **WHEN** `pnpm dev` is run at the root
- **THEN** the API listens on `4001`
- **AND** the web app listens on `3000`

#### Scenario: Changing only the web port
- **GIVEN** `apps/web/.env.local` sets `WEB_PORT` to `4000`
- **WHEN** `pnpm dev` is run at the root
- **THEN** the web app listens on `4000`
- **AND** the API listens on `3001`

#### Scenario: A PORT exported in the shell
- **WHEN** `PORT` is set in the shell and `pnpm dev` is run at the root
- **THEN** the API listens on that port
- **AND** the web app still listens on its own port, `3000` by default

### Requirement: Web port setting
The web app SHALL listen on the port given by `WEB_PORT`, and on port `3000` when `WEB_PORT` is not set. It SHALL refuse to start, with a clear error message naming `WEB_PORT`, when the value is not a valid port number.

#### Scenario: Default web port
- **WHEN** the web app starts in development and `WEB_PORT` is not set
- **THEN** it listens on port `3000`

#### Scenario: Web port from the file
- **GIVEN** `apps/web/.env.local` sets `WEB_PORT` to a valid port number
- **WHEN** the web app starts in development
- **THEN** it listens on that port

#### Scenario: Invalid web port
- **WHEN** the web app starts in development with `WEB_PORT` set to a value that is not a valid port number
- **THEN** the process exits with a non-zero code
- **AND** an error message states that `WEB_PORT` is invalid

### Requirement: Examples are committed and real settings files are not
Each app SHALL have a committed `.env.example` that lists its settings with safe example values. Real settings files (`.env` and `.env.local`) SHALL be ignored by git. An example file SHALL NOT contain a real secret.

#### Scenario: The examples list each setting
- **WHEN** a contributor opens `apps/api/.env.example` and `apps/web/.env.example`
- **THEN** the API example lists `PORT`, `DATABASE_URL` and `ANTHROPIC_API_KEY`
- **AND** the web example lists `WEB_PORT` and `API_URL`

#### Scenario: Real files stay out of git
- **GIVEN** `apps/api/.env` and `apps/web/.env.local` exist
- **WHEN** `git status` is run
- **THEN** neither file is listed as untracked or modified
- **AND** the `.env.example` files are not ignored

#### Scenario: The examples hold no real secret
- **WHEN** a contributor opens `apps/api/.env.example`
- **THEN** the value of `ANTHROPIC_API_KEY` is empty or an obvious placeholder
- **AND** the database password in `DATABASE_URL` is the development-only value of the local container

### Requirement: The API requires the model key
The API SHALL refuse to start when `ANTHROPIC_API_KEY` is missing or blank. It SHALL exit with a non-zero code and print an error that names `ANTHROPIC_API_KEY`. The error SHALL NOT print the value of the key.

#### Scenario: The key is missing
- **GIVEN** `ANTHROPIC_API_KEY` is set neither in the shell nor in `apps/api/.env`
- **WHEN** the API starts
- **THEN** the process exits with a non-zero code
- **AND** an error message states that `ANTHROPIC_API_KEY` is required

#### Scenario: The key is blank
- **GIVEN** `ANTHROPIC_API_KEY` is set to an empty value or to spaces
- **WHEN** the API starts
- **THEN** the process exits with a non-zero code
- **AND** an error message states that `ANTHROPIC_API_KEY` is required

#### Scenario: The key comes from the shell
- **GIVEN** `ANTHROPIC_API_KEY` is set in the shell and `apps/api/.env` sets another value
- **WHEN** the API starts
- **THEN** the value from the shell is used

#### Scenario: The key is never printed
- **GIVEN** `ANTHROPIC_API_KEY` has a recognizable test value
- **WHEN** the API starts, and when it fails to start for any other setting
- **THEN** the test value is not in the output

### Requirement: The API requires the database address
The API SHALL refuse to start when `DATABASE_URL` is missing or is not a valid PostgreSQL address. It SHALL exit with a non-zero code and print an error that names `DATABASE_URL`. The error SHALL NOT print the value, because it contains a password.

#### Scenario: The address is missing
- **GIVEN** `DATABASE_URL` is not set
- **WHEN** the API starts
- **THEN** the process exits with a non-zero code
- **AND** an error message states that `DATABASE_URL` is required

#### Scenario: The address is not valid
- **GIVEN** `DATABASE_URL` is set to a value that is not a PostgreSQL address
- **WHEN** the API starts
- **THEN** the process exits with a non-zero code
- **AND** an error message states that `DATABASE_URL` is invalid
- **AND** the message does not contain the value

### Requirement: The model key is read only by the API
The model key SHALL be a setting of the API only. The web app SHALL NOT read it, list it in its example file or receive it in any form, and no setting of the web app that is sent to the browser SHALL hold it.

#### Scenario: The web app does not know the key
- **WHEN** the files of the web app are searched for `ANTHROPIC_API_KEY`
- **THEN** it appears in none of them

#### Scenario: The key is not in the browser bundle
- **GIVEN** the web app is built with `ANTHROPIC_API_KEY` set in the shell
- **WHEN** the built files are searched for the value of the key
- **THEN** the value is in none of them

### Requirement: The web app knows the API address
The web app SHALL reach the API at the address given by `API_URL`, and at `http://localhost:3001` when `API_URL` is not set. It SHALL refuse to start, with an error that names `API_URL`, when the value is not an `http` or `https` address.

#### Scenario: Default API address
- **WHEN** the web app starts in development and `API_URL` is not set
- **THEN** it forwards `/api/*` to `http://localhost:3001`

#### Scenario: API address from the file
- **GIVEN** `apps/web/.env.local` sets `API_URL` to `http://localhost:4001`
- **WHEN** the web app starts in development
- **THEN** it forwards `/api/*` to `http://localhost:4001`

#### Scenario: Invalid API address
- **WHEN** the web app starts in development with `API_URL` set to a value that is not an `http` or `https` address
- **THEN** the process exits with a non-zero code
- **AND** an error message states that `API_URL` is invalid
