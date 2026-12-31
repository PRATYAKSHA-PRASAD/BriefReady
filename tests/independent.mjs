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
    "Build a lost property board. Porters log items, students claim them and supervisors approve claims. No chat.",
    ["lost property board", "log items", "claim them", "approve claims"],
    ["chat"],
  ],
  [
    "Could you design a menu for our cafe? Under £850, by the start of September.",
    ["design a menu"],
    [],
  ],
  [
    "Our existing calendar is confusing. Add a week view. Do not add notifications.",
    ["week view"],
    ["notifications"],
  ],
  [
    "Create a birdwatching journal. Observers record sightings and researchers export records. No location tracking.",
    ["birdwatching journal", "record sightings", "export records"],
    ["location tracking"],
  ],
  [
    "Customers browse secondhand books. Shops update stock each night.",
    ["browse secondhand books", "update stock"],
    [],
  ],
  [
    "A web app for an orchestra. Players audition online. Conductors rate performances.",
    ["web app", "audition online", "rate performances"],
    [],
  ],
  [
    "Please send monthly rent alerts to flatmates via email on the 1st.",
    ["rent alerts"],
    [],
  ],
  [
    "Could you build a page for a chess club? Members reserve a board. Spectators see the results.",
    ["build a page", "reserve a board", "see the results"],
    [],
  ],
  [
    "We need a repair tracker for laptops. Engineers replace parts, the manager checks costs and customers receive an invoice.",
    ["repair tracker", "replace parts", "checks costs", "receive an invoice"],
    [],
  ],
  [
    "Make a dog walking app. Owners post routes and walkers accept jobs. No in-app payments.",
    ["dog walking app", "post routes", "accept jobs"],
    ["in-app payments"],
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
