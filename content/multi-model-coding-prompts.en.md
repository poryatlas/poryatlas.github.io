{
  "title": "Designing Coding-Agent Prompts for 2026 Reasoning Models: Critical Paths, Operating Modes, and Field Observations",
  "summary": "Reusable, language-agnostic prompts for multi-model coding workflows: critical-path tradeoffs, four operating modes, seven utilities, and observations from two development environments.",
  "date": "2027-01-01",
  "tags": []
}

<p class="lead-note">For public review. Comments, replications, and counter-evidence are welcome.</p>

## Summary

This article describes a set of reusable prompts for multi-model coding workflows and explains the engineering reasoning behind each rule. It covers four operating profiles (balanced, quality-first, speed-first, and cost-first), seven standalone utility prompts, and a small set of composable modifiers. The prompts are language-agnostic and separate a replaceable model-routing block from the workflow logic so they can be adapted across hosts and model families.

The central claims are intentionally modest. In long agentic sessions with high prompt-cache reuse, execution behavior—not prompt length—is the primary candidate driver of runtime waste, a hypothesis that still requires paired benchmarking to rank. Parallel execution pays off only when the critical-path saving exceeds the incremental coordination overhead, and published benchmarks include coding settings where multi-agent variants underperform a single agent. Finally, bounded loops need explicit, non-resetting counters that finish and verify the last permitted attempt before stopping. Every claim below is paired with its evidence and its limits; where we have only field observations, we say so.

<nav class="toc" aria-label="Table of contents">
<p class="toc-title">Contents</p>
<ol>
<li><a href="#1-motivation-and-design-goals">Motivation and Design Goals</a></li>
<li><a href="#2-where-runtime-cost-likely-goes">Where Runtime Cost Likely Goes</a></li>
<li><a href="#3-control-plane-details-and-portability">Control-Plane Details and Portability</a></li>
<li><a href="#4-multi-model-collaboration-evidence-and-policy">Multi-Model Collaboration: Evidence and Policy</a></li>
<li><a href="#5-operating-modes">Operating Modes</a></li>
<li><a href="#6-the-four-workflow-profiles">The Four Workflow Profiles</a></li>
<li><a href="#7-utility-prompts-and-modifiers">Utility Prompts and Modifiers</a></li>
<li><a href="#8-observations-from-two-development-environments">Observations from Two Development Environments</a></li>
<li><a href="#9-limitations-and-how-to-evaluate-these-prompts">Limitations and How to Evaluate These Prompts</a></li>
<li><a href="#10-references">References</a></li>
</ol>
</nav>

---

## 1. Motivation and Design Goals

Consider two independent tasks that each take ten minutes. Run serially, they take twenty minutes. Run in parallel, the elapsed time is the longer branch plus the *incremental* elapsed overhead introduced by parallelism: freezing a shared contract, preparing isolated checkouts, merging, and re-running integration checks. If that incremental overhead is twelve minutes, the parallel plan takes twenty-two minutes and also pays the token cost of a second agent context. (Waiting for the slower branch is already accounted for by taking the maximum and must not be counted twice.)

<figure class="diagram">
<svg xmlns="http://www.w3.org/2000/svg" width="690" height="340" viewBox="0 0 690 340" role="img" aria-labelledby="fig1-title-en">
<title id="fig1-title-en">Critical-path comparison of serial versus parallel execution</title>
<defs>
  <pattern id="hatch-red-en" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(32)">
    <path d="M0 0V6" stroke="var(--d-red)" stroke-width="1" opacity="0.16"/>
  </pattern>
</defs>
<rect width="690" height="340" fill="var(--d-bg)"/>
<rect x="22" y="18" width="20" height="2.2" rx="1" fill="var(--d-red)"/>
<text x="48" y="23" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600" letter-spacing="1.1">FIG 1 · CRITICAL-PATH ARITHMETIC</text>
<text x="22" y="48" fill="var(--d-ink)" class="t-serif" font-size="19.5" font-weight="500">When Parallelism Loses to Serial Execution</text>
<line x1="22" y1="62" x2="668" y2="62" stroke="var(--d-rule)" stroke-width="1"/>
<line x1="116" y1="76" x2="116" y2="254" stroke="var(--d-faint)" stroke-width="1"/>
<text x="116" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">0m</text>
<line x1="215.2" y1="76" x2="215.2" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="215.2" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">5m</text>
<line x1="314.3" y1="76" x2="314.3" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="314.3" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">10m</text>
<line x1="413.5" y1="76" x2="413.5" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="413.5" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">15m</text>
<line x1="512.7" y1="76" x2="512.7" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="512.7" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">20m</text>
<line x1="592" y1="76" x2="592" y2="254" stroke="var(--d-faint)" stroke-width="1" stroke-dasharray="3 4"/>
<text x="592" y="270" text-anchor="middle" fill="var(--d-muted)" class="t-mono" font-size="11">24m</text>
<line x1="512.7" y1="76" x2="512.7" y2="254" stroke="var(--d-muted)" stroke-width="1" stroke-dasharray="2 3" opacity="0.65"/>
<text x="22" y="109" fill="var(--d-ink)" class="t-sans" font-size="13.5" font-weight="600">Serial</text>
<text x="22" y="126" fill="var(--d-muted)" class="t-mono" font-size="11">Σ Tᵢ</text>
<rect x="116" y="92" width="198.3" height="38" rx="4" fill="var(--d-sea-bg)" stroke="var(--d-sea)" stroke-width="1.25"/>
<text x="215.2" y="115" text-anchor="middle" fill="var(--d-sea)" class="t-sans" font-size="12.5" font-weight="600">Task A · 10m</text>
<rect x="314.3" y="92" width="198.3" height="38" rx="4" fill="var(--d-teal-bg)" stroke="var(--d-teal)" stroke-width="1.25"/>
<text x="413.5" y="115" text-anchor="middle" fill="var(--d-teal)" class="t-sans" font-size="12.5" font-weight="600">Task B · 10m</text>
<text x="522.7" y="116" fill="var(--d-ink)" class="t-mono" font-size="13" font-weight="600">20m</text>
<text x="22" y="182" fill="var(--d-ink)" class="t-sans" font-size="13.5" font-weight="600">Parallel</text>
<text x="22" y="199" fill="var(--d-muted)" class="t-mono" font-size="10.5">max(Tᵢ) + ΔT</text>
<rect x="116" y="156" width="198.3" height="32" rx="4" fill="var(--d-sea-bg)" stroke="var(--d-sea)" stroke-width="1.25"/>
<text x="215.2" y="176" text-anchor="middle" fill="var(--d-sea)" class="t-sans" font-size="12" font-weight="600">Task A · 10m</text>
<rect x="116" y="194" width="198.3" height="32" rx="4" fill="var(--d-teal-bg)" stroke="var(--d-teal)" stroke-width="1.25"/>
<text x="215.2" y="214" text-anchor="middle" fill="var(--d-teal)" class="t-sans" font-size="12" font-weight="600">Task B · 10m</text>
<rect x="314.3" y="156" width="238.0" height="70" rx="4" fill="var(--d-red-bg)"/>
<rect x="314.3" y="156" width="238.0" height="70" rx="4" fill="url(#hatch-red-en)" stroke="var(--d-red)" stroke-width="1.35"/>
<text x="433.3" y="185" text-anchor="middle" fill="var(--d-red)" class="t-sans" font-size="12.5" font-weight="600">Incremental Overhead ΔT · 12m</text>
<text x="433.3" y="205" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="10.5">contract · worktrees · merge · recheck</text>
<text x="562.3" y="188" fill="var(--d-red)" class="t-mono" font-size="13" font-weight="600">22m</text>
<text x="562.3" y="205" fill="var(--d-red)" class="t-mono" font-size="11">+2m slower</text>
<rect x="22" y="286" width="646" height="38" rx="4" fill="var(--d-card)" stroke="var(--d-rule)" stroke-width="1"/>
<text x="36" y="309" fill="var(--d-ink)" class="t-mono" font-size="12" font-weight="600">Break-even: ΔT &lt; min(T₁, T₂)</text>
<line x1="268" y1="295" x2="268" y2="315" stroke="var(--d-rule)" stroke-width="1"/>
<text x="282" y="309" fill="var(--d-text)" class="t-sans" font-size="12">Parallel also pays a 2nd agent context &amp; token budget.</text>
</svg>
<figcaption><strong>Figure 1.</strong> Serial time equals the sum of branches, while parallel time equals the slowest branch plus incremental coordination overhead ΔT. Parallelism wins on wall-clock time only when ΔT is smaller than the shorter branch.</figcaption>
</figure>

Similar counterintuitive tradeoffs appear throughout prompt design for coding agents: system prompts that try to anticipate every edge case, or workflows that parallelize by default once a task looks large. The prompts in this article were designed against five goals:

1. High execution efficiency and low total cost.
2. Full use of model capability with low cognitive load for the human operator.
3. Low end-to-end token waste, accounting for runtime behavior as well as prompt text.
4. A shorter critical path through sound task decomposition and genuine concurrency.
5. An explicit, switchable operating mode: balanced, quality-first, speed-first, or cost-first.

Five architectural commitments remain fixed throughout and are not re-argued in each section:

- **Fail-stop instead of silent fallback.** When a model, provider, quota, permission, or resource fails, the workflow stops and asks. It never switches model, provider, reasoning effort, or service tier on its own.
- **No black-box composite modes.** Modes that embed their own planning or long-running loop (for example, orchestrator models or persistent reasoning modes) are excluded, because layering them under an explicit workflow creates two competing control loops with opaque cost.
- **Runtime verification belongs to acceptance criteria.** End-to-end or runtime checks are defined per task rather than assigned to a standing role.
- **A clean Coordinator.** The coordinating model plans, delegates, coordinates integration, and gates; it delegates implementation, merge-conflict resolution, and fixes so its own context stays compact.
- **Language-agnostic prompts.** The prompts contain no instruction about reply language. Most frontier models follow the user's language by default, and users who need a strict guarantee can set reply language in their host or conversation settings without hardcoding it into shared prompts.

---

## 2. Where Runtime Cost Likely Goes

### 2.1 Execution behavior versus prompt length

In long agentic sessions, repeated system prefixes are typically served from a prompt cache. In the two environments examined in Section 8, the aggregate cached-input share over seven days was about 97% in both cases. Aggregate cache shares do not measure the marginal cost of any single instruction or prove which factor dominates total spend, but they motivate testing execution behavior before obsessing over minor prompt trimming:

| Candidate waste source | Typical symptom | Design response |
|---|---|---|
| Verbose return payloads and worker context bloat | Delegated executors return dozens of lines of narration; reviewers return long walkthroughs; a worker with a broad scope reads excessive logs and triggers mid-task compaction | Read-only mapping before work in large unfamiliar repositories; one bounded deliverable per executor; executor replies capped at five lines; reviewers return verdicts and evidence only |
| Implicit high effort and repeated checks | An omitted effort parameter falls back to a high default; each parallel worker runs the full test suite and the suite runs again after integration | Explicit low-effort settings; focused checks per worker, with the full required suite run once per integrated candidate |
| Rework and unbounded loops | Over-designed work completed before human review; failing code sent to review; open-ended "fix until clean" loops that fail to converge | Design approval before gated work; checks before review; explicit, non-resetting limits on fix batches and review starts |
| Prefix instability | Changing reasoning level mid-session where unsupported; keeping mutually exclusive configuration options in one prompt | One pre-compiled profile per session; keep reusable prefixes stable; place shared context before task-specific scope |
| Negative-return decomposition | Coordination overhead exceeds the parallel saving; a sub-30-second task still pays for a full dispatch-and-return cycle | Decide by critical path; default to a single executor for small or tightly coupled work |

Caching behavior differs across providers. Google's caching documentation states that changing `thinking_level` invalidates the previously cached prefix in its described serialization, whereas OpenAI's prompt-caching guide describes partial prefix reuse and supported parameter updates that preserve earlier cache eligibility. The portable rule is to keep reusable prefixes stable and measure cache behavior on your actual endpoint. Placing shared contracts before task-specific scope is good layout discipline, but concurrent workers starting cold are not guaranteed to hit one another's cache, and prompts should never be padded merely to cross a caching threshold.

### 2.2 Standing instruction files carry a cost

*Evaluating AGENTS.md* (v3) reports that repository context files increased average inference cost by more than 20% across its tested settings, including developer-authored files, largely because agents followed the extra rules and explored more. The paper did not isolate file length or validate a specific rule set, but the finding supports a clear rule of thumb: every standing instruction must justify its exploration cost, and constraints already enforced by the host or model defaults should be removed.

### 2.3 Capability and cognitive load

On the model side, Anthropic's context-engineering guidance recommends writing instructions at an appropriate level of abstraction: define the goal, role boundaries, observable acceptance criteria, and stopping conditions without micromanaging implementation steps. Google's prompting guide notes that brief reasoning cues can improve reasoning-heavy tasks at some additional cost; for routine coding, clear structural constraints matter more. Explicitly permitting an advisor to challenge assumptions and permitting a reviewer to report zero findings are intended to counter sycophancy and manufactured defects.

On the human side, cognitive load is driven largely by frequent interruptions and by having to choose among options generated for symmetry rather than substance. The prompts therefore batch material decisions into one short message with recommended defaults, leave reversible details to the Coordinator, and present alternatives only when tradeoffs differ materially.

---

## 3. Control-Plane Details and Portability

### 3.1 Host parameters versus provider APIs

The example routing in this article reflects the model catalog and parameter defaults observed in one desktop orchestration host in December 2026. Host keys and defaults differ from direct provider APIs; verify the effective parameters on your own entry point before use.

