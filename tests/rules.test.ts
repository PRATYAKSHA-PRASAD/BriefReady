import { test, expect } from "vitest";
import { analyse, questions, valid, examples } from "../src/engine";
const has = (s: string, k: string) => analyse(s).some((i) => i.category === k);
test.each([
  "No login",
  "Without checkout",
  "Do not add chat",
  "Don’t include payments",
  "Skip accounts",
  "Email is not required",
  "No customer data",
  "Avoid registration",
])("excludes %s", (s) => {
  expect(has(s, "exclusion")).toBe(true);
  expect(has(s, "Deliverable")).toBe(false);
});
test.each([
  "Maybe add comments",
  "Add accounts later",
  "Optional subscription",
  "Could we include a feed?",
  "If possible show more",
  "We might need video",
])("optional %s", (s) => {
  expect(has(s, "optional")).toBe(true);
  expect(has(s, "Deliverable")).toBe(false);
});
test.each(["ASAP", "soon", "quickly", "next week", "urgent"])(
  "imprecise date %s",
  (s) => expect(has("Build a form " + s, "date")).toBe(true),
);
test.each(["modern", "simple", "nice", "beautiful", "clean"])("style %s", (s) =>
  expect(has("Design a " + s + " page", "style")).toBe(true),
);
test.each([
  "We will provide images",
  "We’ll send photos",
  "Client will supply logos",
  "I can provide content",
])("owner %s", (s) => {
  expect(has(s, "Owner")).toBe(true);
  expect(has(s, "owner")).toBe(false);
});
test.each(examples)("all source spans match for %s", (_, __, s) => {
  for (const i of analyse(s))
    if (i.state !== "Missing") expect(valid(i, s)).toBe(true);
});
test("same source twice", () =>
  expect(analyse("Build a page. Build a page.")).toHaveLength(1));
test("mixed negation", () =>
  expect(analyse("Build a shop without payments").map((i) => i.state)).toEqual([
    "Confirmed",
    "Excluded",
  ]));
test("unknown words remain reviewable", () =>
  expect(has("Zoogle bimple", "scope")).toBe(true));
test("rank deadline first", () =>
  expect(questions(analyse("Add a few forms. Deliver ASAP."))[0].category).toBe(
    "date",
  ));
test("only ask for unavailable assets", () =>
  expect(
    questions(analyse("Add images. We will supply photos.")).some((i) =>
      i.question.includes("images"),
    ),
  ).toBe(true));
test("supplied asset", () =>
  expect(has("Add photos. I will supply photos.", "owner")).toBe(false));
test("contact routing", () =>
  expect(has("Add a contact form", "destination")).toBe(true));
test("explicit delivery date", () =>
  expect(has("Launch by 22 June", "Deadline")).toBe(true));
test("recheck quote on source edit", () =>
  expect(valid(analyse("Create a menu")[0], "New menu")).toBe(false));
test("scope qualifier remains open", () =>
  expect(has("Limit purchases to once per week", "identity")).toBe(true));
test("deduplicate payment questions", () =>
  expect(
    questions(analyse("Add checkout. Handle payments.")).filter(
      (i) => i.category === "payment",
    ),
  ).toHaveLength(1));
test("two different dates", () =>
  expect(has("Launch 9 July. Launch 10 July.", "date")).toBe(true));
test("no duplicate owner question", () =>
  expect(has("Add photos. We’ll send photos.", "owner")).toBe(false));
test("two clauses", () =>
  expect(has("Create a home page, no contact form", "exclusion")).toBe(true));
test("exclude already available assets", () =>
  expect(has("We already have a logo", "Deliverable")).toBe(false));

test("one question for conflicting dates", () =>
  expect(
    questions(analyse("Build a shop. Launch by Friday. Deadline Monday.")),
  ).toHaveLength(1));
test("challenge positive and negative claims", () =>
  expect(has("Add a blog. No blog.", "conflict")).toBe(true));
test("with no login", () =>
  expect(analyse("Build a website with no login").map((i) => i.state)).toEqual([
    "Confirmed",
    "Excluded",
  ]));
