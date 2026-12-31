# BriefReady | Round 2 build notes

Open [the published app](https://pratyaksha-prasad.github.io/BriefReady/) for optional on-device models or open docs/index.html for offline review.

## Review and export

The app separates some context statements from requested work, recognises budget ceilings and month boundaries, and splits common role changes. Source questions stay linked as evidence. The client message uses follow-ups and includes up to five priority questions. Unclassified passages appear under Needs review and in the internal export. Budget and timeline facts go under project details after approval. The reviewer can add missing scope questions and correct classifications manually. A heuristic warning flags some mixed-language requests.

## Additional evaluation

Run `node --experimental-strip-types tests/independent.mjs` to check the ten most recent synthetic examples. Confirmed tasks contained 23 of 25 labelled action phrases. All four exclusions were recognised. Two orchestra actions were left under Needs review. Three requests combined separate roles. A laptop repair request triggered a software bug prompt. Some audience prompts were redundant. Phrase coverage does not measure question quality or task separation.

The earlier ten examples in tests/fresh.mjs now yield 21 of 23 action phrases and four of four exclusions. Those examples were used during development. The results of both checks are in tests/.

Chrome downloaded Qwen and produced drafts on seven earlier public examples. MiniLM also returned suggestions on those seven examples. The suggestions could be repetitive or irrelevant. Run `node tests/verify-live.mjs --quick` to compare the public app with docs/index.html and exercise the review. Omit --quick for a fresh Chrome download of about 407 MB, local generation and a SHA-256 check. The regular browser suite uses real MiniLM and simulated native language model replies.

[Open the app](https://pratyaksha-prasad.github.io/BriefReady/) · [Reproduce the checks](README.md#build-and-test)

## Who it helps

A freelancer quoting a festival site needs to know what “vote once” means. A browser limit can use a local flag. A ticket limit needs ticket entry, validation and a shared record of used tickets. BriefReady helps expose the difference before a quote is agreed.

## Completed workflow

1. Paste up to 10,000 characters after removing private details. Four synthetic examples and manual review are available.
2. Review confirmed, unclear, missing and excluded items. Follow a quote to its exact occurrence, check unmarked passages, edit classifications and reorder client questions.
3. Compare two readings for one decision. The ledger counts differences in action, stored data and external dependencies. Example readings are editable hypotheses. Initial questions use rule priorities and reviewers can change their order.
4. Enter the reply, agreed rule and observable acceptance tests. Changing the reply removes the previous approval. Switching decisions can replace prior work and requires confirmation when populated.
5. Edit the overview and checklist. Approve supported work, leave uncertain items open and copy, download or print the current brief.

## Implementation and changes

The app runs deterministic English rules in the browser. After the travel and wishlist examples exposed gaps, we added an optional second review. Find more questions uses [MiniLM with ONNX Runtime Web](docs/ai/README.md) on the device to rank a question library by meaning. Action-based prompts can supplement weak library matches. Suggestions require manual selection and only enter the Missing section. A failed download leaves the core workflow available. TypeScript represents findings, source offsets and the active decision. Vite bundles the app into a single page so reviewers can also open it offline. GitHub Pages hosts the public copy. No service receives pasted requests from the app. There are no accounts, persistent drafts, analytics, external model calls or runtime API keys. A saved export may contain private text.

The build uses a static page instead of a server framework. It uses exact source checks and manual correction. The comparison score describes differences in typed entries, so a paraphrase can inflate it. The source check establishes where words appear. Reviewers decide whether the wording actually supports the claim.

### Generate drafts on the device

After Review request, select **Generate drafts**. An already available browser language model can run locally. Otherwise the reviewer can opt into Qwen3 0.6B via Wllama, with a 397 MB model download plus about 10 MB of runtime files. The model sees the complete request, including clauses the rules missed. It can propose new questions and source excerpts. Selecting an excerpt still requires separate approval before checklist export.

In the Decision Ledger, **Draft two readings** proposes hypothetical actions, records and dependencies. Enter an actual reply before choosing **Draft test from reply**. The model suggests a starting condition. The client reply is copied verbatim into the rule and expected result because a trial model reversed a blocking decision. Edit these fields for clarity before approval. The app rejects comparisons with identical action, data and dependency rows. Updating the answer invalidates approval.

The change from the original plan addresses unfamiliar projects while retaining local processing. The core workflow can run immediately without either model. Generation may take minutes or fail on constrained devices. The deployed site downloads model assets only on demand. Client text is processed in the browser. See [models, attribution and testing](docs/ai/generator/README.md).

## Test evidence and limitations

The automated browser suite uses simulated native generation responses and exercises the real MiniLM model. A separate Chrome smoke test uses real Qwen weights served from a verified local file. An initial run proposed a kiln integration absent from the request. This led to restricting AI checklist candidates to exact excerpts. Human review remains necessary for meaning and relevance.

130 Vitest checks passed. The same 33 Playwright cases passed in Chrome and Edge on Windows. The suite covers approval resets, editing, copy and download, inert markup, narrow layouts and missing evidence. See tests/app.spec.ts, tests/ai.spec.ts and tests/rules.test.ts.

Across 12 synthetic requests, confirmed drafts contained 18 of 18 labelled phrases. The expected blocker category appeared in the first two questions for 10 of 10 labelled blockers. Both clear cases produced no questions. The evaluation checks that all automatic confirmations have matching source spans and that no checklist entry appears before approval. This cannot establish that every human-approved item is supported. The examples have been reused for regression testing. No freelancer interviews or usability study are claimed.

## Three Round 3 commitments

1. **Reply history and conflict review.** Keep earlier answers visible. If a ticket limit changes to a browser limit, show both replies and require a reviewer to resolve the change before approving the replacement.
2. **Multiple linked decisions.** Preserve several decisions in one brief and link each to affected checklist items and tests. Changing the voting limit must reopen voting tests while leaving a separately approved launch date intact.
3. **Local save and resume.** Export a versioned review file with a privacy warning. Restore quotes, answers, tests and approvals after a reload. Reject invalid files without overwriting the active draft and recheck every source link.

## Contribution and tools

CaffeinatedCoder has one member, Pratyaksha Prasad, responsible for the proposed workflow, product decisions, implementation, testing and documentation. OpenAI Codex generated substantial implementation code, UI, automated tests and documentation, ran checks and prepared deployment. Claude suggested planning changes and drafted an earlier proposal revision prompt. The demo data is synthetic. Local fonts and Lucide icons are documented in licenses. Dependency versions are recorded in pnpm-lock.yaml.