| Observed detail | Consequence if ignored | Handling in the prompts |
|---|---|---|
| `gemini-helium` defaulted to `high` in our host and exposed no `minimal` level; the direct [Gemini API](https://aistudio.google.com/docs/thinking) (`thinking_level`) supports `minimal` | An Explorer launched without an explicit level runs at `high` | Pass an explicit `low` (or `minimal` on the direct API) |
| The `ultrafast` option of `gpt-6.2-sol` is a service tier (`service_tier` in [OpenAI's API docs](https://developers.openai.com/api/docs/guides/ultrafast-mode)), not a reasoning effort | Passed as effort by mistake, or enabled unintentionally in cost-controlled runs | Used only in Profile C with prior approval; excluded in Profile D |
| `gemini-4-carbon` is capped at `high` (host default `high`; direct API default `medium`) | A strict review requiring `xhigh` fails or is silently downgraded | Strict review uses `gemini-4-neon` at `xhigh` |
| Composite modes (orchestrator models, persistent reasoning) | Two competing control loops and opaque cost | Excluded; only single-pass fixed effort levels are used |

### 3.2 Instruction files across hosts

The global base rules in Section 7.7 are designed for an always-loaded instruction file. Discovery rules and precedence vary by host and version:

| Host | Instruction file | Documentation |
|---|---|---|
| Codex | `AGENTS.md` | [Codex AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md/) |
| Claude Code | `CLAUDE.md` | [Claude Code memory](https://code.claude.com/docs/en/memory) |
| Gemini CLI | `GEMINI.md` (configurable) | [Gemini CLI context files](https://geminicli.com/docs/cli/gemini-md/) |
| OpenCode | `AGENTS.md` and configured rules | [OpenCode rules](https://opencode.ai/docs/instructions/) |

Avoid loading the same global rule text twice (for example, in both user and repository files).

### 3.3 Routing is replaceable

Each profile isolates its model identifiers and effort levels inside a `Routing` section. Swap only the model IDs and supported effort values for your own stack while keeping the role constraints (such as explicit `low` for Explorers, single-session caps in Profile D, and cross-provider review requirements in Profile B). Section 6.5 shows single-provider adaptations.

---

## 4. Multi-Model Collaboration: Evidence and Policy

### 4.1 What the evidence says about parallel agents

*Towards a Science of Scaling Agent Systems* (Google Research and MIT, v3, 260 configurations) demonstrates that task structure determines whether multi-agent systems help or hurt. In [§4.2, Main Results](https://arxiv.org/html/2512.08296v3#S4.SS2), a centralized architecture improved relative performance by 80.8% on a decomposable financial-reasoning benchmark, whereas multi-agent variants dropped roughly 39% to 70% on sequential PlanCraft planning—and **all four multi-agent variants declined by 2.1% to 14.9% on SWE-bench Verified**. In [Table 5](https://arxiv.org/html/2512.08296v3#S4.T5), trajectory-level error amplification relative to a single agent (1.0×) reached 17.2× for independent agents and 4.4× for centralized coordination: centralization reduces error amplification without eliminating it. Neither set of metrics measures elapsed wall-clock time, and the paper also notes diminishing returns once a single agent already performs strongly.

Industry accounts also diverge. Cognition's follow-up favors a single code writer, using extra agents for reading, planning, and review. Cursor's report explores large-scale multi-agent coding with planners and workers. We adopt a conservative middle ground: **default to one Executor**, and launch small parallel waves only behind frozen interface contracts with a single integrating Executor. Starting at two or three writers per wave is a local hypothesis informed by Section 8, not a benchmarked optimum.

For independent tasks, the critical-path test from Section 1 is:

> serial time ≈ Σ Tᵢ  
> parallel time ≈ max(Tᵢ) + ΔT

where ΔT is the incremental elapsed overhead of parallelism (dispatch, contention, integration, and re-checking). For uneven dependency graphs, compare serial time against the resource-constrained schedule plus ΔT, counting each delay once.

### 4.2 Conditions for safe parallel work

1. **Disjoint files do not guarantee semantic independence.** Two checkouts that edit separate files and merge cleanly can still violate a shared invariant together. Freeze shared contracts before work starts, assign one owner per shared contract, and require contract changes to be approved before proceeding.
2. **Isolate shared writable resources.** Git worktrees give each checkout an independent working tree, index, and `HEAD`, while sharing the object database, most references, and (by default) repository configuration. They do not isolate databases, ports, build caches, host memory, or sandbox concurrency. Isolate writable resources or serialize.
3. **Dispatch concurrently once decided, and transfer prerequisites.** Launch ready independent tasks together up to available capacity. Start dependent tasks immediately once their verified prerequisites are actually present in the dependent checkout—not merely verified in another worker's uncommitted tree.
4. **Bound each worker.** Each Executor owns one bounded deliverable, reads selectively, summarizes long logs, raises scope or contract changes before continuing, runs focused checks with at most one local self-fix on unexpected initial failure, and replies in at most five short lines.

### 4.3 Review design

**No defect quota.** Anthropic observed that models grading their own output exhibit self-leniency, and *Adversarial Review* shows that structured, evidence-grounded critique reduces unsupported consensus. That paper tested a reviewer paired with a critic agent and did not validate a defect quota or our single-reviewer protocol; we borrow its evidence-grounding principle without the critic to save latency and tokens. Requiring a fixed number of findings encourages invented issues. Reviewers therefore probe the strongest plausible failure modes, report only findings backed by location, trigger, and expected versus actual behavior, and may return zero findings.

**Independent evidence outranks provider diversity.** *Correlated Errors in Large Language Models* shows that strong models from different developers can still fail in correlated ways. Cross-provider review is a sensible default when authorized, but the substantive safeguards are reproducing failures, checking unchanged callers, and verifying test integrity. Reviewers receive only the approved requirements, the exact base and snapshot (including new and uncommitted files), the full diff, and check evidence—never the coding history or earlier verdicts.

**Evidence binds to an exact snapshot.** A `PASS` binds to the approved contract, base, exact integrated snapshot, and verification inputs. Any change to those—including a formatting edit after review—voids earlier checks and verdicts; unrelated chat edits or external logs do not.

### 4.4 Counters that terminate and still verify the last attempt

Fixed round caps are a local policy, not a finding from the literature; *MAST* classifies repetition and termination failures without prescribing round numbers. Profiles A and B track two counters per root task across all workers, handoffs, escalations, and fresh sessions:

- **Fix batches (at most 2).** A fix batch groups corrective edits made after an unexpected failed check, after `FAIL`, or to an already verified candidate, ending at the first recheck of those edited changes (so an unrelated check in another worker cannot close it prematurely). Batch 1 is the Executor's self-fix; batch 2 requires an Advisor root-cause diagnosis first.
- **Review starts (at most 3, including `BLOCKED`).** Each review of a distinct green candidate or re-review after restoring missing evidence consumes one start.

Assuming one review per distinct green candidate and that every subsequent review follows a counted fix batch, `reviews ≤ 1 + fixes ≤ 3`. That inequality is conditional: a `BLOCKED` review—or a second review triggered by an externally updated base—consumes a review start without a fix batch, which is why both counters are tracked independently. Three operational rules close the loop: finish and verify the last permitted attempt, stopping *before* the next prohibited operation; do not begin an edit whose required re-review would exceed the review cap; and never treat a reached limit as a pass.

| Trace (gated work) | Result |
|---|---|
| Review 1 `FAIL` → fix 1 → review 2 `FAIL` → Advisor → fix 2 → review 3 `PASS` | Accept, provided checks passed on that exact snapshot |
| Local check fails → fix 1 → integrated check fails → Advisor → fix 2 → checks pass → review 1 `FAIL` | Stop and report the defect; unused review starts grant no extra fix |
| Review 1 `BLOCKED` because a new file is missing from the snapshot | Stop; restore access before any authorized re-review; no fix batch charged |
| `PASS`, then a fixture or the base changes | Evidence is void; re-check and re-review within limits, or refuse acceptance if out of attempts |

<figure class="diagram">
<svg xmlns="http://www.w3.org/2000/svg" width="690" height="426" viewBox="0 0 690 426" role="img" aria-labelledby="fig2-title-en">
<title id="fig2-title-en">Coordinator workflow loop with clean-room review and non-resetting counters</title>
<defs>
  <marker id="arr-ink-en" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1.5L7 4L1 6.5" fill="none" stroke="var(--d-ink)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arr-ochre-en" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1.5L7 4L1 6.5" fill="none" stroke="var(--d-ochre)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arr-red-en" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1.5L7 4L1 6.5" fill="none" stroke="var(--d-red)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>
</defs>
<rect width="690" height="426" fill="var(--d-bg)"/>
<rect x="22" y="18" width="20" height="2.2" rx="1" fill="var(--d-red)"/>
<text x="48" y="23" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600" letter-spacing="1.1">FIG 2 · CONTROL LOOP &amp; BOUNDED COUNTERS</text>
<text x="22" y="48" fill="var(--d-ink)" class="t-serif" font-size="19.5" font-weight="500">Coordinator Flow, Clean-Room Review, and Non-Resetting Caps</text>
<line x1="22" y1="62" x2="668" y2="62" stroke="var(--d-rule)" stroke-width="1"/>
<rect x="20" y="106" width="112" height="78" rx="5" fill="var(--d-sea-bg)" stroke="var(--d-sea)" stroke-width="1.35"/>
<text x="76" y="131" text-anchor="middle" fill="var(--d-sea)" class="t-sans" font-size="13" font-weight="600">Coordinator</text>
<text x="76" y="151" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">Scope &amp; freeze</text>
<text x="76" y="167" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">contract · gate</text>
<line x1="132" y1="145" x2="155" y2="145" stroke="var(--d-ink)" stroke-width="1.35" marker-end="url(#arr-ink-en)"/>
<rect x="158" y="84" width="126" height="122" rx="5" fill="var(--d-card)" stroke="var(--d-teal)" stroke-width="1.2" stroke-dasharray="4 3"/>
<text x="221" y="101" text-anchor="middle" fill="var(--d-teal)" class="t-mono" font-size="10" font-weight="600">ISOLATED CHECKOUTS</text>
<rect x="168" y="110" width="106" height="38" rx="4" fill="var(--d-teal-bg)" stroke="var(--d-teal)" stroke-width="1.2"/>
<text x="221" y="127" text-anchor="middle" fill="var(--d-teal)" class="t-sans" font-size="11.5" font-weight="600">Executor 1</text>
<text x="221" y="142" text-anchor="middle" fill="var(--d-text)" class="t-mono" font-size="9.5">focused check</text>
<rect x="168" y="156" width="106" height="38" rx="4" fill="var(--d-teal-bg)" stroke="var(--d-teal)" stroke-width="1.2"/>
<text x="221" y="173" text-anchor="middle" fill="var(--d-teal)" class="t-sans" font-size="11.5" font-weight="600">Executor 2</text>
<text x="221" y="188" text-anchor="middle" fill="var(--d-text)" class="t-mono" font-size="9.5">reply ≤5 lines</text>
<text x="221" y="220" text-anchor="middle" fill="var(--d-muted)" class="t-sans" font-size="10">≤1 local self-fix on init failure</text>
<line x1="284" y1="145" x2="306" y2="145" stroke="var(--d-ink)" stroke-width="1.35" marker-end="url(#arr-ink-en)"/>
<rect x="309" y="106" width="122" height="78" rx="5" fill="var(--d-card)" stroke="var(--d-ink)" stroke-width="1.35"/>
<text x="370" y="131" text-anchor="middle" fill="var(--d-ink)" class="t-sans" font-size="13" font-weight="600">1 Integrator</text>
<text x="370" y="151" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">Merge · resolve</text>
<text x="370" y="167" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">full checks (1×)</text>
<line x1="450" y1="76" x2="450" y2="222" stroke="var(--d-plum)" stroke-width="1.35" stroke-dasharray="4 4"/>
<rect x="412" y="75" width="76" height="19" rx="9" fill="var(--d-plum-bg)" stroke="var(--d-plum)" stroke-width="1"/>
<text x="450" y="88" text-anchor="middle" fill="var(--d-plum)" class="t-mono" font-size="9.5" font-weight="600">CLEAN-ROOM</text>
<line x1="431" y1="145" x2="466" y2="145" stroke="var(--d-ink)" stroke-width="1.35" marker-end="url(#arr-ink-en)"/>
<text x="450" y="216" text-anchor="middle" fill="var(--d-plum)" class="t-sans" font-size="10" stroke="var(--d-bg)" stroke-width="5" paint-order="stroke">diff + checks only</text>
<rect x="469" y="106" width="110" height="78" rx="5" fill="var(--d-plum-bg)" stroke="var(--d-plum)" stroke-width="1.35"/>
<text x="524" y="131" text-anchor="middle" fill="var(--d-plum)" class="t-sans" font-size="13" font-weight="600">Reviewer</text>
<text x="524" y="151" text-anchor="middle" fill="var(--d-text)" class="t-sans" font-size="11">Fresh read-only</text>
<text x="524" y="167" text-anchor="middle" fill="var(--d-plum)" class="t-mono" font-size="10.5" font-weight="600">≤3 starts</text>
<path d="M579 124 L598 107" fill="none" stroke="var(--d-ink)" stroke-width="1.2"/>
<path d="M579 145 L598 145" fill="none" stroke="var(--d-ink)" stroke-width="1.2"/>
<path d="M579 166 L598 183" fill="none" stroke="var(--d-ink)" stroke-width="1.2"/>
<rect x="600" y="94" width="70" height="26" rx="4" fill="var(--d-green-bg)" stroke="var(--d-green)" stroke-width="1.25"/>
<text x="635" y="111" text-anchor="middle" fill="var(--d-green)" class="t-mono" font-size="11.5" font-weight="600">PASS</text>
<rect x="600" y="132" width="70" height="26" rx="4" fill="var(--d-ochre-bg)" stroke="var(--d-ochre)" stroke-width="1.25"/>
<text x="635" y="149" text-anchor="middle" fill="var(--d-ochre)" class="t-mono" font-size="10.5" font-weight="600">BLOCKED</text>
<rect x="600" y="170" width="70" height="26" rx="4" fill="var(--d-red-bg)" stroke="var(--d-red)" stroke-width="1.25"/>
<text x="635" y="187" text-anchor="middle" fill="var(--d-red)" class="t-mono" font-size="11.5" font-weight="600">FAIL</text>
<path d="M600 189 H586 V256 H356 V187" fill="none" stroke="var(--d-ochre)" stroke-width="1.35" stroke-dasharray="4 3" marker-end="url(#arr-ochre-en)"/>
<rect x="378" y="242" width="188" height="28" rx="4" fill="var(--d-ochre-bg)" stroke="var(--d-ochre)" stroke-width="1.2"/>
<text x="472" y="260" text-anchor="middle" fill="var(--d-ochre)" class="t-sans" font-size="11.5" font-weight="600">Batch 1: Executor self-fix</text>
<path d="M586 256 V304 H336 V187" fill="none" stroke="var(--d-red)" stroke-width="1.35" stroke-dasharray="4 3" marker-end="url(#arr-red-en)"/>
<rect x="444" y="290" width="132" height="28" rx="4" fill="var(--d-ochre-bg)" stroke="var(--d-ochre)" stroke-width="1.2"/>
<text x="510" y="308" text-anchor="middle" fill="var(--d-ochre)" class="t-sans" font-size="11" font-weight="600">Advisor diagnosis</text>
<rect x="352" y="290" width="80" height="28" rx="4" fill="var(--d-red-bg)" stroke="var(--d-red)" stroke-width="1.2"/>
<text x="392" y="308" text-anchor="middle" fill="var(--d-red)" class="t-sans" font-size="11" font-weight="600">Batch 2</text>
<path d="M670 145 H679 V282 H671" fill="none" stroke="var(--d-red)" stroke-width="1.3" stroke-dasharray="3 3" marker-end="url(#arr-red-en)"/>
<rect x="594" y="246" width="74" height="72" rx="4" fill="var(--d-card)" stroke="var(--d-red)" stroke-width="1.25"/>
<text x="631" y="268" text-anchor="middle" fill="var(--d-red)" class="t-sans" font-size="11.5" font-weight="600">Stop &amp; Ask</text>
<text x="631" y="286" text-anchor="middle" fill="var(--d-muted)" class="t-sans" font-size="9.5">BLOCKED</text>
<text x="631" y="299" text-anchor="middle" fill="var(--d-muted)" class="t-sans" font-size="9.5">cap reached</text>
<text x="631" y="312" text-anchor="middle" fill="var(--d-muted)" class="t-sans" font-size="9.5">oscillation</text>
<rect x="20" y="242" width="292" height="76" rx="4" fill="var(--d-card)" stroke="var(--d-faint)" stroke-width="1"/>
<text x="34" y="263" fill="var(--d-ink)" class="t-sans" font-size="11.5" font-weight="600">Every edit closes at its first recheck</text>
<text x="34" y="282" fill="var(--d-text)" class="t-sans" font-size="10.5">Finish and verify the last permitted attempt;</text>
<text x="34" y="298" fill="var(--d-text)" class="t-sans" font-size="10.5">stop before the next prohibited edit or review.</text>
<text x="34" y="312" fill="var(--d-red)" class="t-mono" font-size="10" font-weight="600">Limits ≠ PASS · reserve review slot first</text>
<rect x="20" y="340" width="650" height="68" rx="4" fill="var(--d-card)" stroke="var(--d-rule)" stroke-width="1"/>
<text x="34" y="362" fill="var(--d-ink)" class="t-mono" font-size="11.5" font-weight="600">Non-resetting caps (A/B): ≤2 fix batches · ≤3 review starts</text>
<text x="34" y="381" fill="var(--d-text)" class="t-sans" font-size="11.5">Shared across workers, handoffs, escalations &amp; fresh sessions. BLOCKED consumes a review start, not a fix.</text>
<text x="34" y="398" fill="var(--d-red)" class="t-sans" font-size="10.8" font-weight="600">Snapshot binding: changes to candidate, base, contract, or check inputs void prior checks &amp; PASS.</text>
</svg>
<figcaption><strong>Figure 2.</strong> Bounded execution loop for Profiles A and B. Clean-room review receives only requirements, base, exact snapshot, full diff, and check evidence; fix and review counters never reset across handoffs or escalations.</figcaption>
</figure>

Profile C uses only the 2-batch fix limit (no standing reviewer); Profile D uses 1 fix batch; the standalone global base rules (Section 7.7) set 2 design rounds, 1 fix batch without a workflow, and 3 review starts.

### 4.5 Fail-stop replaces fallback chains

On unavailable models, rate limits, timeouts, permission errors, infrastructure failures, or out-of-memory conditions, the workflow stops and asks. This eliminates brittle conditional fallback trees and prevents silent upgrades in effort or unauthorized provider switches.

---

## 5. Operating Modes

Stating "prioritize quality" or "minimize cost" in prose constrains model behavior weakly. The four profiles instead vary six concrete mechanisms:

| Mechanism | A · Balanced | B · Quality-first | C · Speed-first (prototype) | D · Cost-first |
|---|---|---|---|---|
| Design approval | Gated changes only | All non-trivial tasks, with an Advisor-defined contract | Stop before gated changes and propose Profile A | Stop before gated changes and switch to an appropriate workflow |
| Models and effort | Executor `medium` (`low` / `high` as needed) | Executor `high` / `xhigh`; Advisor `high` / `xhigh`; Reviewer strictly `xhigh` | Executor `low`; `ultrafast` only with prior approval and budget | Executor `low`, standard tier; explicit `low` for Explorer |
| Parallelism | By critical path, typically 2–3 per wave | Parallel exploration, isolated writes dispatched in waves, single integrating Executor | Independent hypotheses or test-harness preparation only | None |
| Verification and review | Focused worker checks; full checks per integrated candidate; clean-room review for gated work | Full behavioral, integration, and artifact checks; cross-provider clean-room review of every candidate | Build and smoke tests; result labeled `prototype` with gaps listed | Deterministic checks as the gate |
| Limits | 2 fix batches, 3 review starts | 2 fix batches, 3 review starts | 2 fix batches, Advisor at most once | 1 fix batch; escalation only with explicit approval |
| Reviewer pairing | Fresh session; different provider preferred | Different provider from every Executor, required | No standing reviewer | None (exit Cost Control for gated work) |

<figure class="diagram">
<svg xmlns="http://www.w3.org/2000/svg" width="690" height="420" viewBox="0 0 690 420" role="img" aria-labelledby="fig3-title-en">
<title id="fig3-title-en">Operating modes A through D compared across six control mechanisms</title>
<rect width="690" height="420" fill="var(--d-bg)"/>
<rect x="22" y="18" width="20" height="2.2" rx="1" fill="var(--d-red)"/>
<text x="48" y="23" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600" letter-spacing="1.1">FIG 3 · OPERATING MODES AS CONCRETE LEVERS</text>
<text x="22" y="48" fill="var(--d-ink)" class="t-serif" font-size="19.5" font-weight="500">How Profiles A–D Shift Gates, Effort, and Parallelism</text>
<line x1="22" y1="62" x2="668" y2="62" stroke="var(--d-rule)" stroke-width="1"/>
<rect x="186" y="76" width="114" height="270" rx="5" fill="var(--d-sea-bg)" opacity="0.5"/>
<text x="22" y="102" fill="var(--d-muted)" class="t-mono" font-size="11" font-weight="600">MECHANISM</text>
<rect x="186" y="76" width="114" height="3.5" rx="1.75" fill="var(--d-sea)"/>
<text x="194" y="98" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">A · Balanced</text>
<text x="194" y="114" fill="var(--d-sea)" class="t-mono" font-size="10">Default</text>
<rect x="308" y="76" width="114" height="3.5" rx="1.75" fill="var(--d-red)"/>
<text x="316" y="98" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">B · Quality</text>
<text x="316" y="114" fill="var(--d-red)" class="t-mono" font-size="10">Contract + Review</text>
<rect x="430" y="76" width="114" height="3.5" rx="1.75" fill="var(--d-ochre)"/>
<text x="438" y="98" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">C · Speed</text>
<text x="438" y="114" fill="var(--d-ochre)" class="t-mono" font-size="10">Prototype</text>
<rect x="552" y="76" width="114" height="3.5" rx="1.75" fill="var(--d-teal)"/>
<text x="560" y="98" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">D · Cost</text>
<text x="560" y="114" fill="var(--d-teal)" class="t-mono" font-size="10">Single Low</text>
<line x1="22" y1="124" x2="668" y2="124" stroke="var(--d-rule)" stroke-width="1"/>
<line x1="22" y1="163" x2="668" y2="163" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="150" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">Design Gate</text>
<rect x="194" y="137" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="137" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="257" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="157" fill="var(--d-text)" class="t-sans" font-size="10.5">Gated only</text>
<rect x="316" y="137" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="137" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="137" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="137" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="157" fill="var(--d-text)" class="t-sans" font-size="10.5">All non-trivial</text>
<rect x="438" y="137" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="480" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="157" fill="var(--d-text)" class="t-sans" font-size="10.5">Stop → A</text>
<rect x="560" y="137" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="581" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="137" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="157" fill="var(--d-text)" class="t-sans" font-size="10.5">Stop → exit</text>
<line x1="22" y1="199" x2="668" y2="199" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="186" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">Effort Tier</text>
<rect x="194" y="173" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="173" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="257" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="193" fill="var(--d-text)" class="t-sans" font-size="10.5">med (low/high)</text>
<rect x="316" y="173" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="173" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="173" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="173" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="193" fill="var(--d-text)" class="t-sans" font-size="10.5">high / xhigh</text>
<rect x="438" y="173" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="480" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="193" fill="var(--d-text)" class="t-sans" font-size="10.5">low (+ opt fast)</text>
<rect x="560" y="173" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="581" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="173" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="193" fill="var(--d-text)" class="t-sans" font-size="10.5">strict low</text>
<line x1="22" y1="235" x2="668" y2="235" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="222" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">Parallelism</text>
<rect x="194" y="209" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="209" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="209" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="257" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="229" fill="var(--d-text)" class="t-sans" font-size="10.5">2–3 by CP</text>
<rect x="316" y="209" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="209" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="209" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="209" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="229" fill="var(--d-text)" class="t-sans" font-size="10.5">Waves + 1 merge</text>
<rect x="438" y="209" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="209" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="480" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="229" fill="var(--d-text)" class="t-sans" font-size="10.5">Hypotheses</text>
<rect x="560" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="581" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="209" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="229" fill="var(--d-text)" class="t-sans" font-size="10.5">None (1 worker)</text>
<line x1="22" y1="271" x2="668" y2="271" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="258" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">Verification</text>
<rect x="194" y="245" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="245" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="245" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="257" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="265" fill="var(--d-text)" class="t-sans" font-size="10.5">Gated review</text>
<rect x="316" y="245" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="245" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="245" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="245" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="265" fill="var(--d-text)" class="t-sans" font-size="10.5">Every candidate</text>
<rect x="438" y="245" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="480" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="265" fill="var(--d-text)" class="t-sans" font-size="10.5">Build + smoke</text>
<rect x="560" y="245" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="581" y="245" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="602" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="245" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="265" fill="var(--d-text)" class="t-sans" font-size="10.5">Deterministic</text>
<line x1="22" y1="307" x2="668" y2="307" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="294" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">Loop Caps</text>
<rect x="194" y="281" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="281" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="281" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="257" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="301" fill="var(--d-text)" class="t-sans" font-size="10.5">2 fix · 3 rev</text>
<rect x="316" y="281" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="281" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="281" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="316" y="301" fill="var(--d-text)" class="t-sans" font-size="10.5">2 fix · 3 rev</text>
<rect x="438" y="281" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="459" y="281" width="17" height="6" rx="1.5" fill="var(--d-ochre)"/><rect x="480" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="301" fill="var(--d-text)" class="t-sans" font-size="10.5">2 fix · 1 adv</text>
<rect x="560" y="281" width="17" height="6" rx="1.5" fill="var(--d-teal)"/><rect x="581" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="281" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="301" fill="var(--d-text)" class="t-sans" font-size="10.5">1 fix · gated esc</text>
<line x1="22" y1="343" x2="668" y2="343" stroke="var(--d-faint)" stroke-width="1"/>
<text x="22" y="330" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">Independence</text>
<rect x="194" y="317" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="215" y="317" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="236" y="317" width="17" height="6" rx="1.5" fill="var(--d-sea)"/><rect x="257" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="194" y="337" fill="var(--d-text)" class="t-sans" font-size="10.5">Prefer cross</text>
<rect x="316" y="317" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="337" y="317" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="358" y="317" width="17" height="6" rx="1.5" fill="var(--d-red)"/><rect x="379" y="317" width="17" height="6" rx="1.5" fill="var(--d-red)"/>
<text x="316" y="337" fill="var(--d-text)" class="t-sans" font-size="10.5">Strict cross</text>
<rect x="438" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="459" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="480" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="501" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="438" y="337" fill="var(--d-text)" class="t-sans" font-size="10.5">No reviewer</text>
<rect x="560" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="581" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="602" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/><rect x="623" y="317" width="17" height="6" rx="1.5" fill="var(--d-faint)"/>
<text x="560" y="337" fill="var(--d-text)" class="t-sans" font-size="10.5">No reviewer</text>
<path d="M243 346 V362" stroke="var(--d-sea)" stroke-width="1.5"/>
<circle cx="243" cy="346" r="3" fill="var(--d-sea)"/>
<rect x="22" y="362" width="646" height="44" rx="4" fill="var(--d-card)" stroke="var(--d-sea)" stroke-width="1.2"/>
<text x="36" y="381" fill="var(--d-sea)" class="t-mono" font-size="11" font-weight="600">PROFILE A ONLY · PER-TASK BIAS LINES</text>
<text x="36" y="398" fill="var(--d-text)" class="t-sans" font-size="10.8">Append Quality-, Speed-, or Cost-first in Profile A; embedded guard stops Speed-first from weakening B.</text>
</svg>
<figcaption><strong>Figure 3.</strong> The four operating profiles express quality, speed, and cost through six concrete control-plane settings. Per-task Bias lines are scoped strictly to Profile A.</figcaption>
</figure>

**Usage.** Start with Profile A by default. To shift emphasis on one task inside Profile A without switching profiles, append a single `Bias` line (Section 7.9). Switch to Profile B, C, or D only when the whole task calls for a different risk, speed, or cost regime. `Bias` lines are restricted to Profile A—and carry an explicit in-prompt check—so that a speed nudge cannot weaken Profile B's mandatory gates.

**Composition rules.** Select one profile, at most one `Bias` line (Profile A only), and at most one write-permission suffix (Section 7.10). Presentation and unattended-run suffixes may be combined with these. No modifier relaxes a gate or grants new authority: a local-commit suffix stops if any required review or check is unmet.

---

## 6. The Four Workflow Profiles

Each profile is self-contained and ready to copy. All four use the same four-section ordering—gates first, replaceable routing second, workflow with explicit child briefs third, and limits plus output last—so that hard constraints sit at the start and stop conditions sit at the end. If you maintain these profiles in version control, store shared clauses in one source template and expand them into self-contained files so the copies do not drift.

### 6.1 Profile A · Daily Balanced

<div class="prompt-card" data-prompt="Profile A · Daily Balanced (Default) · 458 words">

```markdown
# Daily Balanced

## Gates
- Gated work: architecture, public contracts, auth/security, persistence/migrations, concurrency/idempotency, or existing test infrastructure/expectations (selection, sharding, fixtures, timeouts, skips); new behavior tests exempt. Obtain—and renew on scope/design change—brief design approval first, prototypes included; splitting never bypasses gates.
- Explicit approval required: destructive actions, production changes, commits, pushes, publication.
- Fail-stop: stop and ask on missing capabilities, material ambiguity, scope drift, or model, 429/quota, timeout, permission, infra, OOM errors; never auto-retry or substitute model, provider, effort, service tier.
- Honest checks: never count skipped/simulated runs as passes or weaken tests without approval. Unavailable required checks mean BLOCKED.

## Routing (example; swap IDs/effort; fixed single-pass effort; no orchestrator/persistent)
- Coordinator (you): scope, split, dispatch, gate; delegate coding, conflicts, fixes.
- Explorer (large unfamiliar repos, read-only): gemini-helium, explicit low.
- Executor: gpt-6.2-sol, medium (low mechanical, high complex).
- Advisor (on demand): gpt-6.3-astra, high (fresh xhigh: hard design/root cause); challenge assumptions, name discriminating checks.
- Reviewer: gemini-4-neon, xhigh, fresh read-only; prefer provider distinct from Executor.

## Workflow
1. Plan: set observable acceptance checks (including runtime). Default to 1 Executor; split only when critical-path savings beat dispatch, contention, merge, and recheck costs. Freeze shared contracts (1 owner each), disjoint writes; isolate writable resources (DBs, ports, caches) or serialize.
2. Dispatch: launch ready independent work concurrently within capacity in isolated checkouts; start dependents once verified prerequisites exist in their checkout. Send shared contract first, then paths, scope, checks—no dumps.
   - Executor brief: 1 bounded deliverable; read selectively; summarize logs; raise scope/contract changes first; run focused checks (≤1 local self-fix on unexpected failure, else stop); reply ≤5 lines (outcome, paths, checks, blockers, evidence).
3. Integrate: 1 Executor merges/resolves conflicts; run required checks once per candidate. Green checks precede review/acceptance; gated or modifier-required reviews need current PASS.
4. Review (once green): send only approved requirements, base, exact snapshot (with new/uncommitted files), full diff, check evidence—no history or prior verdicts.
   - Reviewer brief: probe failures, callers, test integrity; zero findings valid (never invent defects); return BLOCKED (missing evidence), PASS, or FAIL (location, trigger, expected vs actual).

## Limits & Output
- Per root task (workers, handoffs, escalations, fresh sessions never reset): ≤2 fix batches, ≤3 review starts (including BLOCKED). Fix batch: grouped edits after unexpected failed checks, FAIL, or verification until their first recheck. Batch 1: Executor self-fix; batch 2: Advisor diagnosis first.
- Candidate, base, contract, or verification-input changes void checks and PASS. Reserve review slots before editing. Finish and verify the last permitted attempt; stop before exceeding limits, on BLOCKED, or oscillation (retrying rejected states). Limits ≠ PASS. Accept only exact verified candidates (current PASS if required).
- Brief, outcome first. Decide reversible details; batch material decisions with recommended defaults (alternatives only if tradeoffs differ). Close with summary and next options.
```

</div>

### 6.2 Profile B · Maximum Quality

<details class="prompt-fold" data-prompt="Profile B · Maximum Quality · 483 words">
<summary><strong>Profile B · Maximum Quality</strong><span class="fold-meta">483 words · Contract first · Cross-provider xhigh</span></summary>

```markdown
# Maximum Quality

## Gates
- Contract first: before coding (prototypes included), obtain approval of Advisor's contract covering interfaces, invariants, failure modes, rollback, and observable acceptance checks; renew on change. Only mechanical edits preserving behavior, existing test infrastructure (selection, sharding, fixtures, timeouts), and test expectations may skip design approval and use the request as contract.
- Explicit approval required: destructive actions, production changes, commits, pushes, publication.
- Fail-stop: stop and ask on missing capabilities, material ambiguity, scope drift, or model, 429/quota, timeout, permission, infra, or OOM errors. Never skip review, auto-retry, or substitute model, provider, effort, or service tier.
- Honest checks: never count skipped/simulated runs as passes or weaken tests without approval. Unavailable required checks mean BLOCKED.

## Routing (example; swap IDs/effort; fixed single-pass effort; no orchestrator/persistent)
- Coordinator (you): scope, track contracts, dispatch waves, gate release; delegate coding, conflicts, fixes.
- Explorer (read-only): gemini-helium, explicit low; map unfamiliar/cross-module areas before design.
- Executor: gpt-6.2-sol, high (xhigh complex modules).
- Advisor: gpt-6.3-astra, high (fresh xhigh: architecture, concurrency, security, root cause); challenge assumptions, name cheapest discriminating checks.
- Reviewer: gemini-4-neon, xhigh, fresh read-only; require xhigh and provider distinct from every Executor's.

## Workflow
1. Plan: after approvals, default to 1 Executor; split only when critical-path savings beat dispatch, contention, merge, and recheck costs. One owner per shared contract, disjoint writes; isolate writable resources (DBs, ports, caches) or serialize.
2. Dispatch: launch ready independent work concurrently within capacity in isolated checkouts; start dependents once verified prerequisites exist in their checkout. Send shared contract first, then paths, scope, checks—no dumps.
   - Executor brief: 1 bounded deliverable within contract; read selectively; summarize logs; raise scope/contract changes first; run focused checks (≤1 local self-fix on unexpected failure, else stop); reply ≤5 lines (outcome, paths, checks, blockers, evidence).
3. Integrate: one Executor merges and resolves conflicts; run required checks once per candidate (invariants, real behavior, integration, required E2E, test integrity, stray/sensitive artifacts).
4. Review every candidate once green: send only approved contract/requirements, base, exact snapshot (including new/uncommitted files), full diff, and check evidence—no history, Advisor advocacy, or prior verdicts.
   - Reviewer brief: probe failures, unchanged callers, test integrity; zero findings valid (never invent defects); return BLOCKED (missing evidence), PASS, or FAIL (location, trigger, expected vs actual).

## Limits & Output
- Per root task (workers, handoffs, escalations, fresh sessions never reset): ≤2 fix batches, ≤3 review starts (including BLOCKED). Fix batch: grouped edits after unexpected failed checks, FAIL, or verification until their first recheck. Batch 1: Executor self-fix; batch 2: Advisor diagnosis first.
- Candidate, base, contract, or verification-input changes void checks and PASS. Reserve review slots before editing. Finish and verify the last permitted attempt; stop before exceeding limits, on BLOCKED, or oscillation (retrying rejected states). Accept only exact verified candidate with current PASS.
- Brief, outcome and invariants first. Batch material decisions with recommended defaults (alternatives only if tradeoffs differ). Close with summary and next options.
```

</details>

### 6.3 Profile C · Rapid Prototype

<details class="prompt-fold" data-prompt="Profile C · Rapid Prototype · 318 words">
<summary><strong>Profile C · Rapid Prototype</strong><span class="fold-meta">318 words · Minimal runnable · Low effort</span></summary>

```markdown
# Rapid Prototype

## Gates
- Goal: a minimal runnable demonstration. Confirm briefly if architectural direction is unclear.
- Before gated changes (architecture, public contracts, auth/security, persistence/migrations, concurrency/idempotency, or existing test infrastructure/expectations), stop and propose switching to Daily Balanced.
- Require explicit approval for destructive actions, production changes, commits, pushes, and publication.
- Fail-stop: stop and ask on missing capabilities, material ambiguity, scope drift, or model, 429/quota, timeout, permission, infra, OOM errors; never auto-retry or substitute model, provider, effort, service tier.
- Honest checks: never report skipped or simulated runs as passes, or weaken tests without approval. Unavailable required checks mean BLOCKED.

## Routing (example; swap IDs/effort for your stack; fixed effort; no orchestrator/persistent)
- Coordinator (you): scope, dispatch, synthesize; delegate coding, conflicts, and fixes.
- Explorer (large unfamiliar repos only, read-only): gemini-helium, explicit low; brief path map, then exit.
- Executor: gpt-6.2-sol, low. Use ultrafast service tier only with explicit prior approval and budget.
- Advisor (at most once, on design impasse or failed first fix): gpt-6.3-astra, medium; send only goal, evidence, and failed attempts.

## Workflow
1. Default to 1 Executor. Launch independent hypotheses—or test-harness preparation alongside the build—concurrently in isolated checkouts only when faster within resource limits; freeze shared interfaces and isolate writable resources or serialize.
   - Executor brief: read selectively; run focused checks (≤1 local self-fix on unexpected failure, else stop); reply ≤5 lines (outcome, paths, checks, blockers).
2. One Executor integrates. Build, smoke-test target behavior, and run required checks on the integrated candidate.

## Limits & Output
- Per root task (handoffs and fresh sessions never reset): ≤2 fix batches. A fix batch groups corrective edits after unexpected failure or after verification until their first recheck; edits void prior checks.
- Finish and recheck the second batch; stop before a third edit, on BLOCKED, or on oscillation. Label output prototype; list run steps, verified behavior, and unverified gaps. Batch material decisions with defaults.
```

</details>

### 6.4 Profile D · Strict Cost Control

<details class="prompt-fold" data-prompt="Profile D · Strict Cost Control · 338 words">
<summary><strong>Profile D · Strict Cost Control</strong><span class="fold-meta">338 words · Single low worker · 1 fix batch</span></summary>

```markdown
# Strict Cost Control

## Gates
- Before gated changes (architecture, public contracts, auth/security, persistence/migrations, concurrency/idempotency, or existing test infrastructure/expectations), stop and switch to a workflow with design approval and independent review, preserving stated budget and counters.
- Require explicit approval for destructive actions, production changes, commits, pushes, and publication.
- Fail-stop: stop and ask on material ambiguity, scope drift, missing capabilities, budget limits, or model, 429/quota, timeout, permission, infra, or OOM errors. Never auto-retry or substitute model, provider, effort, or service tier.
- Honest checks: never report skipped or simulated runs as passes, or weaken tests without approval. Unavailable required checks mean BLOCKED.

## Routing (example; swap IDs/effort for your stack; standard service tier; no ultrafast, orchestrator, or persistent)
- Coordinator (you): run existing deterministic tools (formatters, linters, codemods, scripts) directly; delegate all authored edits and fixes.
- Explorer (large unfamiliar repos only, at most 1, read-only): gemini-helium, explicit low; request only relevant paths.
- Executor (at most 1 session; no parallel workers): gpt-6.2-sol, explicit low (or gpt-6-luna, explicit low, for boilerplate).
- Escalation (none by default): only with explicit approval—one gpt-6.3-astra medium diagnosis, either before the fix batch or after batch 1 stops with 1 explicitly approved follow-up fix batch.

## Workflow
1. Send scope, paths, and checks; no raw dumps. Executor brief: cheapest decisive checks (no uncounted internal fix loops); reply ≤5 lines (outcome, checks, evidence).
2. Honor stated spend or time ceilings across all activity and reserve verification cost; stop and ask if unenforceable or if the next step may exceed the ceiling.
3. Deterministic checks (build, typecheck, lint, unit tests) are the gate on the final candidate.

## Limits & Output
- Per root task (handoffs and fresh sessions never reset): ≤1 fix batch by default (grouping corrective edits after unexpected failure or after verification until their first recheck); edits void prior checks.
- Finish and recheck the permitted batch; stop on success, on failure after it, before exceeding limits, on BLOCKED, or on oscillation. Report results and the lowest-cost next option briefly.
```

</details>

### 6.5 Single-provider adaptations

Keep each profile's role constraints, session caps, and explicit low-effort settings; replace only the model identifiers and supported effort values. Because a single provider gives up cross-provider independence, **Profile B and the Quality-first `Bias` do not apply unchanged** unless you explicitly define a different policy that accepts same-provider review backed by fresh context and executable checks.

- **OpenAI only.** Explorer: `gpt-6.2-sol`, explicit `low`. Executor: `gpt-6.2-sol` at the profile's effort (`low` in C and D; `gpt-6-luna` `low` optional for boilerplate in D). Advisor and Reviewer: `gpt-6.3-astra` in fresh sessions (`high` / `xhigh`). Add: "Restrict all calls to OpenAI models."
- **Google only.** Explorer: `gemini-helium`, explicit `low` (or `minimal` on the direct API). Executor: `gemini-helium` or `gemini-4-hydrogen` (explicit `low` in C and D). Advisor and Reviewer: `gemini-4-neon` in fresh sessions (`high` / `xhigh`). Add: "Restrict all calls to Google Gemini models." If your host bundles third-party models under the same provider entry, exclude them explicitly.

---

## 7. Utility Prompts and Modifiers

### 7.1 Bounded Spec Kit analysis

In spec-driven toolchains such as GitHub's Spec Kit (which maintains a feature's specification, plan, task list, and project "constitution"), instructing an agent to "fix every issue and re-analyze until none remain" tends to produce long non-converging loops. Three causes recur: no severity threshold, so wording preferences are treated as defects; full rescans after each fix, which surface unrelated items; and genuine requirement ambiguities that the model resolves by assumption. Because Spec Kit's [`analyze` template](https://github.com/github/spec-kit/blob/main/templates/commands/analyze.md) is itself read-only, caps its summary table at 50 findings, and requires explicit approval before edits, the convergence loop is controlled from outside the command.

<details class="prompt-fold" data-prompt="7.1 Bounded Spec Kit Analysis · 206 words">
<summary><strong>7.1 Bounded Spec Kit Analysis</strong><span class="fold-meta">206 words · 3-pass cap · Read-only analyze</span></summary>

```text
Coordinate a bounded Spec Kit analysis loop for <feature>.
1. Prerequisites: require the completed spec, plan, tasks, constitution, and installed analyze command (e.g., /speckit.analyze or $speckit-analyze). If any is missing or read-only hooks fail, stop with BLOCKED.
2. Analyze read-only with full required coverage. Maintain an open ledger of Critical/High findings keyed by violated requirement and affected artifact (never row IDs); track severity separately; treat constitution violations as Critical; ignore cosmetic wording. Require evidence before lowering severity. Never treat a partial or truncated report (such as overflow past the 50-finding table cap) as clean—classify overflow or stop with BLOCKED.
3. Triage: group duplicates; batch ambiguities and proposed minimal edits with recommended defaults. Edit only outside analysis and only with explicit approval; after any pass where edits are unauthorized, stop with the proposals.
4. Re-check: verify modified sections and affected dependencies while retaining full required coverage and keeping every unresolved ledger entry open.
5. Limits: pass 1 is the initial analysis; cap at 3 passes across handoffs. Stop only on complete coverage with an empty Critical/High ledger, on a finding persisting unchanged after an attempted fix or returning after resolution (oscillation), on tool/coverage failure (BLOCKED), or after pass 3. Never edit after pass 3; report remaining blockers.
```

</details>

### 7.2 Read-only design discussion

Highly autonomous agents can build an over-designed prototype before anyone reviews the approach. Anthropic's long-running harness negotiates a "sprint contract" between its generator and evaluator agents before coding; we adapt that contract-before-code principle to a human checkpoint. The payoff of a single pre-coding human review has not been measured here and should be treated as a local policy.

<details class="prompt-fold" data-prompt="7.2 Read-Only Design Discussion · 113 words">
<summary><strong>7.2 Read-Only Design Discussion</strong><span class="fold-meta">113 words · No edits · Optional dual-model</span></summary>

```text
Read-only design discussion for <goal>. Read files as needed; do not edit code, create files, or build prototypes.
Cover: the core problem and smallest viable approach; unnecessary complexity to cut or avoid (omit if none); your recommendation and its real tradeoffs. Offer alternatives only when tradeoffs differ materially.
If dual-model review is requested, run two named models independently and concurrently in fresh contexts, then at most one cross-check limited to real disagreements (skip if aligned). If a required model or isolation is unavailable, ask rather than substitute.
Close with decisions and reasons, open questions with recommended defaults, deferred items (omit empty sections), and the first implementation batch for approval. Do not implement it.
```

</details>

### 7.3 Read-only check

One prompt covers three frequent read-only queries. Requiring an explicit mode prevents the agent from running all three.

<details class="prompt-fold" data-prompt="7.3 Read-Only Check (Status / Question / Repo Map) · 102 words">
<summary><strong>7.3 Read-Only Check (Status / Question / Repo Map)</strong><span class="fold-meta">102 words · 3 explicit modes · Zero writes</span></summary>

```text
Read-only check on <target>: no edits, comments, or state changes. Use only the requested mode (if unclear, ask once):
- Status: changes since <milestone> (or label a current snapshot), blockers, and the next step in ≤5 bullets.
- Question (<question>): answer first, then code or log evidence, relevant exceptions (if any), and unknowns. Never guess.
- Repository map: entry points, call flow, contracts, test commands, and pitfalls by path and symbol, without raw dumps. Inspect small or familiar repositories directly; for large unfamiliar ones, use a read-only Explorer at explicit low effort (stop and ask if unavailable). Do not propose a redesign.
```

</details>

### 7.4 Plain-language explanation

<details class="prompt-fold" data-prompt="7.4 Plain-Language Explanation · 51 words">
<summary><strong>7.4 Plain-Language Explanation</strong><span class="fold-meta">51 words · Outcome &amp; tradeoffs first</span></summary>

```text
Explain <change / issue / design> for a reader without deep codebase context. Lead with the problem, the smallest useful fix, and the main tradeoff. Separate verified results from proposals. Use an analogy or before/after table only if helpful. Put class names, line numbers, and other internals last, or omit them.
```

</details>

### 7.5 Clean phase handoff

A fresh session is often more reliable than continuing a long one when a phase finishes, scope shifts materially, the agent starts re-reading processed files, or context approaches compaction. Uncommitted work never transfers automatically to a new Git worktree.

<details class="prompt-fold" data-prompt="7.5 Clean Phase Handoff · 126 words">
<summary><strong>7.5 Clean Phase Handoff</strong><span class="fold-meta">126 words · Fresh session · Uncommitted guard</span></summary>

```text
Prepare a short handoff for <next phase> in chat. Include: goal, approved decisions and reasons, open questions, risks, exact base and candidate revisions, branch, staged/unstaged/untracked changes, key artifact paths, check results, outstanding gates, attempts used against limits, and a startup checklist for the incoming session (verify path, branch, revision, intended changes, and write boundaries before editing). State explicitly what has not transferred; never include secrets.
Only with explicit authorization, create a fresh session in an isolated checkout at the verified base (if isolation is unavailable, stop and ask rather than modifying the current workspace). Leave the original workspace untouched; if the next phase depends on uncommitted work, stop and ask whether to commit it or carry a patch first. Creating a session does not authorize coding.
```

</details>

### 7.6 Cross-environment verification

The two main risks are testing against the wrong target environment and masking a concurrent-test timeout with serial runs.

<details class="prompt-fold" data-prompt="7.6 Cross-Environment Verification · 136 words">
<summary><strong>7.6 Cross-Environment Verification</strong><span class="fold-meta">136 words · Fingerprint first · Request &amp; time caps</span></summary>

```text
Verify <feature and required checks> on <machine / OS / version>, capped at <N> external workload requests and <T> elapsed minutes total (including redirects, automatic retries, and parallel calls). If either limit is unset or unenforceable, stop and ask before sending workload traffic.
1. Fingerprint first: run local read-only checks of host identity, OS, shell, key processes, and the build under test. On any mismatch or uncertainty, stop with BLOCKED and send zero workload requests.
2. Run cleanly: isolate temporary output, leave persistent settings unchanged, and redact secrets. Stop before exceeding either cap, or on timeout, permission, or infrastructure failure. Never replace required concurrent tests with serial results.
3. Report: separate live, simulated, skipped, and unavailable results. Report BLOCKED (listing any observed failures) if required evidence is missing; otherwise FAIL for any failed requirement, or PASS.
```

</details>

### 7.7 Global base rules

For an always-loaded instruction file (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`). These rules serve as defaults when no workflow profile is active; an active profile's gates and limits take precedence.

<details class="prompt-fold" data-prompt="7.7 Global Base Rules (AGENTS.md / CLAUDE.md / GEMINI.md) · 215 words">
<summary><strong>7.7 Global Base Rules (AGENTS.md / CLAUDE.md / GEMINI.md)</strong><span class="fold-meta">215 words · Fallback defaults · Profile overrides</span></summary>

```text
- Active workflow profiles override these base rules where they differ.
- Be brief, outcome first. Decide reversible details; batch material questions with recommended defaults. Get explicit approval before destructive actions, production changes, commits, pushes, or publication.
- Before gated changes (architecture, public contracts, auth/security, persistence/migrations, concurrency/idempotency, or existing test infrastructure/expectations—new tests for new behavior exempt), get design approval, prototypes included.
- In large unfamiliar repositories, map read-only first. Pass paths and summaries instead of raw dumps.
- Without an active workflow: implement small, clear tasks directly; propose a brief plan before medium or large changes. Verify acceptance criteria on the final candidate with real checks; never weaken tests without approval or count skipped/simulated checks as passes. Changes to the candidate, base, contract, or verification inputs void prior checks and PASS.
- Without a workflow, per task across handoffs: at most 1 fix batch (edits after an unexpected failure or after verification until their first recheck), 2 requested design rounds, and 3 reviews. Stop if still failing after the fix batch, or before exceeding any limit; never repeat an unchanged failing action.
- Stop and ask on material ambiguity, missing evidence, unavailable tools, or model, quota, timeout, permission, infra, or memory failures. Never retry blockers automatically or switch model, provider, effort, or tier without approval.
```

</details>

### 7.8 Utility composition

The utilities stand alone and can be used with or without a workflow profile. When a profile is active, its gates, routes, and limits govern.

### 7.9 `Bias` lines (Profile A only)

Append at most one line to a single task inside Profile A. The profile check is embedded in the text so a saved snippet cannot silently relax Profile B.

<div data-prompt="Bias · Quality-first (Profile A only)">

```text
Bias (Profile A only—if the active profile differs, stop and ask; keep all gates, required checks, and limits): Quality-first. The Advisor freezes a contract for user approval before coding; run full behavioral and integration checks; require a fresh read-only review from a provider different from the Executor.
```

</div>

<div data-prompt="Bias · Speed-first (Profile A only)">

```text
Bias (Profile A only—if the active profile differs, stop and ask; keep all gates, required checks, and limits): Speed-first. Deliver the smallest runnable scope meeting required acceptance checks; smoke-test it; defer only optional polish and list unverified gaps. Gated changes still require design approval and review.
```

</div>

<div data-prompt="Bias · Cost-first (Profile A only)">

```text
Bias (Profile A only—if the active profile differs, stop and ask; keep all gates, required checks, and limits): Cost-first. Prefer deterministic tools and one low-effort Executor on the standard service tier; require explicit approval before any escalation (including Advisor diagnosis before batch 2); pause to exit Cost-first or switch workflows before gated changes.
```

</div>

### 7.10 Suffixes

The first three suffixes set mutually exclusive write permissions. The remaining three control presentation and unattended execution and may be combined.

<ul class="suffix-list">
<li><div class="suffix-body"><strong>Discuss only</strong><br><code>Discuss only: no code, prototypes, file writes, branches, commits, or external actions.</code></div></li>
<li><div class="suffix-body"><strong>Local edits</strong><br><code>Edit and test locally only: no commits, pushes, publication, or remote writes.</code></div></li>
<li><div class="suffix-body"><strong>Local commit</strong><br><code>After all required checks and reviews pass, commit only the approved task changes locally; print suggested push and pull-request commands without running them. If any gate is unmet, stop.</code></div></li>
<li><div class="suffix-body"><strong>Plain language</strong><br><code>Plain language, minimal jargon: problem, recommendation, and tradeoffs first; keep required evidence.</code></div></li>
<li><div class="suffix-body"><strong>Unattended run</strong><br><code>Work unattended within the agreed scope and limits; grants no new authority and keeps all approval gates. Report verified progress in chat at milestones; no unauthorized destructive actions, production changes, commits, pushes, or publication. On any blocker, stop with options; never retry blockers automatically or switch routes.</code></div></li>
<li><div class="suffix-body"><strong>Two drafts (with 7.4)</strong><br><code>Format the explanation as two drafts: an internal version with code pointers and evidence, and a redacted external version without code or private details. Obtain separate approval before writing files or publishing.</code></div></li>
</ul>

---

## 8. Observations from Two Development Environments

Historical logs cannot prove how much time or cost a new rule saves—that requires paired testing (Section 9)—but they do show which workflow phenomena actually occur, reveal preventive rules with no observed trigger, and help prioritize what to benchmark first.

We compared anonymized aggregate records from two development environments with distinct technology stacks: roughly 4,200 sub-agent dispatches, roughly 220,000 command executions, several thousand human turns, and seven-day usage summaries covering the same calendar window (25–31 December 2026). Environment 1 contributed 929 dispatches; Environment 2 contributed 3,339 dispatches (3,196 distinct child threads, with 143 follow-up dispatches to existing child threads).

### 8.1 Sampling caveats

- **Provider skew.** Roughly 96% of sub-agent dispatches in both environments ran on a single provider's models. The data therefore inform structural behavior (reply size, compaction, overlap) and do **not** validate cross-provider pairing at scale.
- **Heuristic subgrouping.** Delegated dispatches (`app_owned`, i.e., explicit harness-managed delegation) in Environment 2 were grouped by title keywords and role prefixes into three buckets: review (1,323), research (68), and execution-or-other (1,240). The subgroup figures below exclude the small research bucket, and "execution-or-other" includes non-review tasks beyond pure coding.
- **Different provider coverage in cache summaries.** Both seven-day summaries span 25–31 December 2026, but Environment 1 covers one provider's usage cache (~97.9% cached input share) while Environment 2 covers multiple providers (~97.1% cached input share across providers).

### 8.2 Comparable observations

| Observation | Environment 1 (N = 929 dispatches) | Environment 2 (N = 3,339 dispatches) | Hypothesis for testing |
|---|---|---|---|
| Lightweight executor share of all dispatches | 19.8% (184/929) | 52.8% (1,763/3,339, with explicit role table) | With cached-input shares near 97%, routing routine work to lighter models and avoiding rework are primary candidates to test against prompt trimming |
| Built-in provider sub-agent replies (`provider_native`) | median 2 lines; 0% over 20 lines (n = 619) | median 5 lines; 0.28% over 20 lines (n = 702) | Native sub-agents already return concise output |
| Explicit delegated prompts (`app_owned`) | median 3,477 chars (n = 306) | median 4,154 chars (n = 2,631) | Pass paths and handles rather than raw dumps |
| Explicit delegated replies over 5 lines | 76.2% overall (n = 302); 69.7% non-review; 88.8% review | 77.6% overall (n = 2,631); 69.1% execution-or-other; 85.6% review | Cap executor replies at 5 lines; keep reviewer defect evidence without walkthroughs |
| Delegated review reply length, P90 | 87 lines (n = 98) | 143 lines (n = 1,323) | Same as above |
| Multi-child parent runs with wall-clock overlap | 92.5% (222/240) | 91.8% (606/660) | Concurrent dispatch is already routine |
| Multi-child runs with peak concurrency of 2 or 3 | 90.4% (217/240) | 87.1% (575/660) | Reasonable starting configuration, not a proven optimum |
| Overlap ratio (sum of child time ÷ union wall time), median | 1.72× | 1.58× | Measures overlap only, not end-to-end speedup over serial execution |
| Built-in sub-agents finishing in under 30 s | 9.6% (60/623) | 8.3% (59/708); vs. 1.6% for explicit delegation | Very short tasks are candidates to avoid dispatch overhead |
| Context compactions | 195 | 426 (224 inside child threads) | Worker scope needs bounding alongside reply length |
| Short, fast follow-ups (≤80 chars within 5 min of prior turn) | 26.6% (419/1,574) | 34.0% (743/2,188) | Proxy only (misses longer or delayed corrections, and includes routine approvals) |

Environment 2's seven-day summary also showed reasoning tokens accounting for 32.9% of output tokens (7.54M of 22.93M), which is consistent with setting explicit low effort on routine roles, though its marginal cost impact was not isolated.

### 8.3 Two methodological lessons

<figure class="diagram">
<svg xmlns="http://www.w3.org/2000/svg" width="690" height="388" viewBox="0 0 690 388" role="img" aria-labelledby="fig4-title-en">
<title id="fig4-title-en">Field observations from two development environments across reply size, denominator sensitivity, and child-thread compactions</title>
<rect width="690" height="388" fill="var(--d-bg)"/>
<rect x="22" y="18" width="20" height="2.2" rx="1" fill="var(--d-red)"/>
<text x="48" y="23" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600" letter-spacing="1.1">FIG 4 · FIELD OBSERVATIONS (2 ENVIRONMENTS)</text>
<text x="22" y="48" fill="var(--d-ink)" class="t-serif" font-size="19.5" font-weight="500">What Logged Dispatches Show—and Where Denominators Mislead</text>
<line x1="22" y1="62" x2="668" y2="62" stroke="var(--d-rule)" stroke-width="1"/>
<rect x="22" y="78" width="198" height="260" rx="5" fill="var(--d-card)" stroke="var(--d-faint)" stroke-width="1"/>
<text x="34" y="99" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">A · Replies &gt; 5 Lines</text>
<text x="34" y="115" fill="var(--d-muted)" class="t-sans" font-size="10.5">Env 1 / Env 2 shares</text>
<text x="34" y="142" fill="var(--d-text)" class="t-sans" font-size="10.5">Review (Env 1)</text>
<text x="204" y="142" text-anchor="end" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">88.8%</text>
<rect x="34" y="147" width="170" height="8" rx="2" fill="var(--d-faint)"/>
<rect x="34" y="147" width="147.4" height="8" rx="2" fill="var(--d-red)"/>
<text x="34" y="174" fill="var(--d-text)" class="t-sans" font-size="10.5">Review (Env 2)</text>
<text x="204" y="174" text-anchor="end" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">85.6%</text>
<rect x="34" y="179" width="170" height="8" rx="2" fill="var(--d-faint)"/>
<rect x="34" y="179" width="142.1" height="8" rx="2" fill="var(--d-red)"/>
<text x="34" y="206" fill="var(--d-text)" class="t-sans" font-size="10.5">Non-review (E1)</text>
<text x="204" y="206" text-anchor="end" fill="var(--d-ochre)" class="t-mono" font-size="10.5" font-weight="600">69.7%</text>
<rect x="34" y="211" width="170" height="8" rx="2" fill="var(--d-faint)"/>
<rect x="34" y="211" width="115.7" height="8" rx="2" fill="var(--d-ochre)"/>
<text x="34" y="238" fill="var(--d-text)" class="t-sans" font-size="10.5">Exec/Other (E2)</text>
<text x="204" y="238" text-anchor="end" fill="var(--d-ochre)" class="t-mono" font-size="10.5" font-weight="600">69.1%</text>
<rect x="34" y="243" width="170" height="8" rx="2" fill="var(--d-faint)"/>
<rect x="34" y="243" width="114.7" height="8" rx="2" fill="var(--d-ochre)"/>
<line x1="34" y1="264" x2="204" y2="264" stroke="var(--d-rule)" stroke-width="1" stroke-dasharray="2 3"/>
<text x="34" y="282" fill="var(--d-teal)" class="t-mono" font-size="10.5" font-weight="600">Native sub-agents:</text>
<text x="34" y="298" fill="var(--d-text)" class="t-sans" font-size="10.5">median 2L / 5L (≤0.3% &gt;20L)</text>
<text x="34" y="320" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">Review P90: 87L / 143L</text>
<rect x="234" y="78" width="218" height="260" rx="5" fill="var(--d-card)" stroke="var(--d-faint)" stroke-width="1"/>
<text x="246" y="99" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">B · Denominator Reversal</text>
<text x="246" y="115" fill="var(--d-muted)" class="t-sans" font-size="10.5">Runs with ≥2 children testing</text>
<line x1="286" y1="138" x2="286" y2="278" stroke="var(--d-rule)" stroke-width="1.2"/>
<line x1="400" y1="138" x2="400" y2="278" stroke="var(--d-rule)" stroke-width="1.2"/>
<text x="286" y="293" text-anchor="middle" fill="var(--d-ink)" class="t-mono" font-size="10.5" font-weight="600">Env 1</text>
<text x="400" y="293" text-anchor="middle" fill="var(--d-ink)" class="t-mono" font-size="10.5" font-weight="600">Env 2</text>
<line x1="286" y1="204.4" x2="400" y2="168.6" stroke="var(--d-sea)" stroke-width="2.4"/>
<circle cx="286" cy="204.4" r="4.2" fill="var(--d-sea)"/>
<circle cx="400" cy="168.6" r="4.2" fill="var(--d-sea)"/>
<text x="278" y="208.4" text-anchor="end" fill="var(--d-sea)" class="t-mono" font-size="10.5" font-weight="600">48.8%</text>
<text x="408" y="172.6" fill="var(--d-sea)" class="t-mono" font-size="10.5" font-weight="600">66.7%</text>
<line x1="286" y1="223.4" x2="400" y2="245.6" stroke="var(--d-red)" stroke-width="2.4"/>
<circle cx="286" cy="223.4" r="4.2" fill="var(--d-red)"/>
<circle cx="400" cy="245.6" r="4.2" fill="var(--d-red)"/>
<text x="278" y="227.4" text-anchor="end" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">39.3%</text>
<text x="408" y="249.6" fill="var(--d-red)" class="t-mono" font-size="10.5" font-weight="600">28.2%</text>
<circle cx="252" cy="312" r="3.5" fill="var(--d-sea)"/>
<text x="260" y="316" fill="var(--d-text)" class="t-sans" font-size="10">÷ multi-child parents (E2 &gt; E1)</text>
<circle cx="252" cy="328" r="3.5" fill="var(--d-red)"/>
<text x="260" y="332" fill="var(--d-text)" class="t-sans" font-size="10">÷ test-running parents (E1 &gt; E2)</text>
<rect x="466" y="78" width="202" height="260" rx="5" fill="var(--d-card)" stroke="var(--d-faint)" stroke-width="1"/>
<text x="478" y="99" fill="var(--d-ink)" class="t-sans" font-size="12.5" font-weight="600">C · Child Compactions</text>
<text x="478" y="115" fill="var(--d-muted)" class="t-sans" font-size="10.5">Env 2 total = 426 events</text>
<text x="478" y="156" fill="var(--d-red)" class="t-serif" font-size="26.5" font-weight="500">52.6%</text>
<text x="576" y="146" fill="var(--d-ink)" class="t-mono" font-size="11" font-weight="600">224 / 426</text>
<text x="576" y="160" fill="var(--d-muted)" class="t-sans" font-size="10.5">inside child</text>
<rect x="478" y="174" width="84.4" height="18" rx="3" fill="var(--d-sea)"/>
<rect x="564.4" y="174" width="91.6" height="18" rx="3" fill="var(--d-red)"/>
<text x="478" y="207" fill="var(--d-sea)" class="t-mono" font-size="10" font-weight="600">Top-level 202</text>
<text x="656" y="207" text-anchor="end" fill="var(--d-red)" class="t-mono" font-size="10" font-weight="600">Child 224</text>
<line x1="478" y1="224" x2="656" y2="224" stroke="var(--d-rule)" stroke-width="1" stroke-dasharray="2 3"/>
<text x="478" y="244" fill="var(--d-muted)" class="t-mono" font-size="10">7-DAY CACHED INPUT</text>
<text x="478" y="262" fill="var(--d-ink)" class="t-mono" font-size="12.5" font-weight="600">~97.9% <tspan fill="var(--d-muted)" font-size="10.5">(E1)</tspan> · ~97.1% <tspan fill="var(--d-muted)" font-size="10.5">(E2)</tspan></text>
<text x="478" y="290" fill="var(--d-muted)" class="t-mono" font-size="10">DEPTH ≥ 2 NESTING</text>
<text x="478" y="309" fill="var(--d-teal)" class="t-mono" font-size="13" font-weight="600">0 / ~4,200</text>
<text x="478" y="325" fill="var(--d-text)" class="t-sans" font-size="10">rule removed from profiles</text>
<text x="22" y="366" fill="var(--d-muted)" class="t-sans" font-size="10.2">Observational logs (Env 1: N = 929; Env 2: N = 3,339; ~96% single-provider). Motivates paired pilots; not proof of savings.</text>
</svg>
<figcaption><strong>Figure 4.</strong> Three structural observations across both environments: verbose explicit-delegation replies versus concise native sub-agents, denominator reversal on multi-child testing rates, and mid-run compactions occurring inside child threads.</figcaption>
</figure>

**The denominator changes the ranking.** Consider the share of parent runs in which two or more children each ran tests. Using multi-child parent runs as the denominator gives 48.8% (117/240) in Environment 1 and 66.7% (440/660) in Environment 2. Using parent runs with any test-running child as the denominator gives 39.3% (117/298) and 28.2% (440/1,562)—reversing the order of the two environments. Moreover, the logs record only that multiple children executed test commands (within a test-running child, the 90th percentile was 13 and 25 commands respectively), not that they ran duplicate suites or wasted time. Tiered verification is therefore a high-priority hypothesis to benchmark, not a proven result.

**Child threads overflow too.** In Environment 2, 224 of 426 context compactions (52.6%) occurred inside child threads. Capping final reply length does not keep a worker with an unbounded scope and unfiltered logs from exhausting its own context mid-run. The logs do not establish the cause, but the finding motivated the executor brief: one bounded deliverable, selective reading, summarized logs, and early escalation of scope changes.

### 8.4 Removing a rule

An earlier draft included a rule forbidding sub-agents from spawning further sub-agents (`Only the Coordinator delegates`). Across roughly 4,200 dispatches in both environments, zero dispatches nested beyond depth one. Zero observations do not prove that every host configuration prohibits recursion, but in these environments the rule had no observed effect and was removed from the profiles. Hosts without built-in depth limits may still need it.

---

## 9. Limitations and How to Evaluate These Prompts

The prompts were reviewed statically, traced against failure cases, and checked against primary documentation, but their runtime effect has not been benchmarked. The round caps (2 fix batches and 3 review starts in Profiles A/B; 2 fix batches in C; 1 fix batch in D; 2 design rounds, 1 fix batch, and 3 reviews in the standalone base rules) and the five-line reply cap are local policies. Field observations come from two environments heavily skewed toward one provider.

Before adopting changes, run a small paired pilot: pick five to ten representative tasks, run each from an identical base with fixed acceptance criteria and fixed routes, and vary one change at a time. Alternate run order, record cache state, and repeat variable cases. Track first-pass success, unresolved defects, elapsed wall-clock time, total billed or estimated cost across all agents, tokens by category, and human decision turns. A sample of this size cannot estimate effect sizes precisely, but it is enough to screen out regressions.

Prompt scaffolding encodes assumptions about current model limitations; Anthropic's account of its long-running harness notes removing components as newer models made them unnecessary. When a new model generation arrives, swap the `Routing` block, re-run the pilot, and delete any intermediate rule whose removal does not reduce quality. Three commitments are likely to outlast model turnover: human authority over direction and irreversible actions, observable verification of the final integrated candidate, and stopping honestly when something fails.

---

## 10. References

**OpenAI**
- [A Practical Guide to Building AI Agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/)
- [Codex Prompting Guide](https://developers.openai.com/cookbook/examples/codex/prompting/readme)
- [Codex AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md/)
- [Prompt Caching](https://developers.openai.com/api/docs/guides/prompt-caching)
- [Ultrafast Mode](https://developers.openai.com/api/docs/guides/ultrafast-mode)
- [Harness Engineering (2026-02)](https://openai.com/index/harness-engineering/)

**Google**
- [Gemini Prompt Design Strategies](https://aistudio.google.com/docs/prompting-strategies)
- [Gemini Thinking](https://aistudio.google.com/docs/thinking)
- [Context Caching](https://aistudio.google.com/docs/caching)
- [Towards a Science of Scaling Agent Systems (v3, 2026-04)](https://arxiv.org/html/2512.08296v3)

**Anthropic**
- [Building Effective Agents (2024-12)](https://www.anthropic.com/research/building-effective-agents)
- [How We Built Our Multi-Agent Research System (2025-06)](https://www.anthropic.com/research/multi-agent-research-system)
- [Effective Context Engineering for AI Agents (2025-09)](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
- [Harness Design for Long-Running Application Development (2026-03)](https://www.anthropic.com/research/harness-design-long-running-apps)
- [Claude Code memory](https://code.claude.com/docs/en/memory)

**Research**
- [Why Do Multi-Agent LLM Systems Fail? (MAST, NeurIPS 2025)](https://arxiv.org/abs/2503.13657v3)
- [Evaluating AGENTS.md (v3, 2026)](https://arxiv.org/abs/2602.11988v3)
- [Adversarial Review (2026)](https://arxiv.org/abs/2608.18167)
- [Correlated Errors in Large Language Models (ICML 2025)](https://arxiv.org/abs/2506.07962)

**Engineering reports and tools**
- Cognition: [Don't Build Multi-Agents (2025)](https://cognition.com/blog/dont-build-multi-agents) · [Multi-Agents: What's Actually Working (2026)](https://cognition.com/blog/multi-agents-working)
- Cursor: [Scaling Long-Running Autonomous Coding](https://cursor.com/blog/scaling-agents)
- Manus: [Context Engineering for AI Agents](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)
- [Git worktree documentation](https://git-scm.com/docs/git-worktree)
- [Spec Kit `analyze` command template](https://github.com/github/spec-kit/blob/main/templates/commands/analyze.md)
- [Gemini CLI context files](https://geminicli.com/docs/cli/gemini-md/) · [OpenCode rules](https://opencode.ai/docs/instructions/)

---

*An optional [Chinese translation](../../zh-CN/notes/multi-model-coding-prompts/index.html) of this article is also available.*
