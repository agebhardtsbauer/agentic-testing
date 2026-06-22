# Agentic Test Pipeline — Learning Plan & Demo Project

## Part 1: Subject Learning Plan

**Goal:** understand *why* agentic test generation fails on real websites, and which mitigations actually move the needle, well enough to discuss it credibly in an interview — not just "I built a thing that works."

### Core concepts, in the order they actually matter

**1. Grounding: what the agent "sees" determines everything else.**
Three options exist — raw HTML, screenshots/vision, or the accessibility tree. Vision-based approaches need expensive multimodal calls and struggle with coordinate ambiguity. Raw HTML is verbose and unfiltered. The accessibility tree (what screen readers use) gives a structured, token-cheap, semantic view — role, name, state — and is what Playwright MCP serializes via `browser_snapshot`. This is the single highest-leverage concept: a published comparison found standard LLM generation against a page hit ~30% execution success, while grounding generation in actual retrieved DOM/accessibility structure pushed that to ~90%. Read: Playwright MCP docs, the "Autonomous QA Agent" RAG paper (arXiv 2601.06034).

**2. Grounding isn't free of its own failure modes.**
Accessibility-tree snapshots return *every* element in the DOM regardless of viewport — a real, filed bug (Playwright MCP issue #39955) where off-screen footer links show up as valid interactive elements and cause agents to generate tests against things a user could never click without scrolling first. Lesson: filtering (viewport visibility, dedup, strip decorative nodes) matters as much as the grounding mechanism itself.

**3. Verifiability is the organizing idea for where agents succeed or fail.**
Karpathy's framing (Sequoia AI Ascent 2026): AI automates fastest in domains where output can be verified. Multi-step UI flows are hard to verify mid-process — you only know if a test is "right" by actually running it. This is *why* an execute-and-verify loop (run the generated test for real, feed pass/fail back) is structurally important, not just a nice-to-have. It turns test generation into a verifiable-reward problem instead of a "does this look plausible" problem.

**4. Retrieval (RAG) vs. grounding are different mechanisms — don't conflate them.**
Grounding = constraining what the model can reference to what's actually on the current page (accessibility snapshot). RAG = retrieving from a *separate* knowledge store (a vector DB of prior passing tests, component docs, known-good selector patterns) to inform generation. Both reduce hallucination, but they solve different problems and are worth building as separate, nameable pieces of the system.

**5. Model choice for agentic tool use is a reliability question first, a price question second.**
Cheap-tier models are not interchangeable for tool-calling. Comparisons consistently flag Claude Haiku 4.5 as the strongest cheap option specifically for multi-step agentic orchestration and "Computer Use," while Gemini Flash variants win on raw context size and per-input-token cost, and GPT-4o-mini wins on zero-friction OpenAI-native simplicity. For a tool-calling-heavy loop (Playwright MCP), reliability is the actual bottleneck — a model that occasionally malforms a tool call breaks the step, not just the answer quality.

**6. Token cost in MCP-driven agents is dominated by context accumulation, not model price.**
Benchmarked at ~114K tokens for a typical MCP browser task vs. ~27K for a CLI/snapshot-on-disk approach — the gap is almost entirely stale page snapshots from earlier navigation steps sitting uselessly in context. Pruning/summarizing old snapshots before adding new ones is a bigger cost lever than model selection.

**7. Orchestration tooling: LangChain/LangGraph vs. n8n are different layers, not competitors.**
LangChain/LangGraph = code-first library for building the LLM logic itself (chains, agents, tool composition) — you embed it in your own service. n8n = visual workflow automation (triggers, webhooks, SaaS integrations), with some prebuilt AI nodes that lean on LangChain patterns internally. They're often used *together* in production (n8n orchestrates triggers/integrations, LangChain/custom code handles the reasoning core). For a small, fixed number of custom pipeline stages, hand-rolling the orchestrator beats both — more debuggable, better interview signal, no framework lock-in for something this size.

**8. Prompt versioning, evaluation, and observability are mostly a logging discipline, not new infrastructure.**
If every pipeline run logs which prompt version was used, what it cost, and whether it passed, you get "evaluation tooling" and "cost tracking" for nearly free — it's a schema decision made early, not a separate system bolted on later.

### Suggested reading/reference order
1. Playwright MCP docs + GitHub README (accessibility tree mechanics)
2. Playwright MCP issue #39955 (viewport filtering failure mode)
3. The RAG-grounded Selenium/test-generation paper (concrete before/after numbers)
4. Karpathy's verifiability framing (Sequoia AI Ascent 2026 talk/coverage)
5. LangChain vs. n8n comparison pieces (for the "different layers" mental model)

---

## Part 2: Demo Project Plan

**Goal:** produce real, staged, falsifiable data on agentic test-generation failure modes against a toy app you control, well-documented enough to serve as a portfolio piece and an interview talking point. The *progression and the data* are the deliverable — not a polished final system.

**Non-goals (for now):** production deployment, full Accelerant-JD feature parity, fully autonomous CI gating with no human review.

### Architecture overview
- **Orchestrator:** hand-rolled TypeScript state machine (no LangChain/n8n for the core loop)
- **Browser interface:** Playwright MCP (accessibility-tree based, not vision)
- **Model:** Claude Haiku 4.5 — best cheap-tier reliability for tool-calling/agentic orchestration; use prompt caching for the repeated system prompt + MCP tool schemas
- **Target app:** small React app you build and control, with a feature flag for simulating a "code change"
- **Run location:** local for now (Z97-E box or wherever's convenient) — keep config in env vars from day one (API keys, model name, app base URL) so containerizing for the Pi/home server later is a non-event

### Toy app spec
4–5 routes/flows max, seeded with specific, known failure modes so results are explainable rather than random:
- **Disambiguation:** 3 visually distinct buttons with identical accessible names
- **Timing:** a list that renders a skeleton/loading state before real content arrives
- **Viewport:** a "see more" section below the fold containing interactive elements (reproduces the real Playwright MCP viewport bug)
- **Focus trapping:** a modal that removes background elements from tab order while open
- **Stale references:** a multi-step form where an element's id/test-id changes between steps

**Feature flag mechanic:** one env var or query param (`FEATURE_FLAG=on|off`) controls two variants of the same visual component — e.g., flag off renders `<button id="submit-btn">`, flag on renders the same-looking control as a styled `<div role="button">` with a different test-id/class. Same routes, same flows, one boolean controls DOM shape. This is what powers the Stage 5 mutation/self-healing test below.

Build once, version-control it, don't modify it once Stage 1 starts — every later stage runs against the identical app so results are comparable.

### Staged plan — each stage answers one falsifiable question

| Stage | What changes | Question it answers |
|---|---|---|
| **1. Naive baseline** | Raw HTML or screenshot → free-form Playwright generation, no execution check | What does failure actually look like before any mitigation? (Build a failure taxonomy from ~20–30 runs across the seeded flows — this taxonomy is the rubric for every later stage.) |
| **2. Accessibility-tree grounding** | Swap to Playwright MCP snapshots + viewport filtering | Which failure categories does structured/filtered grounding eliminate vs. leave untouched? (Prediction to test: should crush off-screen/hallucinated-element errors, do little for disambiguation or timing errors.) |
| **3. RAG retrieval** | Add a real vector store (Chroma or Qdrant, self-hosted) holding prior passing tests / known-good selector patterns; constrain generation to retrieved, real elements | Does constrained generation close the disambiguation gap Stage 2 left open? |
| **4. Execute-and-verify loop** | Critic actually runs the generated test in a real browser, feeds failure back for one repair attempt | What fraction of remaining failures self-heal with one retry — and does the repair loop introduce its own failure mode (a test "fixed" by an assertion that happens to pass rather than one that's correct)? |
| **5. Mutation / self-healing test** | Flip the feature flag on the toy app (simulated code change), rerun the best pipeline from Stage 4 against existing tests | Does the test break cleanly, self-heal correctly, or silently pass on the wrong thing? (This is the actual "reduces maintenance cost" claim the industry pitches — now with real data instead of a slide.) |

### Logging schema (flat JSON-lines or SQLite — keep it boring and queryable)
Per attempt: flow name, stage, prompt version used, raw context size (tokens), selector/ref chosen, whether it resolved to a real element, whether that element was visible/interactable, pass/fail on execution, error category (from Stage 1's taxonomy), retry count, $ cost (tokens × model price), wall-clock latency.

This single schema is what produces every comparison you need (failure rate by stage, error-category breakdown by stage, cost/latency by stage) and, with almost no extra work, doubles as the "prompt evaluation" and "cost tracking" artifacts if you ever want to talk about this project in AI-platform-engineering terms rather than pure QA terms.

### Reusability framing (cheap to do, worth doing)
Design the Context Gatherer, the RAG retrieval module, and the critic/repair loop with interfaces that aren't hardcoded to "write a Playwright test" — the repair loop especially should be expressible generically as "run candidate output → score it → retry with feedback." Say so explicitly in the README. Costs nothing extra to build this way if you do it from the start; turns "a test-generation tool" into "reusable agent components, demonstrated via test generation."

### Optional stretch additions
- **Cost dashboard:** tiny HTML page charting the logged $ cost/latency data — falls out of the logging schema almost for free
- **n8n trigger:** build the trigger-and-notify path (webhook kicks off a run, posts the result to Slack/ntfy) as a real n8n workflow rather than code — a half-day task that gives genuine n8n experience
- **Prompt versioning:** store each stage's prompt as a versioned file (`context-gatherer.v1.txt`, `v2.txt`) with the version logged per run — turns the staged comparison into formal prompt evaluation

### Timeline estimate
Roughly 3–4 weeks of evenings end to end, including the writeup. The writeup (staged results, failure-trace screenshots, root-cause explanations) is not optional — it's what makes this read as a systems investigation rather than another agent-wraps-an-API demo.

### Portfolio writeup checklist
- [ ] Toy app + seeded failure modes, documented
- [ ] Stage 1 failure taxonomy (the rubric)
- [ ] Stage-by-stage before/after numbers (failure rate, cost, latency)
- [ ] Honest discussion of what *didn't* improve at each stage, not just what did
- [ ] Stage 5 mutation-test result (the maintenance-cost claim, tested)
- [ ] Design note on reusability (components, not a one-off script)
- [ ] Clean-room note: own target app, own naming/prompt conventions, no overlap with employer IP

---

## Appendix: Personal automation project ideas (n8n-friendly side track)
Different goal (personal usefulness, n8n practice) — not part of the portfolio project above, but reuses the same ntfy-notification pattern already running on the Pi:
- **Price tracker:** schedule trigger → HTTP fetch → LLM price extraction → threshold check → ntfy notify (textbook n8n shape, near-zero custom code)
- **Email digest:** Gmail trigger → LLM categorize/summarize → ntfy/Slack output
- **RSS digest:** pull several feeds daily, dedupe overlapping stories, push one summary instead of many notifications
- **Log triage:** tail a log file, cluster errors by similarity, only notify on genuinely new issues
- **Morning brief:** tomorrow's calendar + weather + rough commute → one overnight summary notification
