---
name: git-commit
description: Create a git commit following Conventional Commit conventions. Use only when the user asks to commit changes or create a commit.
metadata:
  source: Adapted from CodelyTV/agent-harness (MIT license, author Codely)
  version: "1.0"
---

# Git commit

## When to use

Only when the user asks for a commit. Never commit on your own initiative, and never push unless the user asks for it.

## Context

If the user does not give the message, look at the changes to write it: `git status`, `git diff HEAD`, untracked files, the current branch and the recent commits.

## Task

Create a single commit that follows [`references/commit-messages.md`](references/commit-messages.md).

- Stage specific files by name. Do not use `git add -A` blindly.
- One logical change per commit. If the changes are unrelated, say so and propose splitting them.
- Do not commit secrets, `.env` files, or large binary files that are not tracked by Git LFS. Warn the user instead. Originals under `assets/` are tracked by LFS and are fine, but check with `git lfs ls-files` that they went through LFS.
- Write the message in English.
- If the work belongs to an OpenSpec change, mention its name in the body.

## Co-author

Add a co-author trailer at the end of the message:

```
Co-Authored-By: {tool} - {model.name} {model.version} ({model.reasoning_effort}) <{tooling_email}>
```

- `tool`: the AI coding tool, for example `Claude Code`.
- `model.name` and `model.version`: the model that made the change, for example `Claude Sonnet` and `5.5`.
- `model.reasoning_effort`: `low`, `medium` or `high`. Omit this part, with its parentheses, if you do not know it. Do not guess.
- `tooling_email`: `noreply@anthropic.com` for Claude Code.

If the user's own instructions give a different trailer format, follow the user's.
