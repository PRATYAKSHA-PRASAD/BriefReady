import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyse, questions, brief, valid } from "../src/engine.ts";
const rows = JSON.parse(
  readFileSync(new URL("heldout.json", import.meta.url), "utf8"),
);
let count = 0,
  recovered = 0,
  hits = 0,
  blockers = 0;
for (const [s, labels, key, excluded] of rows) {
  const findings = analyse(s),
    yes = findings.filter((i) => i.state === "Confirmed");
  const blank = {
    id: 0,
    approved: false,
    rule: "",
    answer: "",
    tests: [],
    options: [],
    cells: [],
  };
  assert.equal(new Set(findings.map((i) => i.id)).size, findings.length);
  assert.ok(yes.every((i) => valid(i, s)));
  assert.ok(!brief("", s, findings, blank, "").includes("[ ] "));
  if (!key) assert.equal(questions(findings).length, 0);
  if (excluded)
    assert.ok(!yes.some((y) => y.text.toLowerCase().includes(excluded)));
  const matches = labels.filter((l) =>
    yes.some((y) => y.text.toLowerCase().includes(l.toLowerCase())),
  );
  const qs = questions(findings);
  const hit = qs.slice(0, 2).some((q) => q.category === key);
  if (key) {
    blockers++;
    if (hit) hits++;
  }
  count += labels.length;
  recovered += matches.length;
  console.log(
    s,
    "\n",
    yes.map((y) => y.text).join(" | "),
    "\n",
    matches.length + "/" + labels.length,
    key ? (hit ? "hit" : "miss") : "no blocker",
    qs.map((i) => i.question),
    excluded && yes.some((y) => y.text.toLowerCase().includes(excluded))
      ? "EXCLUSION ERROR"
      : "",
  );
}
console.log({ count, recovered, hits, blockers });

assert.equal(count, recovered);
assert.equal(hits, blockers);
