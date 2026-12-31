// One-time synthetic evaluation. Expected phrases chosen before running the revised engine.
import {
  analyse,
  uncovered,
  brief,
  valid,
  scopeChecks,
} from "../src/engine.ts";
const cases = [
  [
    "We need a seed exchange. Gardeners list packets and neighbours request them. No messaging.",
    ["list packets", "request them"],
    ["messaging"],
  ],
  [
    "Build a reading log for pupils. Teachers can export a CSV. Our headteacher signs off. Budget £900. Launch by 4 June.",
    ["reading log", "export a CSV"],
    [],
  ],
  [
    "Make a bike repair queue. Mechanics diagnose faults. Riders collect their bikes when ready.",
    ["repair queue", "diagnose faults", "collect their bikes"],
    [],
  ],
  [
    "A dashboard for water tanks. Show a warning below 15%. Do not send SMS.",
    ["dashboard", "warning below 15%"],
    ["SMS"],
  ],
  [
    "Design a poster archive. Curators scan posters and editors approve them. We already have all the images.",
    ["scan posters", "approve them"],
    [],
  ],
  [
    "Need a route map for a fun run in three weeks. Budget is €650. No GPS tracking.",
    ["route map"],
    ["GPS tracking"],
  ],
  [
    "We want a volunteer roster. If a leader is absent, the deputy takes over.",
    ["volunteer roster", "deputy takes over"],
    [],
  ],
  [
    "Create a museum kiosk. It should read exhibit descriptions aloud. Visitors choose the language.",
    ["museum kiosk", "read exhibit descriptions aloud", "choose the language"],
    [],
  ],
  [
    "Please build a directory of local clubs. Hide private numbers. Parents browse by suburb.",
    ["directory", "Hide private numbers", "browse by suburb"],
    [],
  ],
  [
    "A site for a craft fair. Stallholders apply online. The committee votes on each application. No online payments.",
    ["site", "apply online", "votes on each application"],
    ["online payments"],
  ],
];
let full = 0,
  hit = 0,
  total = 0,
  excluded = 0,
  missed = 0;
for (const [request, expected, negative] of cases) {
  const rows = analyse(request),
    yes = rows.filter(
      (r) => r.state === "Confirmed" && r.category === "Deliverable",
    ),
    no = rows.filter((r) => r.state === "Excluded");
  const includes = (list, s) =>
    list.some((i) => i.text.toLowerCase().includes(s.toLowerCase()));
  const errors = expected.filter((e) => !includes(yes, e)),
    bad = negative.filter((e) => !includes(no, e) || includes(yes, e));
  const gaps = uncovered(request, rows).map((g) => g.quote);
  const output = brief("", request, rows, { id: 0 }, "");
  if (
    !rows.every((i) => !i.quote || valid(i, request)) ||
    gaps.some((g) => !output.includes(g)) ||
    output.includes("[ ] ")
  )
    throw Error("source/export failure");
  total += expected.length;
  hit += expected.length - errors.length;
  excluded += negative.length;
  missed += bad.length;
  if (!errors.length && !bad.length) full++;
  console.log(
    request,
    "\n Tasks:",
    yes.map((r) => r.text),
    "\n Missed:",
    errors,
    bad,
    "Context or Needs review:",
    gaps,
    "\n Other:",
    rows.filter((r) => r.category !== "Deliverable").map((r) => r.category),
    scopeChecks(request, rows).map((c) => c.category),
  );
}
console.log({ full, hit, total, excluded, missed });
