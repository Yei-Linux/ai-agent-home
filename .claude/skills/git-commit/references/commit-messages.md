# Commit messages

## Convention

Every commit message follows the Conventional Commit format: `type[!]: summary`.

Benefits: a consistent, scannable history, filtering by type for changelogs and audits, and validation in CI.

## Format

```
type[!]: summary
  |  |      |
  |  |      +-> Imperative present tense. Lowercase first letter. No period at the end.
  |  |
  |  +-> Optional. Marks a breaking change.
  |
  +-> feat | fix | docs | style | refactor | perf | build | ci | chore | revert | test
```

## Types

Prefer the most specific type. For example `perf` over `refactor` for performance, `build` over `feat` for build system changes, `ci` over `build` for CI workflows.

- `feat`: a new feature.
- `fix`: a bug fix.
- `docs`: documentation only.
- `style`: formatting changes only (not visual design).
- `refactor`: a change that neither fixes a bug nor adds a feature.
- `perf`: a performance improvement.
- `build`: build system or external dependencies.
- `ci`: CI configuration and scripts.
- `chore`: other changes that do not touch source or tests.
- `revert`: reverts a previous commit.
- `test`: adding or correcting tests.

## Examples

Good:

```
feat: add newsletter subscription page
fix: prevent duplicate license assignments
docs: update README with new dev setup instructions
chore: bump a dependency from 1.0.0 to 1.1.0
perf: lazy-load course card images
```

Bad:

```
Added newsletter page            # no type, past tense, capitalized
feat: Add newsletter page.       # capitalized summary, period at the end
refactor: improve performance    # should be perf
```

## Body (optional)

Imperative present tense. Explain why the change was made, not what changed.
