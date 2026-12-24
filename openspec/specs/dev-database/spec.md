# dev-database Specification

## Purpose

Gives every contributor a local PostgreSQL database that starts with one command, keeps its data between restarts and is built only through versioned migrations, so the schema is reproducible and never edited by hand.

## Requirements

### Requirement: The development database starts with one command
The repository SHALL provide `pnpm db:up` to start a PostgreSQL database for development in a container, and `pnpm db:down` to stop it. `pnpm db:up` SHALL wait until the database accepts connections before it finishes.

#### Scenario: Starting the database
- **GIVEN** Docker is running and the database is stopped
- **WHEN** `pnpm db:up` is run
- **THEN** the command finishes with exit code `0`
- **AND** a connection to the address in `DATABASE_URL` succeeds

#### Scenario: Starting a database that is already running
- **GIVEN** the database is already running
- **WHEN** `pnpm db:up` is run
- **THEN** the command finishes with exit code `0`
- **AND** the existing data is untouched

### Requirement: Data survives restarts
The database SHALL keep its data when the container is stopped and started again. Removing the data SHALL need an explicit command that is separate from `pnpm db:down`.

#### Scenario: Restarting the database
- **GIVEN** the database holds a Room
- **WHEN** `pnpm db:down` and then `pnpm db:up` are run
- **THEN** the Room is still there

### Requirement: The database is reachable only from this machine
The container SHALL publish the database port on the loopback interface only, so that other machines on the network cannot connect to it.

#### Scenario: Port binding
- **WHEN** the database container is running
- **THEN** its published port is bound to `127.0.0.1`
- **AND** it is not bound to `0.0.0.0`

### Requirement: The schema is built only by migrations
Every change to the schema SHALL be a versioned migration file committed to the repository. `pnpm db:migrate` SHALL apply the pending migrations in order, and running it again SHALL change nothing.

#### Scenario: Migrating an empty database
- **GIVEN** a database with no tables
- **WHEN** `pnpm db:migrate` is run
- **THEN** the tables of rooms, agents, conversations and messages exist
- **AND** the command finishes with exit code `0`

#### Scenario: Migrating twice
- **GIVEN** `pnpm db:migrate` has already been run
- **WHEN** `pnpm db:migrate` is run again
- **THEN** no migration is applied again
- **AND** the command finishes with exit code `0`

#### Scenario: Migration files are committed
- **WHEN** a contributor clones the repository
- **THEN** the migration files are present and `pnpm db:migrate` can build the schema without any generation step

### Requirement: Seeding is explicit and repeatable
Rooms and agents SHALL be created only by `pnpm db:seed`, never by a migration or by starting the API. Running the seed again SHALL NOT create duplicates.

#### Scenario: Starting the API does not seed
- **GIVEN** a migrated database with no data
- **WHEN** the API starts
- **THEN** the database still has no rooms and no agents

#### Scenario: Seeding twice
- **GIVEN** `pnpm db:seed` has been run
- **WHEN** `pnpm db:seed` is run again
- **THEN** the database still has one Room and three agents
- **AND** the conversations and messages already saved are kept