test("do not ask about excluded contact forms", () =>
  expect(has("No contact form. Build a map.", "destination")).toBe(false));
test("vague performance alone is not a deliverable", () =>
  expect(has("It should be fast.", "Deliverable")).toBe(false));

import { brief, type Decision } from "../src/engine";
const blank: Decision = {
  id: 0,
  approved: false,
  answer: "",
  rule: "",
  options: [],
  cells: [],
  tests: [],
};
test("may is a possibility, not a deadline", () =>
  expect(analyse("We may want a store").map((i) => i.state)).toEqual([
    "Unclear",
  ]));
test("split common list with exact citations", () => {
  const s = "Add a gallery, a map and a contact form.";
  const rows = analyse(s).filter((i) => i.state === "Confirmed");
  expect(rows).toHaveLength(3);
  expect(rows.every((i) => valid(i, s))).toBe(true);
});
test("keep the task when its deadline is extracted", () =>
  expect(analyse("Build a store by 12 May.").map((i) => i.text)).toEqual([
    "by 12 May",
    "Build a store",
  ]));
test("no duplicate findings IDs after combining dates", () => {
  const rows = analyse("Build an app. Launch Friday. Launch Monday. No login.");
  expect(new Set(rows.map((i) => i.id)).size).toBe(rows.length);
  expect(rows.some((i) => i.category === "date")).toBe(true);
});
test("disputed exclusion cannot contradict approved rule", () => {
  const s = "Add a blog. No blog. No login.";
  const items = analyse(s);
  const d = {
    ...blank,
    id: items.find((i) => i.category === "conflict")!.id,
    approved: true,
    answer: "Yes",
    rule: "Build a blog",
    tests: [["open blog", "show posts"]],
  };
  const out = brief("", s, items, d, "");
  expect(out).toContain("[ ] Build a blog");
  expect(out.split("EXCLUSIONS\n")[1].split("\n\n")[0]).toBe("- No login");
  expect(out).toContain("CONFLICTING SOURCE WORDING");
});
test("a stale quote cannot reach the checklist", () => {
  const items = analyse("Build a shop.");
  items[0].approved = true;
  expect(brief("", "Build a blog.", items, blank, "")).not.toContain("[ ]");
});
test("group travel separates requirements from booking assumptions", () => {
  const s =
    "Create a website to book flights in bulk and cabs for families, minimising costs.";
  const rows = analyse(s);
  expect(rows.filter((i) => i.state === "Confirmed")).toHaveLength(2);
  expect(questions(rows).map((i) => i.category)).toEqual([
    "bookingFlow",
    "group",
    "transfer",
    "savings",
    "groupPayment",
  ]);
  expect(
    rows.filter((i) => i.state !== "Missing").every((i) => valid(i, s)),
  ).toBe(true);
});
test.each([
  ["Build a tool to help beekeepers catalogue unusual hive sounds.", "journey"],
  ["We need an app for finding lost toys soon.", "boundary"],
  ["Create a platform to lend sporting equipment.", "exchange"],
  ["Make a system to match volunteer tutors to students.", "matching"],
  ["Build a greenhouse dashboard.", "data"],
  ["Visitors can book a kiln.", "availability"],
  ["Send alerts to drivers.", "notify"],
  ["Allow customers to upload documents.", "files"],
  ["Develop a website to automate meal planning.", "automation"],
  ["Managers can approve changes.", "approval"],
])("follow up on %s", (s, cat) =>
  expect(questions(analyse(s)).some((i) => i.category === cat)).toBe(true),
);
test("avoid probes for explicitly excluded travel", () =>
  expect(
    questions(analyse("Build a static page. No flight bookings. No cabs.")),
  ).toEqual([]));

