# BriefReady

Open [the published app](https://pratyaksha-prasad.github.io/BriefReady/) for optional on-device models or open docs/index.html for offline review.

## Review and export

The app separates some context statements from requested work, recognises budget ceilings and month boundaries, and splits common role changes. Source questions stay linked as evidence. The client message uses follow-ups and includes up to five priority questions. Unclassified passages appear under Needs review and in the internal export. Budget and timeline facts go under project details after approval. The reviewer can add missing scope questions and correct classifications manually. A heuristic warning flags some mixed-language requests.

## Additional evaluation

Run `node --experimental-strip-types tests/independent.mjs` to check the ten most recent synthetic examples. Confirmed tasks contained 23 of 25 labelled action phrases. All four exclusions were recognised. Two orchestra actions were left under Needs review. Three requests combined separate roles. A laptop repair request triggered a software bug prompt. Some audience prompts were redundant. Phrase coverage does not measure question quality or task separation.

The earlier ten examples in tests/fresh.mjs now yield 21 of 23 action phrases and four of four exclusions. Those examples were used during development. The results of both checks are in tests/.

Chrome downloaded Qwen and produced drafts on seven earlier public examples. MiniLM also returned suggestions on those seven examples. The suggestions could be repetitive or irrelevant. Run `node tests/verify-live.mjs --quick` to compare the public app with docs/index.html and exercise the review. Omit --quick for a fresh Chrome download of about 407 MB, local generation and a SHA-256 check. The regular browser suite uses real MiniLM and simulated native language model replies.

A local review workspace with optional on-device AI for freelancers and small teams. CodePulse 48, Round 2. CaffeinatedCoder - Pratyaksha Prasad.

[Open BriefReady](https://pratyaksha-prasad.github.io/BriefReady/) · [Round 2 evidence and commitments](ROUND2.md)

## Try it
Open the standalone docs/index.html in Chrome or Edge, or build the source and open dist/index.html. No account, backend or AI key is needed.

1. Paste a request after removing private details, or load Festival voting. Choose Review request.
2. Select a quote to locate its source. Edit misclassifications. Highlight missed text and choose Add finding. Approve each supported item separately.
3. Copy the questions or reorder them. On the usage limit, choose Compare readings. Try two examples or enter two hypotheses and compare actions, data and dependencies. The score counts pairs of different, nonempty strings. Review the differences yourself.
4. For a synthetic demo, enter "Yes, one vote per ticket" as the reply. Set the agreed requirement to "Allow one vote per ticket across devices". For the test use "a used ticket votes again" and "all tallies remain unchanged". Approve.
5. Open Final brief. Edit and approve checklist entries here. Copy the text, download it or print to PDF. Return to the ledger, change the answer and verify that the old test disappears from the approved export.

## Optional local AI

On the hosted Review screen choose Find more questions and then Run local AI. The first use loads approximately 35 MB. The standalone HTML keeps the core review offline. See [model details, licenses and limitations](docs/ai/README.md).

### Generate drafts on the device

After Review request, select **Generate drafts**. An already available browser language model can run locally. Otherwise the reviewer can opt into Qwen3 0.6B via Wllama, with a 397 MB model download plus about 10 MB of runtime files. The model sees the complete request, including clauses the rules missed. It can propose new questions and source excerpts. Selecting an excerpt still requires separate approval before checklist export.

In the Decision Ledger, **Draft two readings** proposes hypothetical actions, records and dependencies. Enter an actual reply before choosing **Draft test from reply**. The model suggests a starting condition. The client reply is copied verbatim into the rule and expected result because a trial model reversed a blocking decision. Edit these fields for clarity before approval. The app rejects comparisons with identical action, data and dependency rows. Updating the answer invalidates approval.

The change from the original plan addresses unfamiliar projects while retaining local processing. The core workflow can run immediately without either model. Generation may take minutes or fail on constrained devices. The deployed site downloads model assets only on demand. Client text is processed in the browser. See [models, attribution and testing](docs/ai/generator/README.md).

## Build and test
Use Node 24 and pnpm 11. Run these from the project folder.

    pnpm install --frozen-lockfile --ignore-scripts
    pnpm dev
    pnpm build
    pnpm test
    pnpm exec playwright install chromium
    pnpm e2e
    node --experimental-strip-types tests/evaluate.mjs

To use installed Chrome or Edge, set BROWSER_CHANNEL to chrome or msedge before pnpm e2e. The browser tests open the built dist/index.html. Rebuild after changes. The copy test writes a sample to the clipboard. GitHub Pages serves docs on main. After rebuilding, copy dist/index.html to docs/index.html before pushing.

## How it works
- src/guidance.ts offers example interpretations and test prompts. These stay separate from client answers.
- src/engine.ts identifies gaps in quote coverage, splits clauses and common multi-role actions, matches English cues, preserves source offsets, flags missing ownership, uncertainty, exclusions and some conflicts, and builds the export from current approvals.
- src/main.ts handles the editor, manual findings, quote links, questions, one decision and editable test rows. Each linked approval is removed on edit. Switching decisions requires confirmation if there is entered work.
- src/style.css and src/art.ts provide the responsive workspace, local fonts and original SVG illustration. Vite bundles the app, styles, fonts and icons into one HTML file.
- No network service processes requests. Inputs are escaped for display. Content stays in memory unless copied or downloaded. Clear or close the tab to discard it. A downloaded text file is for reading, not restoration.

## Evaluation
The automated browser suite uses simulated native generation responses and exercises the real MiniLM model. A separate Chrome smoke test uses real Qwen weights served from a verified local file. An initial run proposed a kiln integration absent from the request. This led to restricting AI checklist candidates to exact excerpts. Human review remains necessary for meaning and relevance.

130 Vitest checks passed and 33 Playwright tests passed in each of Chrome and Edge on Windows. Browser tests include clipboard and file export, manual corrections, reset, approval invalidation, markup handling, a network check and widths of 360, 390, 768 and 1280 CSS pixels.

The 12 synthetic requests in tests/heldout.json were labelled before engine development. On the initial run 18/18 labelled phrases appeared in confirmed drafts and 10/10 expected blocker categories were in the first two questions. The two clear requests had no automatic questions. See tests/results.txt for the latest rerun. The test counts phrase containment, not separate tasks, and categories, not question quality. It does not establish semantic accuracy, user satisfaction, or zero unsupported items after human approval. These are synthetic examples, not client data or interviews.

## Limitations and differences from the plan
Rules are narrow English heuristics. They can miss unusual wording, unnamed dependencies, abbreviations, negation and complex date relationships. A single finding may include multiple deliverables. Unclear terms may coexist with a confirmed base requirement. Review every line, including exclusions, before sharing. Text edits and approval are human decisions. Manual review can start from scratch. Drafts are not persistent. Replacing the original request discards the previous review after confirmation. Clipboard restrictions can require manual copying. Static local checks and an editable comparison replace any need for external AI.

## Proposed Round 3 improvements
1. Store reply history and surface conflicting answers for resolution.
2. Track multiple related decisions, reopening only affected approvals.
3. Save and resume a structured local review file with validation and a confidentiality warning.

## Attribution
Solo project by Pratyaksha Prasad. OpenAI Codex assisted with planning, design, implementation, testing and documentation. Claude contributed planning suggestions and drafted an earlier proposal revision prompt. Optional semantic matching runs MiniLM locally via ONNX Runtime Web. Lucide icons and the Inter and Source Serif 4 fonts are bundled locally. Their notices are included in licenses and embedded in the built HTML.
