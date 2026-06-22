# Pipeline Modes

Each mode answers a different question about where agentic test generation breaks down.
Running all three against the same flow and comparing `logs/runs.jsonl` is the point.

---

## Quick reference

| Mode | Stage | Browser? | Accessibility tree? | Iterative exploration? |
|---|---|---|---|---|
| `naive` | 1a | No | No | No |
| `snapshot` | 1b | Yes | Yes (initial load only) | No |
| `grounded` | 2 | Yes | Yes (per-step) | Yes |

```bash
npm run pipeline -- --url <url> --req <req-file> --mode naive
npm run pipeline -- --url <url> --req <req-file> --mode snapshot
npm run pipeline -- --url <url> --req <req-file> --mode grounded
```

---

## `naive` — Raw HTML, no browser

**What it does:** HTTP-fetches the page HTML, passes it directly to the writer. No browser
launched, no JavaScript executed, no accessibility tree.

**For a React/Vite SPA** the HTML is just `<div id="root"></div>` — the app hasn't
rendered. The model has to invent selectors from nothing.

**What you learn:**
- Establishes the floor: how bad is generation with zero browser context?
- Expected result: near-100% failure rate, almost entirely "element not found" errors
- Useful for: confirming that *some* grounding is necessary at all, and as the lowest
  comparison point in your failure taxonomy

**Failure categories you'll see:** hallucinated selectors, wrong locator strategy,
no dynamic content awareness.

---

## `snapshot` — Single accessibility-tree dump

**What it does:** launches a real browser via Playwright MCP, navigates to the URL,
takes **one accessibility-tree snapshot** of the initial page state, then passes that
raw dump to the writer. No interaction, no per-step snapshots.

**For multi-step flows** (timing, stale-ref) the snapshot only shows what's on screen
at load time — the results list, step-2 form, and modal content don't exist yet and
won't appear in the snapshot.

**What you learn:**
- Isolates the value of *iterative* exploration vs. just having the accessibility tree
- Snapshot mode should beat naive for single-step flows (elements are visible at load)
- Snapshot mode should still fail for flows where DOM changes mid-test (timing skeleton,
  step 2 of stale-ref, modal contents in focus-trap)
- The delta between snapshot and grounded = the value of step-by-step MCP exploration

**Failure categories you'll see:** missing mid-flow elements, stale selector assumptions,
timing errors (interacts with skeleton instead of waiting for results).

---

## `grounded` — Iterative MCP exploration (full pipeline)

**What it does:** the mapper agent navigates the page step-by-step, takes a snapshot
after each interaction, and builds a structured page map of elements observed at each
specific step. The writer uses that verified map — no guessing.

**What you learn:**
- This is the target ceiling for Stages 1–2
- Should eliminate hallucinated-selector failures and most mid-flow DOM-change failures
- Will still struggle with: disambiguation (3 elements with same name), timing races
  (if the mapper doesn't wait properly), and viewport bugs (off-screen elements in tree)
- The delta between snapshot and grounded = value of iterative exploration
- The remaining failures after grounded = what Stage 3 (RAG) and Stage 4 (execute loop)
  need to fix

**Failure categories you'll see:** ambiguous selectors (disambiguation flow),
viewport false positives (below-fold buttons), potentially timing issues.

---

## Planned future modes

| Mode | Stage | What it adds |
|---|---|---|
| `rag` | 3 | Retrieval from a vector store of prior passing tests — constrains generation to known-good selector patterns |
| `vision` | — | Screenshot → multimodal model, no accessibility tree; useful for comparison but expensive |

---

## Reading `logs/runs.jsonl`

Each run appends one JSON line:

```json
{
  "timestamp": "2026-06-17T...",
  "run_id": "uuid",
  "flow": "disambiguation",
  "mode": "grounded",
  "model": "claude-haiku-4-5-20251001",
  "pass": false,
  "fix_attempts": 3,
  "input_tokens": 24000,
  "output_tokens": 1800,
  "cost_usd": 0.0265,
  "latency_ms": 41200,
  "error": "...last playwright error output..."
}
```

To get a quick failure-rate summary by mode across all runs:

```bash
cat logs/runs.jsonl | jq -s 'group_by(.mode) | map({ mode: .[0].mode, runs: length, pass_rate: (map(select(.pass)) | length) / length })'
```