test("separate creator, viewer and contributor without inferring payment or files", () => {
  const s =
    "Build an app for couples getting married to upload a wish list and the guests coming to the reception can see the wish list and contribute accordingly";
  const rows = analyse(s);
  expect(
    rows.filter((r) => r.category === "Deliverable").map((r) => r.text),
  ).toEqual([
    "Couples can upload a wish list",
    "Guests can see the wish list",
    "Guests can contribute toward wishlist items",
  ]);
  expect(questions(rows).map((r) => r.category)).toEqual([
    "giftMethod",
    "registryAccess",
    "duplicateGift",
    "registryEntry",
    "privacy",
  ]);
  expect(rows.every((r) => r.state === "Missing" || valid(r, s))).toBe(true);
});
test("distinguish actual files from upload as a general verb", () => {
  expect(has("Couples can upload a wishlist as a PDF.", "files")).toBe(true);
  expect(has("Vendors can upload their product listings.", "files")).toBe(
    false,
  );
  expect(has("Vendors can upload their product listings.", "entryMethod")).toBe(
    true,
  );
});
test("skip questions about an established access method", () => {
  expect(
    has("Guests can see a wishlist through a private link.", "registryAccess"),
  ).toBe(false);
});
test("preserve shared object and exact source offsets", () => {
  const s =
    "Build a site where writers can submit stories and editors can view and edit stories.";
  const rows = analyse(s);
  expect(
    rows.filter((r) => r.state === "Confirmed").map((r) => r.text),
  ).toEqual([
    "Writers can submit stories",
    "Editors can view stories",
    "Editors can edit stories",
  ]);
  expect(rows.every((r) => r.state === "Missing" || valid(r, s))).toBe(true);
  expect(questions(rows).map((r) => r.category)).toEqual([
    "visibility",
    "handoff",
  ]);
});
test("do not detach a conditional action", () => {
  const rows = analyse(
    "Guests can see the list and contribute only if invited.",
  );
  expect(rows.filter((i) => i.state === "Confirmed")).toHaveLength(1);
});
test("cross-role checks use the roles in unfamiliar requests", () => {
  const qs = questions(
    analyse(
      "Design a portal where beekeepers can post hive records and inspectors can review entries.",
    ),
  );
  expect(
    qs.some(
      (i) =>
        i.question.includes("inspectors") && i.question.includes("beekeepers"),
    ),
  ).toBe(true);
});

import { followUps } from "../src/engine";
test("separate product, measurements, comparison and result without deciding how data is captured", () => {
  const s =
    "Please build a PWA, which takes body measurements and according to the measurements when someone does online shopping it compares the brand's size chart and tells the shopper which size to order.";
  const rows = analyse(s);
  const tasks = rows.filter((i) => i.category === "Deliverable");
  expect(tasks.map((i) => i.text)).toEqual([
    "Build a progressive web app (PWA)",
    "Collect the shopper’s measurements",
    "Compare the shopper’s measurements with the brand's size chart",
    "Show the shopper which size to order",
  ]);
  expect(rows.every((i) => i.state === "Missing" || valid(i, s))).toBe(true);
  expect(questions(rows).map((i) => i.category)).toEqual(
    expect.arrayContaining([
      "measurementInput",
      "chartSource",
      "fitRule",
      "noSize",
      "retention",
      "productSelection",
    ]),
  );
  expect(followUps(rows).some((i) => i.title === "Fit preference")).toBe(true);
});
test("honour specific decisions", () => {
  const s =
    "A tool that takes body measurements manually and compares them to a brand size chart. Discard the measurements after use. Size up when between sizes.";
  expect(questions(analyse(s)).map((i) => i.category)).not.toContain(
    "measurementInput",
  );
  expect(questions(analyse(s)).map((i) => i.category)).not.toContain(
    "retention",
  );
  expect(questions(analyse(s)).map((i) => i.category)).not.toContain("fitRule");
});
test.each([
  [
    "Build a tool that reads vibration data, compares it with normal values and flags faulty turbines",
    "Read vibration data",
    "Flag faulty turbines",
  ],
  [
    "Create a platform that collects soil samples, calculates acidity and suggests crops",
    "Collect soil samples",
    "Suggest crops",
  ],
  [
    "Make a system that scans handwritten recipes and converts them to metric units",
    "Scan handwritten recipes",
    "Convert them to metric units",
  ],
])("derive review questions from actions in %s", (s, first, last) => {
  const rows = analyse(s);
  expect(
    rows.filter((i) => i.state === "Confirmed").map((i) => i.text),
  ).toEqual(expect.arrayContaining([first, last]));
  expect(questions(rows).some((i) => i.question.includes(first))).toBe(true);
  expect(followUps(rows).some((i) => i.question.includes(last))).toBe(true);
});
test("avoid presenting conditional steps as independent tasks", () => {
  const s =
    "Build a tool that reads a label and shows a price only if the product is available.";
  expect(analyse(s).filter((i) => i.state === "Confirmed")).toHaveLength(1);
});

