# AI Workflow

How to build software with AI agents in a repeatable way. Written while building AI Agent House, and meant to be reused as a template for other projects.

## 1. The principle

**Chat is for thinking. Files are for remembering.**

A conversation gets lost, compacted, and is never seen by tomorrow's agent. Anything that matters must end up in a file.

```
CHAT                          FILES
explore, compare,       -->   decisions, requirements,
decide, ask                   conventions, status
(ephemeral)                   (durable, versioned)
```

## 2. Layers of context

Each layer answers a different question. Do not duplicate content between them.

| Layer | Where | Question it answers |
|---|---|---|
| Vision and architecture | `docs/APP.md`, `docs/APP-ARCHITECTURE.md` | What is it and how is it designed? |
| Rules and conventions | `CLAUDE.md`, `openspec/config.yaml` | How do we work here? |
| What is being built now | OpenSpec: `proposal`, `specs`, `design`, `tasks` | What, why, and what is left? |
| Status | `TASKS.md` | Where are we? |
| Code and tests | The repository | What is true? |

A common mistake is one huge file that holds everything, or the same rule repeated in several files.

## 3. The flow

```mermaid
flowchart TD
    A[Idea] --> B[Vision doc]
    B --> C[Explore and decide]
    C --> D[Record decisions in files]
    D --> E[Propose a small change]
    E --> F[Review the artifacts]
    F --> G[Apply: implement the tasks]
    G --> H[Verify: tests and review]
    H --> I[Archive: specs updated]
    I --> J[Update TASKS.md]
    J --> E
```

In OpenSpec terms: `/openspec-explore`, `/openspec-propose`, review, `/openspec-apply-change`, `/openspec-archive-change`.

## 4. Practices that pay off

- **Small, reviewable changes.** "Build the whole app" fails. "Add a health check" works. Keep each change small enough to review in one sitting.
- **Slice big features.** Split a large feature into slices, each with its own brief and its own change. Write the brief of the next slice only after the previous one is archived. See `AI-GUIDE.md`.
- **A checkable definition of done.** An agent that can run a test to see if it worked does much better than one that only believes it worked.
- **Review.** AI writes fast but does not replace verification. Use a reviewer, a human, or both.
- **Write the why, not only the what.** "We use pnpm workspaces" does not say if it is a whim or a decision. The reason, in `design.md`, protects it from being undone later.
- **Decide, then record.** A decision made in chat and not saved will be re-litigated in the next session.
- **Keep instruction files short.** The longer `CLAUDE.md` gets, the less of it is followed.

## 5. Architecture documentation

- Prefer **text diagrams** (Mermaid inside Markdown) over images. Text can be versioned, diffed and edited. An image has to be redrawn whenever the design changes.
- Use images only for visual design, such as a room mockup.
- Keep one document for the product and one for the technical architecture.

## 6. Agents and skills

An agent is **who** does the work. A skill is **how** it is done.

| | Agent (subagent) | Skill |
|---|---|---|
| What it is | A separate worker with its own context, tools and role | A package of instructions loaded into the conversation |
| Where it runs | In its own context window | In the context of the session that invokes it |
| What it returns | A summary of the result | Nothing. It changes how the reader works |
| Tools | Can be limited (a read-only reviewer) | Inherits the session's tools |
| Use it to | Delegate a whole task | Follow a procedure or convention |
| Lives in | `.claude/agents/name.md` | `.claude/skills/name/SKILL.md` |

Analogy: the agent is an employee with a desk and permissions. The skill is a manual any employee can open. An agent can use skills.

Use an agent to **isolate** work (clean context, different permissions, parallelism). Use a skill to **repeat a procedure** inside the conversation.

### Orchestration

The main session acts as the orchestrator: it receives a task, delegates to the right agent and gathers the results.

```mermaid
flowchart TD
    Main[Main session - orchestrator] --> API[api-developer]
    Main --> WEB[web-developer]
    Main --> REV[code-reviewer]
    Main --> TEST[tester]
```

Defined in `.claude/agents/`:

| Agent | Role | Tools | Model |
|---|---|---|---|
| `api-developer` | Backend, database, agent runtime | Read, Edit, Write, Bash, Grep, Glob | sonnet |
| `web-developer` | Next.js UI and the 3D scene | Read, Edit, Write, Bash, Grep, Glob | sonnet |
| `code-reviewer` | Reviews changes against specs and conventions | Read, Grep, Glob (read-only) | opus |
| `tester` | Writes and runs tests | Read, Edit, Write, Bash, Grep, Glob | sonnet |

The 3D scene sits with `web-developer` for now. Split it out when the 3D work grows.

### Skills for each agent

Skills live in `.claude/skills/`. Each agent's prompt tells it which ones to read.

| Skill | Purpose | Used by |
|---|---|---|
| `clean-code-typescript` | Clean, maintainable, scalable TypeScript | api, web, reviewer |
| `design-patterns-solid` | SOLID, design patterns used here, architecture, code smells | api, web, reviewer |
| `node-api-practices` | Layers, validation, reliability, jobs, data | api, reviewer |
| `nextjs-react-practices` | Server and client components, state, accessibility | web, reviewer |
| `r3f-3d-scene` | 3D scene, room layout, characters and animation, performance | web |
| `3d-asset-pipeline` | Preparing models from Artlist and Blender: normalize, optimize, manifest | web |
| `testing-practices` | Tests mapped to spec scenarios, deterministic tests | tester |
| `security-baseline` | Validation, authorization, secrets, untrusted content, SSRF | all |
| `git-commit` | Conventional Commits, one logical change per commit, only on request | main session |

