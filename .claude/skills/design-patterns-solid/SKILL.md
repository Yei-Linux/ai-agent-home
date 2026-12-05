---
name: design-patterns-solid
description: SOLID principles, design patterns and good design practices, with the patterns this project uses. Use when designing or refactoring modules, interfaces, registries, workflows or any structure that must stay maintainable as it grows.
---

# Design principles and patterns

Use these to make a design clear, not to decorate it. A pattern earns its place only when it removes a real problem in this code. Do not add one "just in case".

## SOLID

**S, Single Responsibility.** A module has one reason to change. If you describe it with "and", split it. Example: a service that validates, queries the database and sends email has three reasons to change.

**O, Open/Closed.** Add behavior by adding code, not by editing working code. Extend through interfaces and registries. Example: a new search provider is a new class behind the `Provider` interface, and the pipeline does not change.

**L, Liskov Substitution.** Any implementation of an interface must work wherever the interface is used, without surprises. An implementation that throws "not supported" for part of the contract breaks it. Make the interface smaller instead.

**I, Interface Segregation.** Prefer small, focused interfaces over one large one. A client should not depend on methods it does not use.

**D, Dependency Inversion.** High-level logic depends on abstractions, and details depend on them too. The domain defines the interface, the infrastructure implements it. Pass dependencies in (constructor or parameters) instead of creating them inside.

## Other principles

- **KISS.** The simplest design that meets the requirement.
- **YAGNI.** Do not build for needs that do not exist yet.
- **DRY, with judgment.** Remove duplicated knowledge, not code that merely looks alike. Wait for the third repetition before abstracting.
- **Composition over inheritance.** Combine small parts. Use inheritance only for a true "is a" relationship, and rarely.
- **High cohesion, low coupling.** Things that change together live together. Modules know as little as possible about each other.
- **Law of Demeter.** Talk to direct collaborators, not to the internals of their collaborators.
- **Separation of concerns.** Keep presentation, logic and data access apart.
- **Make illegal states unrepresentable.** Use types so invalid combinations cannot be built.

## Patterns used in this project

| Need | Pattern | Where it applies |
|---|---|---|
| Swap an implementation | **Strategy** | `Provider` (search, scrape, model) behind one interface |
| Integrate a foreign service | **Adapter** | HTTP and MCP adapters that expose an external service as a `Tool` |
| Find things by identifier | **Registry** | Capability registry and UI component registry |
| Build the right thing from a definition | **Factory** | Create a component instance or an agent from its definition |
| Represent an action as data | **Command** | UI actions such as `ui.open` and `ui.update` |
| React to things that happen | **Observer / events** | UI events from components to the orchestration layer |
| Chain processing stages | **Pipeline** | Research workflow: a sequence of `Step`s passing `Artifact`s |
| Hide data access | **Repository** | The only place that talks to the database |
| Add behavior around another | **Decorator** | Logging, retries, caching, rate limits around a tool or provider |
| Simplify a complex subsystem | **Facade** | One entry point over the agent runtime for the routes |
| Model allowed transitions | **State machine** | Agent state (idle, working, talking), job status |
| Provide dependencies | **Dependency injection** | Pass providers, clients and config in. No hidden globals |

## Architecture

- Keep the domain at the center. Domain code does not import frameworks, databases or SDKs. Infrastructure depends on the domain, never the other way around (ports and adapters).
- Keep layers one-directional. A lower layer never calls a higher one.
- Define module boundaries with a small public surface. Hide everything else.
- Keep the Core domain-independent. Domain behavior arrives as capabilities.

## Code smells that call for a refactor

- Long functions, deep nesting, many parameters.
- A class or module that does several unrelated things.
- Duplicated logic that changes in lockstep.
- A change that forces edits in many unrelated files (shotgun surgery).
- Long `if/else` or `switch` chains on a type, which usually want polymorphism or a map.
- Primitive values standing in for a concept (a string that is really an id, a status or a money amount).
- A module that knows too much about another one's internals.
- Flags that change what a function does. Split it into two functions.
- Comments that explain confusing code. Rename or restructure instead.

## Refactoring safely

- Have tests first. Change structure without changing behavior, in small steps.
- Do one kind of change at a time. Do not mix a refactor with a new feature in the same step.
- If you find a design problem outside your task, report it. Do not fix it silently.

## Before you finish

- Does each module have one clear reason to change?
- Can a new implementation be added without editing existing logic?
- Do dependencies point toward the domain?
- Did you add any pattern that solves no real problem? If so, remove it.
- Is the design as simple as it can be and still meet the requirement?