import { reviewSuggestions, clean } from "../src/generate";
test("model work requires an exact unique quote and remains unapproved", () => {
  const s = "Build a catalogue. No payments. Add maps. Add maps.";
  const rows = reviewSuggestions(
    {
      requirements: [
        { quote: "Build a catalogue", task: "Build a searchable list" },
        { quote: "payments", task: "Take payments" },
        { quote: "Add maps", task: "Provide maps" },
        { quote: "add chat", task: "Chat" },
      ],
    },
    s,
    [],
  );
  expect(rows).toHaveLength(1);
  expect(rows[0].approved).toBe(false);
  expect(rows[0].text).toBe("Build a catalogue");
  expect(valid(rows[0], s)).toBe(true);
  expect(brief("", s, rows, blank, "")).not.toContain("[ ]");
});
test("untrusted or duplicate model output has bounded effects", () => {
  const model = {
    questions: [
      { question: "Who updates prices?", topic: "Price changes" },
      { question: "Who updates prices?", topic: "Other" },
      { question: "Invalid text", topic: "Skip" },
    ],
  };
  const rows = reviewSuggestions(model, "", []);
  expect(rows.map((i) => i.state)).toEqual(["Missing"]);
  expect(reviewSuggestions(model, "", rows)).toEqual([]);
  expect(clean("a".repeat(301))).toBe("");
  expect(reviewSuggestions(null, "", [])).toEqual([]);
});

test("a model cannot turn background context into a new integration", () => {
  const source = "Some glazes ruin other pieces if fired together.";
  expect(
    reviewSuggestions(
      {
        requirements: [
          { quote: source, task: "Integrate with the kiln controller" },
        ],
      },
      source,
      [],
    ),
  ).toEqual([]);
});

import { distinctReadings } from "../src/generate";
test("different labels with identical build implications cannot replace an existing comparison", () => {
  expect(
    distinctReadings(
      ["Manage kiln", "Handle kiln"],
      [
        ["Configure.", "configure"],
        ["status", "Status "],
        ["None", "None"],
      ],
    ),
  ).toBe(false);
  expect(
    distinctReadings(
      ["Staff review", "Automatic block"],
      [
        ["Review", "Block"],
        ["status", "Status "],
        ["None", "None"],
      ],
    ),
  ).toBe(true);
});

import { anchoredTest } from "../src/generate";
test("preserve the client decision verbatim instead of a model prediction", () => {
  const reply = "Block the firing if incompatible glazes are in the same kiln.";
  expect(anchoredTest(reply, "When an artist starts a firing")).toEqual({
    rule: reply,
    when: "an artist starts a firing",
    expected: reply,
  });
  expect(anchoredTest("Maybe", "on submit")).toBeNull();
  expect(anchoredTest(reply, "When " + reply)?.when).toBe(
    "incompatible glazes are in the same kiln",
  );
  expect(anchoredTest("Reject duplicates", "Reject duplicates.")).toBeNull();
});

