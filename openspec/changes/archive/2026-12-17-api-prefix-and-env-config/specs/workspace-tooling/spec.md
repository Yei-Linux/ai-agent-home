# Spec Delta

## MODIFIED Requirements

### Requirement: Start everything in development
Running `pnpm dev` at the root SHALL start both apps. By default the web app SHALL be reachable at `http://localhost:3000` and the API at `http://localhost:3001`. The port of each app can be changed independently, as the `environment-config` capability describes.

#### Scenario: Development start
- **WHEN** `pnpm dev` is run at the root
- **THEN** `http://localhost:3000/` serves the home page
- **AND** `http://localhost:3001/api/health` responds with `200` and `{"status":"ok"}`
