# Guide

A short reference for working in this project. Details live in `AI-WORKFLOW.md` and `CLAUDE.md`.

## Workflow for each feature

```
think -> propose -> review -> decide -> apply -> verify -> archive -> commit
```

| Step | Command (in the Claude Code chat) | What happens |
|---|---|---|
| Think | `/openspec-explore` | Talk through the idea. Nothing is written. Then write the feature brief in `docs/features/`. |
| Propose | `/openspec-propose docs/features/<brief>.md` | Creates the change: proposal, specs, design, tasks. No code. |
| Review | Read `openspec/changes/<name>/` | Check scope and decisions. Fix with `/openspec-update-change`. |
| Decide | Check the `Agents` section of the brief against `tasks.md` | Agents or just the main session? See "Agents or just skills" below. |
| Apply | `/openspec-apply-change <name>` | Implements the tasks and checks them off. |
| Verify | `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check` | All must pass. Also run the app and check it by hand. |
| Archive | `/openspec-archive-change <name>` | Syncs specs to `openspec/specs/` and moves the change to the archive. |
| Commit | Ask for a commit | Uses the `git-commit` skill. Push yourself with `git push`. |

Then update `TASKS.md`.

### The propose command

The command only gives the path of the brief:

```
/openspec-propose docs/features/FEAT1-first-room.md
```

Everything else is in the brief: scope, skills to follow and the change name. If the change gets a name you do not like, add the name you want after the path.

### The feature brief

One file per feature in `docs/features/`. Settle the open questions before proposing.

```
# <Feature name>

Change name: <kebab-case-name>

## Goal
## Scope
## Out of scope
## Done when
## Skills to follow
## Agents
## Open questions
```

Skills to name, by type of work:

| Work on | Skills |
|---|---|
| API | `clean-code-typescript`, `design-patterns-solid`, `node-api-practices`, `security-baseline` |
| Web | `clean-code-typescript`, `design-patterns-solid`, `nextjs-react-practices`, `security-baseline` |
| 3D scene | `r3f-3d-scene`, plus the web ones |
| 3D models (Artlist, Blender) | `3d-asset-pipeline` |
| Tests | `testing-practices` |

Naming the skills puts them in `design.md` and the tasks, so whoever implements the change reads them.

The `Agents` section says whether the feature uses agents and which, for example:

```
## Agents
- api-developer: the API tasks
- web-developer: the screens
- code-reviewer: before archiving
```

Or `None. Main session only.` Decide it with the table in "Agents or just skills", and confirm it after reviewing `tasks.md`.

Once the change exists, its `proposal.md` and `design.md` are the source of truth. The brief stays as background.

Exception: a very small change can skip the brief. Give a name and its scope straight in the command.

### Big features: slices

A big feature is not one change. Split it into slices, each with its own short brief and its own change.

```
docs/features/
  FEAT2-room-content-research.md    general document: vision, shared design, plan of slices
  FEAT2-1-search-run.md             brief of slice 1  ->  one change
  FEAT2-2-scrape-extract.md         brief of slice 2  ->  one change
```

- **General document:** holds the whole picture and the shared decisions. It lists the slices as a plan, without detail. Slices do not repeat it, they point to it.
- **Slice brief:** uses the brief template above. One brief becomes one change: `/openspec-propose docs/features/FEAT2-1-search-run.md`.
- **First slice:** the smallest thing that works from end to end.
- **One at a time:** write the brief of the next slice only after the previous one is archived. Briefs written too early go stale.
- **Why:** each slice is reviewable in one sitting, leaves working software, and grows `openspec/specs/` gradually.

A feature can depend on another. Build the dependency first: `FEAT2` (research) needs `FEAT1` (the first room).

### Which kind of change

| Change | Needs a spec change? |
|---|---|
| New or changed behavior (a route, a screen, a rule) | Yes, a new change |
| Internal refactor with the same behavior (folders, structure) | No |

## Project commands

Run from the repository root.

```
pnpm install          # install dependencies
pnpm dev              # web on :3000 and API on :3001 (Ctrl+C to stop)
pnpm test             # all tests
pnpm lint             # ESLint
pnpm typecheck        # TypeScript
pnpm format           # fix formatting
pnpm format:check     # check formatting
```

OpenSpec, read-only:

```
openspec list                              # active changes
openspec list --specs                      # main specs
openspec status --change <name>            # artifact progress
openspec validate <name> --strict          # check a change
```

## Skills

Skills are instructions Claude loads when they apply. Project skills are in `.claude/skills/`.

- **Workflow skills** (`/openspec-*`, `git-commit`): you invoke them. Use them as shown above.
- **Practice skills** (`clean-code-typescript`, `design-patterns-solid`, `node-api-practices`, `nextjs-react-practices`, `r3f-3d-scene`, `3d-asset-pipeline`, `testing-practices`, `security-baseline`): Claude can load them on its own from their descriptions, but this is not guaranteed. To make sure, name them in the propose (see above) or ask for one directly. The agents are told which ones to read.
- To add one, create `.claude/skills/<name>/SKILL.md` with a precise `description`. Put the most important rules first.

## Agents

Agents are workers with their own context, in `.claude/agents/`: `api-developer`, `web-developer`, `code-reviewer` (read-only), `tester`.

### Agents or just skills?

Skills are knowledge and always apply. An agent is about delegating work. Decide at the **Decide** step, looking at `tasks.md`:

| Situation | Use |
|---|---|
| Small change, one area, tasks depend on each other | Main session with skills. No agents. |
| API and web tasks that do not depend on each other | `api-developer` and `web-developer`, in parallel |
| Heavy reading or research that would fill the context | An agent, so only a summary comes back |
| Security, architecture or many files changed | `code-reviewer` before archiving |
| Many scenarios to cover | `tester` |

Rule of thumb: start without agents. Add one when the work is parallel, large, or needs an independent review.

Examples in this project:

| Case | Use |
|---|---|
| `first-room`: API and screens, once the routes are defined in the specs | `api-developer` and `web-developer` in parallel |
| Auth or permissions (room isolation) | `code-reviewer` before archiving |
| Research pipeline (`FEAT2`) | `tester` with fake providers, and `code-reviewer` |
| Small changes: `/api` prefix, env variables, a fix, a folder refactor | Main session with skills |
| Tasks that depend on each other (schema, then endpoints, then screen) | Main session |
| One area only, such as the 3D scene | One agent or the main session |
| Docs, Blender scripts, assets | Main session |

Start with `code-reviewer` on `first-room`: it is read-only, so it cannot break anything.

- Different folders can run in parallel. Install dependencies once at the end.
- Delegate by task group, for example "use api-developer for tasks 2.x".
- Agents do not see the conversation or remember anything. They only know what is in the files they read (`CLAUDE.md`, the skills, the change files) and in the task you give them. So decisions must be in files.
- The agents have not been run on a real task yet. `project-scaffold` was built in the main session.

## Keep context healthy

- Decisions go in files, not only in chat.
- `/compact focus on <topic>` before a long task. `/clear` when switching topics.
- One change at a time.