test.each([
  [
    "Our library lends out telescopes. Members reserve one for a weekend and staff inspect it when it comes back. What happens if it is damaged?",
    ["clientQuestion", "availability", "return", "overdue"],
    2,
  ],
  [
    "I need a tool where volunteers photograph beach litter and the system counts plastic bottles across overlapping photos.",
    ["countMethod", "overlap", "correction"],
    2,
  ],
  [
    "Create a rehearsal planner that matches musicians with rooms based on instrument, capacity and availability. Never double-book a room.",
    ["priorities", "ties", "collision"],
    2,
  ],
  [
    "An app for hikers to mark broken trail signs offline and sync reports when they reconnect. No accounts.",
    ["retry", "merge", "anonymous"],
    1,
  ],
] as const)(
  "preserve evidence and ask relevant questions for %s",
  (request, topics, count) => {
    const found = analyse(request);
    expect(found.filter((i) => i.state === "Confirmed")).toHaveLength(count);
    expect(found.filter((i) => i.quote).every((i) => valid(i, request))).toBe(
      true,
    );
    expect(
      questions(found)
        .map((i) => i.category)
        .sort(),
    ).toEqual([...topics].sort());
  },
);
test("keep the client's original question as evidence for the follow-up", () => {
  const s = "What happens if the item breaks?";
  const row = questions(analyse(s))[0];
  expect(row.quote).toBe(s);
  expect(row.question).toMatch(/If the item breaks, what result/);
});
test("read-only offline access does not imply uploads", () => {
  expect(
    has("Create an offline reference guide for birdwatchers.", "retry"),
  ).toBe(false);
});
test("a booking restriction is included but an excluded feature stays excluded", () => {
  const rows = analyse("Never double-book a desk. No login.");
  expect(rows.find((r) => r.category === "Deliverable")?.text).toBe(
    "Never double-book a desk",
  );
  expect(rows.find((r) => r.category === "exclusion")?.text).toBe("No login");
});

const cases = [
  "Members should be able to pause membership. Trainers mark attendance. Admin sees who hasn't paid.",
  "The app must not store any personal data. Save each customer's phone number for reminders.",
  "Budget is $500. Timeline 2 weeks. Need an inventory tracker for my shop.",
  "Hi team, hope you're doing well. As discussed, we'd love to get started. Thanks, Rahul",
  "Hey! can u make something for my bakery, ppl should order cakes online and pick a date. need it before diwali, budget is around 20k",
  "Please redesign our existing website to look like Apple's. Keep the content same.",
  "Fix the bug where checkout charges twice.",
  "Make a wedding wishlist app where the couple adds gifts and guests can contribute",
  "Users upload resumes and recruiters shortlist them.",
];
const tasksOf = (s: string) =>
  analyse(s).filter(
    (i) => i.state === "Confirmed" && i.category === "Deliverable",
  );
test("capture all member, trainer and admin actions", () =>
  expect(tasksOf(cases[0])).toHaveLength(3));
test("surface personal data conflict and quote both sides", () => {
  const rows = analyse(cases[1]);
  expect(
    rows.some(
      (i) => i.category === "conflict" && i.quote.includes("phone number"),
    ),
  ).toBe(true);
  expect(
    rows.some((i) => i.disputed && i.quote.includes("personal data")),
  ).toBe(true);
  expect(tasksOf(cases[1])).toHaveLength(0);
});
test("separate cost and duration from the work", () => {
  expect(analyse(cases[2]).map((i) => i.category)).toEqual(
    expect.arrayContaining(["Budget", "Timeline", "Deliverable"]),
  );
});
test("small talk is not work", () => expect(tasksOf(cases[3])).toHaveLength(0));
test("informal budget and holiday deadline", () => {
  const rows = analyse(cases[4]);
  expect(
    rows.some((i) => i.category === "Budget" && i.quote.includes("20k")),
  ).toBe(true);
  expect(
    questions(rows).some(
      (i) => i.category === "date" && /diwali/i.test(i.question),
    ),
  ).toBe(true);
  expect(tasksOf(cases[4]).some((i) => /diwali|20k/i.test(i.text))).toBe(false);
});
test("existing copy needs no supplier", () => {
  expect(has(cases[5], "owner")).toBe(false);
  expect(tasksOf(cases[5]).some((i) => /keep the content/i.test(i.text))).toBe(
    true,
  );
});
test("repairing checkout is not a checkout design choice", () => {
  expect(has(cases[6], "payment")).toBe(false);
  expect(has(cases[6], "reproduce")).toBe(true);
});
test.each(cases.slice(7))(
  "separate roles with ordinary present tense - %s",
  (s) => {
    const rows = tasksOf(s);
    expect(rows).toHaveLength(2);
    expect(rows.every((i) => valid(i, s) && i.quote !== s)).toBe(true);
  },
);

