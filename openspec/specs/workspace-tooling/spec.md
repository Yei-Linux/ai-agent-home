# workspace-tooling Specification

## Purpose

Gives contributors, agents and automation one fixed set of commands, run from the repository root, to install, run, test, lint and type-check the whole project.

## Requirements

### Requirement: Install from the root
Running `pnpm install` at the repository root SHALL install the dependencies of every app in the workspace.

#### Scenario: Fresh clone
- **GIVEN** a fresh clone of the repository with Node and pnpm available
- **WHEN** `pnpm install` is run at the root
- **THEN** the command succeeds
- **AND** both `@ai-agent-house/web` and `@ai-agent-house/api` have their dependencies installed

### Requirement: Apps are separate workspace packages
The web app and the API SHALL be separate workspace packages named `@ai-agent-house/web` and `@ai-agent-house/api`, so each can be targeted on its own.

#### Scenario: Run a command for one app
- **WHEN** a script is run with `pnpm --filter @ai-agent-house/api <script>`
- **THEN** it runs only in the API package

### Requirement: Start everything in development
Running `pnpm dev` at the root SHALL start both apps. By default the web app SHALL be reachable at `http://localhost:3000` and the API at `http://localhost:3001`. The port of each app can be changed independently, as the `environment-config` capability describes.

#### Scenario: Development start
- **WHEN** `pnpm dev` is run at the root
- **THEN** `http://localhost:3000/` serves the home page
- **AND** `http://localhost:3001/api/health` responds with `200` and `{"status":"ok"}`

### Requirement: Run all tests
Running `pnpm test` at the root SHALL run the tests of every app and exit with a non-zero code if any test fails.

#### Scenario: All tests pass
- **WHEN** `pnpm test` is run and every test passes
- **THEN** the command exits with code `0`

#### Scenario: A test fails
- **WHEN** `pnpm test` is run and at least one test fails
- **THEN** the command exits with a non-zero code

### Requirement: Lint and format checks
Running `pnpm lint` SHALL check every app against the lint rules, and `pnpm format:check` SHALL check that files follow the formatting rules. Each SHALL exit with a non-zero code when it finds a violation.

#### Scenario: Code follows the rules
- **WHEN** `pnpm lint` and `pnpm format:check` are run on conforming code
- **THEN** both exit with code `0`

#### Scenario: Lint violation
- **WHEN** a file breaks a lint rule and `pnpm lint` is run
- **THEN** the command exits with a non-zero code
- **AND** the output names the file and the rule

### Requirement: Type check
Running `pnpm typecheck` SHALL type-check every app and exit with a non-zero code when there is a type error.

#### Scenario: Type error
- **WHEN** a file contains a type error and `pnpm typecheck` is run
- **THEN** the command exits with a non-zero code
- **AND** the output names the file and the error

#### Scenario: No type errors
- **WHEN** `pnpm typecheck` is run on code without type errors
- **THEN** the command exits with code `0`
