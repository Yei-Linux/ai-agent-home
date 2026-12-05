# Feature 1: Content Creation Room — Research

Status: Planning (no implementation yet)
Scope: Research only. Video editing and voice are **out of scope** (done manually by the user).

## 1. Goal

Let a user research a topic inside a Content Creation Room using more than a bare LLM: **web search + page scraping + LLM**, producing a sourced, traceable `ResearchBrief`. The design must be custom per user and reusable by other agents/rooms.

## 2. Core principle

Agents are **configuration over a single generic runtime**, not one class per agent. Extensibility lives in four small interfaces:

| Interface | What it is |
|---|---|
| **Tool** | `{name, inputSchema, outputSchema, run(input, ctx)}` — an action. |
| **Provider** | Swappable implementation of a Tool kind (`search`, `scrape`). |
| **Step** | Unit of a workflow: `tool` (deterministic), `llm` (one call with output schema), or `agent` (tool loop). All `Step<In, Out>` with schemas. |
| **Artifact** | Typed, persisted output passed between steps/agents (`ResearchBrief`, `SourceDoc`, `Claim`). |

Skill vs Tool vs Capability: a *skill* is how to think/do (instructions + templates, loaded on demand); a *tool* is what can be executed; a *capability* is a package of tools + UI.

## 3. Agent definition (data, not code)

```
AgentDefinition {
  id, roomId, name, role
  instructions, model
  skills[], capabilityIds[], toolAllowlist[]
  knowledgeScopes[], approvalPolicy
  limits { maxSteps, maxTokens, timeout }
}
```

## 4. Research pipeline (fixed workflow)

```
Topic
 -> [llm]  PlanQueries      sub-questions + search queries
 -> [tool] web_search       N queries in parallel, dedupe URLs
 -> [llm]  SelectSources    rank by relevance/credibility, keep top K
 -> [tool] scrape           parallel, cached by URL+date, size limits
 -> [llm]  ExtractClaims    per document (map): claim + quote + URL
 -> [llm]  Synthesize       cross-check (reduce): contradictions, gaps
 -> Artifact: ResearchBrief
 -> (optional) [agent] Source Verification on critical claims
```

- Mechanical steps are deterministic (cheap, reproducible); the LLM is used only where judgment is needed.
- Request modes: `llm_only` (fast, no sources) / `search` (snippets only) / `deep` (search + scrape + extract). Same interface, different workflow.
- A free-form agent mode (Research Agent looping over search/scrape tools) can be added later for open questions.
- Model split: cheap model (Haiku) for parallel `ExtractClaims`, stronger model for `Synthesize`.

### Artifacts

- `SourceDoc { url, title, publishedAt, retrievedAt, markdown }`
- `Claim { text, sourceUrl, quote, retrievedAt, status: verified | unverified | contradicted }`
- `ResearchBrief { sections[], claims[], confidence, contradictions[], openQuestions[] }`

Every claim carries its source; a claim without one is marked `unverified`.

## 5. Customization (v1)

Decision: **Research Profile + selectable providers + generic HTTP/MCP adapter.**

- **Provider Registry**: each provider registers `{id, kind: search|scrape|llm, configSchema, run}`. The room/user picks which to use, with their own API key (BYO, stored encrypted).
  - Search: Tavily, Brave, Exa, SerpAPI, Claude native web search.
  - Scrape: Firecrawl, Jina Reader, Playwright + Readability, Claude native web fetch.
- **Generic adapters**: an `http` adapter (URL + headers + response mapping) and an **MCP** adapter let users plug in any search/scrape service without new code.
- **Fallback chain**: e.g. `search: [tavily, brave]`, `scrape: [jina, playwright]`.
- **Research Profile** (per room, editable): `{ mode, providers, maxSources, recencyBias, source allow/deny lists, citationStrictness, outputTemplate, language, model per step }`. Ship presets (history/true crime, current events, generic); topic is *custom*, not tied to one domain.
- **Out of v1**: UI workflow editor (enable/reorder steps). New Step types come from capabilities (code), consistent with "AI configures, doesn't arbitrarily extend the platform".

## 6. Security and quality

- Scraped content is **untrusted data** (prompt injection): never treated as instructions; the extraction LLM has no tools.
- Respect robots/ToS; timeouts, size limits, rate limits per provider.
- Generic HTTP/MCP adapters need: URL allowlist/SSRF protection, schema-validated responses, secrets never exposed to agents, user approval on first use.
- Per-agent tool allowlist, schema validation on every call, step/token limits, audit log.

## 7. Reuse by other agents

- Historical Analyst / Source Verification: same `web_search`/`scrape` tools, different step and skill.
- Chess/Dev: same abstractions with other tools (`analyze_position`, `run_terminal`) and other artifacts.
- New agent = new `AgentDefinition` (+ new Step/Provider only if needed). The Core does not change.

## 8. Multi-agent orchestration (later)

Supervisor/router per room, with sub-agents exposed as tools (`delegate_to_<agent>`) with isolated context. Content flow: Research -> Verify -> Script -> Storyboard (text/scene prompts only), passing typed artifacts and human approval points. Avoid free-form agent-to-agent chat initially.

## 9. Proposed updates to `use-cases.md` (pending)

- §2: add Workflow/Step, Artifact, Provider concepts.
- §2.3 / §3.4: agent = config (skills + tool allowlist) over one runtime; supervisor + explicit workflows.
- §8.5 Content Creation: mark video/voice/editing out of scope; detail *Content Research* capability (`web_search`, `scrape_page`, `extract_claims`, `synthesize_brief`; artifacts `ResearchBrief`, `Claim`).
- §10: reflect Research -> Verify -> Script -> Storyboard with artifacts.
- §12.1: add search/scrape providers. §12.4: scraped content untrusted, scraping limits.
- §13: add Content Research room as an early MVP phase.

## 10. Open questions

- Runtime base: Claude Agent SDK / Anthropic API tool use vs Vercel AI SDK / LangGraph.
- Are skills authored as files only, or also from the UI?
- Default providers to ship with (Tavily + Jina Reader suggested for fastest start).