import {
  uncovered,
  clientMessage,
  scopeChecks,
  mixedLanguage,
  relevantTopic,
} from "../src/engine";
test("unclassified passages survive export and ignore greetings", () => {
  const s = "Hi team! Build a portal. The blue parrot. QR. Thanks, Sam";
  const rows = analyse(s);
  const gaps = uncovered(s, rows);
  expect(gaps.map((g) => g.quote)).toEqual(["The blue parrot", "QR"]);
  expect(brief("", s, rows, blank, "")).toContain(
    "NEEDS REVIEW\n- The blue parrot\n- QR",
  );
  expect(uncovered(cases[3], analyse(cases[3]))).toEqual([]);
});
test("manual review preserves every unclassified sentence including repeats", () => {
  const s = "Odd detail. ".repeat(40);
  const gaps = uncovered(s, []);
  expect(gaps).toHaveLength(40);
  expect(new Set(gaps.map((g) => g.start)).size).toBe(40);
});
test("no duplicate project questions when details are stated", () => {
  const s =
    "Build a portal for students. Budget $800. Within 4 weeks. Principal signs off.";
  expect(scopeChecks(s, analyse(s))).toEqual([]);
  expect(
    scopeChecks(cases[4], analyse(cases[4])).map((q) => q.category),
  ).toEqual(["askSignoff"]);
  expect(scopeChecks("Build a portal", analyse("Build a portal"))).toHaveLength(
    4,
  );
});
test("approved constraints stay out of feature checklist", () => {
  const rows = analyse(cases[2]);
  rows.forEach((r) => (r.approved = true));
  const out = brief("", cases[2], rows, blank, "");
  expect(out).toContain(
    "PROJECT DETAILS\n- Budget is $500\n- Timeline 2 weeks",
  );
  expect(out).not.toMatch(/\[ \] (Budget|Timeline)/);
});
test("client text omits internal notes and raw category names", () => {
  const rows = analyse(examples[0][2]);
  const msg = clientMessage(rows, blank);
  expect(msg).toContain("Two friends");
  expect(msg).not.toMatch(
    /None|Design direction|awaiting review|CHECKLIST|SOURCE NOTES/,
  );
  expect(brief("Title", "", [], blank, "")).toBe("Title");
});
test("warn on mixed Hindi and English", () => {
  expect(
    mixedLanguage(
      "Bhai ek website chahiye for my coaching class with fees and test results",
    ),
  ).toBe(true);
  expect(mixedLanguage("Please build a site for my class")).toBe(false);
});
test("avoid unrelated verticals on weak library matches", () => {
  expect(
    relevantTopic(
      "Clinical access",
      "Members reserve equipment. Staff inspect returns.",
    ),
  ).toBe(false);
  expect(relevantTopic("Clinical access", "Clinic for patients")).toBe(true);
  expect(relevantTopic("Entry verification", "Rehearsal room matching")).toBe(
    false,
  );
});
test("mixed-language wording stays visible for human classification", () => {
  const s = "Mujhe ek app chahiye for my office";
  const rows = analyse(s);
  expect(tasksOf(s)).toHaveLength(0);
  expect(uncovered(s, rows)[0].quote).toBe(s);
});
test("explicit delivery date suppresses a second urgency question", () => {
  const s = "Build a dashboard ASAP. Deliver by 12 May.";
  expect(has(s, "Deadline")).toBe(true);
  expect(has(s, "date")).toBe(false);
});