The user-level skills `implementation-workflow` and `code-review` (in `~/.claude/skills/`) cover scope-controlled implementation and the review method. They are referenced, not copied.

### Where to find more skills

- `anthropics/skills` on GitHub: the official repository. It is mostly document skills and examples, and shows the format.
- `travisvn/awesome-claude-skills` and similar lists: community collections. Quality varies.

`git-commit` was adapted from [CodelyTV/agent-harness](https://github.com/CodelyTV/agent-harness) (MIT license) after reading it in full. The same repository has `deterministify`, which turns code conventions into lint rules. It is useful once there is code and a linter, so it is postponed.

Treat third-party skills as untrusted code. Read the whole `SKILL.md` and any scripts before adding one, and prefer adapting ideas to this project over copying files.

Things to know:

- Subagents do **not** see your conversation. Everything they need must be in files.
- If two agents edit the same files at once they overwrite each other. For parallel work, use separate git worktrees.
- The reviewer is read-only on purpose, so it can only give opinions and cannot change code.

## 7. Keeping context across sessions

No agent remembers between sessions on its own. What works is writing context to files that are always read:

- `CLAUDE.md` is loaded every session.
- OpenSpec artifacts are the shared memory. An agent that starts with "task 3 of change X" knows what to do without having seen anything before.
- Each agent's prompt tells it what to read first (`CLAUDE.md`, the change's specs, `design.md` and `tasks.md`).
- Personal preferences that apply to every project go in the user-level `CLAUDE.md` and in Claude's memory.

Rule of thumb: if a decision matters, it must be in a file and not only in a conversation.

### Managing the context window

Source: https://code.claude.com/docs/en/context-window

What loads before you type anything: `CLAUDE.md`, auto memory (`MEMORY.md`), MCP tool names and skill **descriptions** (a skill body loads only when it is used).

What survives `/compact`:

| Mechanism | After compaction |
|---|---|
| Project-root `CLAUDE.md` | Re-injected from disk |
| Auto memory | Re-injected from disk |
| Skill descriptions | Rebuilt and re-injected |
| Invoked skill bodies | Re-injected, capped at 5,000 tokens per skill and 25,000 in total. The end of a long skill is cut |
| Files read or edited | Up to five of the most recent are re-read |
| Rules with `paths:` frontmatter | Summarized away, reloaded when their trigger file is touched |
| **The conversation** | **Summarized. Detail is lost** |

What this means:

- Decisions made only in chat are lost. Decisions in files are reloaded. This is why decisions are written to `docs/`.
- Keep `CLAUDE.md` short. It is loaded every session, so every line costs.
- Write precise skill descriptions. They are the only part always loaded, and Claude uses them to decide when to use a skill.
- Put the most important instructions at the top of each `SKILL.md`.
- A rule that must survive compaction goes in the root `CLAUDE.md`, not in a `paths:` rule.
- Subagents do large reads in their own context window and return only a summary.
- Auto memory is for personal preferences and things the code does not show. Project rules go in `CLAUDE.md`.

Habits:

- `/compact focus on <topic>` before a long task, so the summary keeps what you choose.
- `/clear` when switching to unrelated work.
- `/context` shows what fills the window. `/memory` opens the memory files.
- `/autocompact` sets how full the window gets before automatic compaction.

## 8. Making agents write code like you

There is no magic tool that learns a personal style. What works is a combination:

1. **Have Claude read your existing projects** and write a conventions document (naming, structure, error handling, component organization). Put it in `CLAUDE.md` or a skill.
2. **Point to reference files.** A file of yours as a model beats a written description.
3. **Enforce the mechanical part with tools.** ESLint, Prettier and EditorConfig, plus a hook that runs them after each edit. These are never forgotten.
4. **Use the reviewer as a guardian.** It compares new code against the conventions.

## 9. Reusing this as a template

Copy these to start a new project already organized:

- `CLAUDE.md` skeleton: language, source of truth, workflow, hard rules, folders.
- `openspec/config.yaml` with the structure of `context`, `rules` and `operations`.
- `docs/` with `APP.md` (vision), `APP-ARCHITECTURE.md` and this file.
- `TASKS.md` with status checkboxes.
- `.claude/agents/` with the base agents above.
- `.gitignore`.

Things to adapt for each project: the product description, the hard rules, the stack, the agent prompts and the folder map.

Reusable across all projects, at user level:

- A personal `CLAUDE.md` in `~/.claude/` with your language, preferences and coding style.
- Skills and agents you repeat, such as code review and your conventions guide.

## 10. Order for a new project

1. Write the vision (`APP.md`) in plain language.
2. Initialize OpenSpec and fill `config.yaml` with constraints the code will not show.
3. Explore and decide the stack. Record it in the architecture document.
4. Write `CLAUDE.md` short and concrete.
5. Make the first change the smallest thing that runs, such as a hello world and a health check.
6. Set up the agents once there is code for them to work on.
7. Repeat the flow in section 3 for every change.
