# environment-config Specification

## Purpose

Lets each app read its own settings from its own file, so that a setting for one app never changes the other, and so that local values stay out of git.

## Requirements

### Requirement: Each app reads its own optional settings file
Each app SHALL read its settings from its own optional file: `apps/api/.env` for the API and `apps/web/.env.local` for the web app. An app SHALL start with its default values when its file does not exist.

#### Scenario: The API starts without a settings file
- **GIVEN** `apps/api/.env` does not exist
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
Each app SHALL have a committed `.env.example` that lists its settings with safe example values. Real settings files (`.env` and `.env.local`) SHALL be ignored by git.

#### Scenario: The examples list each setting
- **WHEN** a contributor opens `apps/api/.env.example` and `apps/web/.env.example`
- **THEN** the API example lists `PORT`
- **AND** the web example lists `WEB_PORT`

#### Scenario: Real files stay out of git
- **GIVEN** `apps/api/.env` and `apps/web/.env.local` exist
- **WHEN** `git status` is run
- **THEN** neither file is listed as untracked or modified
- **AND** the `.env.example` files are not ignored