test("printed books are not a reservation", () => {
  const rows = analyse("Sellers list used books");
  expect(rows.map((i) => i.category)).not.toContain("availability");
  expect(rows.some((i) => i.category === "Deliverable")).toBe(true);
});
test("rent reminders concern notices rather than an exchange", () => {
  const rows = analyse("Rent reminders on the 5th");
  expect(rows.map((i) => i.category)).not.toContain("exchange");
  expect(rows.map((i) => i.category)).toContain("notify");
});
test("polite requests describe deliverables", () => {
  const s = "Can you do a logo?";
  expect(tasksOf(s).map((i) => i.text)).toEqual(["Create a logo"]);
  expect(clientMessage(analyse(s), blank)).not.toContain(s);
});
test.each(["What happens if the item breaks?", "Could we include a feed?"])(
  "do not echo a client question %s",
  (s) => {
    const rows = analyse(s);
    expect(clientMessage(rows, blank)).not.toContain(s);
    expect(questions(rows).some((i) => i.question.includes(s))).toBe(false);
  },
);
test("recognise standalone spending ceiling", () =>
  expect(has("Under 40k", "Budget")).toBe(true));
test("recognise month boundary deadline", () =>
  expect(has("by end of March", "Deadline")).toBe(true));
test.each([
  [
    "Receptionists confirm appointments, dentists write notes and patients get an SMS",
    3,
  ],
  ["Tenants raise complaints, the warden closes them", 2],
] as const)("separate coordinated roles %s", (s, n) => {
  const rows = tasksOf(s);
  expect(rows).toHaveLength(n);
  expect(rows.every((r) => valid(r, s) && r.quote !== s)).toBe(true);
});
test("a description of current performance stays as context", () => {
  const s = "The dashboard is slow";
  expect(tasksOf(s)).toHaveLength(0);
  expect(brief("", s, analyse(s), blank, "")).toContain(s);
});
test("client prompts avoid quoting long descriptions", () => {
  const s =
    "Maybe add a feature to let all of the staff in each branch manage the weekend shift rotation for next month";
  const rows = analyse(s);
  expect(clientMessage(rows, blank)).not.toContain(s);
  expect(
    rows.every(
      (i) =>
        ![...i.question.matchAll(/“([^”]+)”/g)].some((m) => m[1].length > 48),
    ),
  ).toBe(true);
});

test("model suggestions cannot repeat incoming questions", () => {
  const q = "How soon can you finish this?";
  expect(
    reviewSuggestions({ questions: [{ question: q }] }, q, []),
  ).toHaveLength(0);
});
test("library suggestions respect the sense of books and rent", () => {
  expect(relevantTopic("Rental period", "Monthly rent reminders")).toBe(false);
  expect(relevantTopic("Rescheduling", "Customers sell used books")).toBe(
    false,
  );
});
test("recognise a ceiling and a relative date attached to work", () => {
  const s = "Build a portal under 50k by the end of August";
  const items = analyse(s);
  expect(
    items
      .filter((i) => i.state === "Confirmed")
      .map((i) => i.category)
      .sort(),
  ).toEqual(["Budget", "Deadline", "Deliverable"]);
  expect(items.every((i) => !i.quote || valid(i, s))).toBe(true);
  expect(tasksOf(s)[0].text).toBe("Build a portal");
});

test("creating a design does not require the client to supply that design", () => {
  expect(has("Can you do a logo?", "owner")).toBe(false);
  expect(has("Can you make a poster and a logo?", "owner")).toBe(false);
});
test("a dated reminder asks for recipients and channel without asking again for timing", () => {
  const qs = questions(analyse("Rent reminders on the 5th"));
  expect(qs[0].question).not.toMatch(/event triggers/i);
  expect(qs[0].question).toMatch(/who/i);
});
test("an explicit request for speed improvements remains actionable", () => {
  const s = "The current portal is painfully slow. Please speed it up.";
  expect(tasksOf(s).map((i) => i.text)).toEqual(["Please speed it up"]);
});
test("keep genuine reservations and rentals", () => {
  expect(has("Members can book a practice room.", "availability")).toBe(true);
  expect(has("Build a portal where users rent equipment.", "exchange")).toBe(
    true,
  );
});
