# BriefReady | Round 2 build notes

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

## Test evidence and limitations

82 Vitest checks passed. The same 25 Playwright cases passed in Chrome and Edge on Windows. The suite covers approval resets, editing, copy and download, inert markup, narrow layouts and missing evidence. See tests/app.spec.ts, tests/ai.spec.ts and tests/rules.test.ts.

Across 12 synthetic requests, confirmed drafts contained 18 of 18 labelled phrases. The expected blocker category appeared in the first two questions for 10 of 10 labelled blockers. Both clear cases produced no questions. The evaluation checks that all automatic confirmations have matching source spans and that no checklist entry appears before approval. This cannot establish that every human-approved item is supported. The examples have been reused for regression testing. No freelancer interviews or usability study are claimed.

## Three Round 3 commitments

1. **Reply history and conflict review.** Keep earlier answers visible. If a ticket limit changes to a browser limit, show both replies and require a reviewer to resolve the change before approving the replacement.
2. **Multiple linked decisions.** Preserve several decisions in one brief and link each to affected checklist items and tests. Changing the voting limit must reopen voting tests while leaving a separately approved launch date intact.
3. **Local save and resume.** Export a versioned review file with a privacy warning. Restore quotes, answers, tests and approvals after a reload. Reject invalid files without overwriting the active draft and recheck every source link.

## Contribution and tools

CaffeinatedCoder has one member, Pratyaksha Prasad, responsible for the proposed workflow, product decisions, implementation, testing and documentation. OpenAI Codex generated substantial implementation code, UI, automated tests and documentation, ran checks and prepared deployment. Claude suggested planning changes and drafted an earlier proposal revision prompt. The demo data is synthetic. Local fonts and Lucide icons are documented in licenses. Dependency versions are recorded in pnpm-lock.yaml.
