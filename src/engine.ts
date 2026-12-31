export const states = ["Confirmed", "Unclear", "Missing", "Excluded"] as const;
export type State = (typeof states)[number];
export type Item = {
  id: number;
  state: State;
  text: string;
  quote: string;
  start: number;
  category: string;
  question: string;
  approved: boolean;
  rank: number;
  manual?: boolean;
  disputed?: boolean;
};
export type Decision = {
  id: number;
  options: string[];
  cells: string[][];
  answer: string;
  rule: string;
  tests: string[][];
  approved: boolean;
};
export const examples = [
  [
    "Festival voting",
    "Limits & repeat use",
    "Build a simple festival page. Let visitors vote once for their favourite act. We’ll send the photos. Get it live ASAP.",
  ],
  [
    "Online store",
    "Payments & delivery",
    "We need an online store with a catalog and checkout. Accept payments through our existing provider. No customer accounts. Launch by 12 March. We will supply product photos.",
  ],
  [
    "Photography portfolio",
    "Design & content",
    "Create a modern photography portfolio with a gallery and a contact form. Show a few client testimonials. I’ll send the logo. Maybe add a blog later.",
  ],
  [
    "Appointment booking",
    "Scheduling & access",
    "Build a booking page for our clinic. Patients can choose a time slot and book an appointment. Sync it with our existing calendar. No payments. We need it soon.",
  ],
];
// Dates must look like dates. "may", "marching" and version numbers are not deadlines.
const dateToken =
  /\b(?:\d{4}-\d\d-\d\d|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}|\d{1,2}\/\d{1,2}|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:,?\s+\d{4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/gi;
const features =
  /^(?:(?:a|an|the|our|one|\d+)\s+)?(?:[a-z-]+\s+){0,3}(?:pages?|forms?|maps?|menus?|blogs?|newsletters?|galler(?:y|ies)|images?|photos?|checkout|signup|logins?|accounts?|search|filters?|catalog(?:ue)?|dashboards?|reports?|alerts?|notifications?|profiles?|biographies|calendar|cart|payments?|integration|booking|chat|reviews?|logos?|directory|videos?|section|pricing|prices?|testimonials?|screen|table|analytics|export|tracking|store|support|website|app|site|feed|upload|download|FAQ|API|shop|contacts?|about|home|services|portfolio|contact|list|button|bar|details?|information|registration|features?|buttons?|links?)$/i;
function splitTasks(text: string): string[] {
  const parts = text.split(
    /\s*(?:,\s*(?:and\s+)?|\s+(?:and|with|including|plus)\s+)/i,
  );
  if (
    parts.length < 2 ||
    parts.some((v) => !v.trim()) ||
    !parts
      .slice(1)
      .every(
        (v) =>
          features.test(v) ||
          /^(?:build|add|create|include|show|display|allow|enable|support|integrate|make|send|let|design|provide)\s/i.test(
            v,
          ),
      )
  )
    return [text];
  if (
    !features.test(parts[0]) &&
    !/\b(page|website|site|store|app|design|form|dashboard|portfolio|gallery|portal|directory|platform|shop)\b/i.test(
      parts[0],
    )
  )
    return [text];
  return parts.map((v, i) =>
    i === 0
      ? v
      : /^(?:build|add|create|include|show|display|allow|enable|support|integrate|make|send|let|design|provide)\s/i.test(
            v,
          )
        ? v
        : "Include " + v,
  );
}
export function analyse(raw: string) {
  const list: Item[] = [];
  const seen = new Set<string>();
  const assetsNeeded = new Set<string>(),
    supplied = new Set<string>();
  const deadlines: { value: string; start: number }[] = [];
  let next = 0;
  function add(
    state: State,
    text: string,
    quote: string,
    start: number,
    category: string,
    question = "",
    rank = 3,
  ) {
    const key =
      question && state === "Unclear" && category !== "optional"
        ? question
        : [state, text.trim().toLowerCase(), question].join("|");
    if (seen.has(key)) return;
    seen.add(key);
    list.push({
      id: ++next,
      state,
      text,
      quote,
      start,
      category,
      question,
      approved: false,
      rank,
    });
  }
  const cues: [RegExp, string, string, string, number][] = [
    [
      /\b(asap|soon|quickly|urgent(?:ly)?|as soon as possible|next week|fast turnaround)\b/i,
      "date",
      "Launch date",
      "When exactly must the project be delivered?",
      0,
    ],
    [
      /\b(our (?:existing|current)|integrate with|access to|third.party)\b/i,
      "access",
      "External access",
      "What system access or documentation will you provide, and when?",
      0,
    ],
    [
      /\b(once|unique|one (?:per|entry|vote|time|submission)|per (?:user|visitor|person|day|account|device|customer)|only one)\b/i,
      "identity",
      "Usage limit",
      "What identifies a repeat action, and when does the limit reset?",
      1,
    ],
    [
      /\b(modern|simple|clean|beautiful|sleek|professional|nice|intuitive|attractive|user.friendly|responsive design)\b/i,
      "style",
      "Design direction",
      "Can you share a reference that shows the style you expect?",
      2,
    ],
    [
      /\b(few|several|some|many|a couple of|etc)\b/i,
      "quantity",
      "Quantity",
      "How many items should be included?",
      1,
    ],
    [
      /\b(fast|lightweight|high.performance|scalable)\b/i,
      "speed",
      "Performance",
      "What measurable performance target must the build meet?",
      2,
    ],
    [
      /\b(all devices|every browser|mobile.friendly|all platforms)\b/i,
      "devices",
      "Device support",
      "Which devices and browsers must be supported?",
      2,
    ],
    [
      /\b(payments?|payment gateway|checkout)\b/i,
      "payment",
      "Payment flow",
      "Should the site handle checkout or link to an external payment page?",
      2,
    ],
  ];
  const segments = raw.matchAll(/(?:[^\n.!?;]|\.(?=[\w]))+\??/g);
  for (const m of segments) {
    for (const part of m[0].matchAll(
      /(?:(?!,\s*(?:no\b|but\b|do not|maybe|without|exclude)|\s+(?:but|without|with no|except|and no|and do not|and maybe|and optionally|and (?:maybe|we may|we might|no longer|we will provide|we will send)|and (?:launch|deliver|go live) by)\s).)+/gi,
    )) {
      const q = part[0].replace(/^(?:[\s,•*\-]+|(?:but|and)\s+)+|[\s,]+$/g, "");
      if (!q) continue;
      const at = m.index! + part.index! + part[0].indexOf(q);
      if (
        /^(?:and )?(?:with no\b|no\b|not\b|without\b|except\b|exclude|avoid|skip|never)|\b(?:do not|don['’]t|must not|not be included|not be added|not required|out of scope|not needed|won['’]t|should not|isn['’]t needed)\b/i.test(
          q,
        )
      ) {
        add("Excluded", q, q, at, "exclusion");
        continue;
      }
      if (
        /\b(maybe|possibly|might|may (?:need|want|also|add|include|consider|require|be|use)|perhaps|optionally|optional|if possible|nice.to.have|later|could we|consider)\b|\?$/i.test(
          q,
        )
      ) {
        add(
          "Unclear",
          q,
          q,
          at,
          "optional",
          `Is this part of the agreed scope: “${q}”?`,
          1,
        );
        continue;
      }
      const responsible =
        /\b(?:we|i|client|organis\w+|organizer|customer|company|team|they)(?:['’]ll| will| shall| can| to)?\s+(?:send|provide|supply|share|deliver|give|owns?)\b|\b(?:provided|supplied) by\b/i.test(
          q,
        );
      const assets = q.match(
        /\b(photos?|images?|content|text|videos?|logos?|graphics|copy|articles|descriptions|testimonials|bios?|biographies|pictures?)\b/gi,
      );
      for (const word of assets ?? []) {
        const name = word.toLowerCase();
        if (
          responsible ||
          /\b(?:create|design|draw|build|make)\s+(?:a |an |the |our )?(?:new )?(?:logo|graphic|video|image)\b/i.test(
            q,
          ) ||
          /\b(already have|existing|ready|supplied)\b/i.test(q)
        )
          supplied.add(name);
        else assetsNeeded.add(name);
      }
      const dates = [...q.matchAll(dateToken)];
      const date = dates[0];
      for (const match of dates)
        deadlines.push({ value: match[0], start: at + match.index! });
      const work =
        /\b(build|make|set up|develop|create|include|need|want|design|implement|display|enable|allow|let|support|show|offer|use|add|have to|must|allow|upload|download|integrate|sync|send|accept|collect|limit|should|can|gets?|choose|vote|book|register|submit|sell|sign up|contact form|pages?|app|website|site|store|portfolio|dashboard|gallery|directory|form|payment|booking|logo|feature|search|login|checkout|portal|tool|menu|landing|blog|cart|newsletter|sign.?up|integration|reports?|notifications?|calculator|catalog(?:ue)?|webshop|map|payments?|chat|tracking|filter|profile|registration|analytics|video|shop|platform|pricing|reviews?|testimonials?|faq|screens?|links?|users?|buttons?|schedule|track|export)\b/i.test(
          q,
        );
      if (
        (responsible || work || date) &&
        !/\b(?:already have|already built|currently have)\b/i.test(q)
      ) {
        const desc = q
          .replace(
            /\b(?:and\s+)?(?:go live|launch|deliver it|finish it|complete it)\s+(?:asap|soon|quickly)\b/gi,
            "",
          )
          .replace(
            /\b(?:simple|modern|beautiful|nice|sleek|attractive|quickly|asap|soon|only once|just once|once|a few|some|several)\b/gi,
            "",
          )
          .replace(/\s+/g, " ")
          .replace(/\ba ([aeiou]\w+)/gi, "an $1")
          .replace(/^(an?) /, (m) => m[0].toUpperCase() + m.slice(1))
          .trim();
        if (
          !/^(?:it |this )?(?:should|must|needs to|has to) be (?:fast|lightweight|scalable|modern|simple)$/i.test(
            q,
          ) &&
          desc &&
          !/^(?:we |i )?(need|want|launch|go live|deliver|finish|due|we need it|get it live|build|make|create)( it)?$/i.test(
            desc,
          )
        ) {
          const category = responsible
            ? "Owner"
            : date &&
                !/\b(build|make|add|create|develop|design|website|pages?|app|form|shop|dashboard|blog|store|site|include|integrate|launch a)\b/i.test(
                  q,
                )
              ? "Deadline"
              : "Deliverable";
          let label = desc;
          if (date && category === "Deliverable") {
            const match = desc.match(
              /\s+(?:by|before|due|on|launch|for delivery by|to launch by)\s+(?=\d|(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/i,
            );
            if (
              match &&
              match.index &&
              [...desc.slice(match.index).matchAll(dateToken)].length
            ) {
              label = desc.slice(0, match.index);
              add(
                "Confirmed",
                desc.slice(match.index).trim(),
                q,
                at,
                "Deadline",
              );
            }
          }
          for (const task of category === "Deliverable"
            ? splitTasks(label)
            : [label])
            add("Confirmed", task, q, at, category);
        }
      }
      for (const [re, kind, title, ask, priority] of cues) {
        const hit = re.exec(q);
        if (!hit) continue;
        if (
          kind === "payment" &&
          /\b(stripe|paypal|razorpay|payment link)\b/i.test(raw)
        )
          continue;
        const prompt =
          kind === "identity" && /vot/i.test(q)
            ? "Two friends share one phone. Can both vote?"
            : ask;
        add(
          "Unclear",
          title + " - “" + hit[0] + "”",
          hit[0],
          at + hit.index,
          kind,
          prompt,
          priority,
        );
      }
    }
  }
  // One question spans all relevant deadline clauses. Never combine unrelated
  // deliverables into one approval or reuse an ID after removing date items.
  const differentDates = [
    ...new Set(deadlines.map((x) => x.value.toLowerCase())),
  ];
  if (differentDates.length > 1) {
    const dated = list.filter((i) => i.category === "Deadline");
    for (const item of dated) list.splice(list.indexOf(item), 1);
    const first = deadlines[0],
      last = deadlines[deadlines.length - 1];
    add(
      "Unclear",
      "Check dates and milestones",
      raw.slice(first.start, last.start + last.value.length),
      first.start,
      "date",
      "Which date applies to each milestone: " +
        differentDates.join(", ") +
        "?",
      -1,
    );
  }
  const blocked = list.filter((i) => i.state === "Excluded");
  // A positive and negative mention of the same feature needs a decision.
  for (const item of list) {
    if (item.state !== "Confirmed") continue;
    const words =
      item.text.match(
        /\b(?:login|log[ -]in|sign[ -]in|signup|accounts?|payments?|checkout|chat|contact form|newsletter|blog|registration|dashboard|booking|gallery|map|notifications?|search|cart)\b/gi,
      ) ?? [];
    const conflicts = new Set<string>();
    for (const x of blocked) {
      for (const w of words) {
        if (
          new RegExp("\\b" + w.replace(/s$/i, "") + "s?\\b", "i").test(x.quote)
        ) {
          x.disputed = true;
          conflicts.add(w.toLowerCase());
        }
      }
    }
    const conflict = [...conflicts].join(", ");
    if (conflict) {
      item.state = "Unclear";
      item.category = "conflict";
      item.rank = -2;
      item.question =
        "The request both includes and excludes " +
        conflict +
        ". Which rule applies, and to whom?";
    }
  }
  const pendingAssets = [...assetsNeeded].filter((x) => !supplied.has(x));
  if (pendingAssets.length)
    add(
      "Missing",
      "Content owner",
      "",
      -1,
      "owner",
      "Who will supply the " + pendingAssets.join(" and ") + "?",
      3,
    );
  if (
    /\b(acts?|performers?|speakers?)\b/i.test(raw) &&
    !/\b(lineup|line.up|act list|list of acts|speaker list)\b/i.test(raw)
  )
    add(
      "Missing",
      "List of participants",
      "",
      -1,
      "owner",
      "Who will supply the list of acts or speakers?",
      3,
    );
  if (
    list.some(
      (i) => i.state === "Confirmed" && /contact form/i.test(i.quote),
    ) &&
    !/@|inbox|route to|send to/i.test(raw)
  )
    add(
      "Missing",
      "Form destination",
      "",
      -1,
      "destination",
      "Where should form submissions go?",
      3,
    );
  if (
    !list.some((i) =>
      ["Deliverable", "optional", "conflict"].includes(i.category),
    )
  )
    add(
      "Missing",
      "Project deliverable",
      "",
      -1,
      "scope",
      "What exactly should be delivered?",
      0,
    );
  return list.map((it, index) => ({ ...it, id: index + 1 }));
}
export const questions = (items: Item[]) =>
  items
    .filter((i) => i.state === "Missing" || i.state === "Unclear")
    .sort((a, b) => a.rank - b.rank || a.start - b.start);
export const valid = (it: Item, source: string) =>
  it.start >= 0 &&
  !!it.quote &&
  source.slice(it.start, it.start + it.quote.length) === it.quote;
export const linked = (d: Decision, it: Item) =>
  d.id === it.id &&
  d.approved &&
  !!d.answer.trim() &&
  !!d.rule.trim() &&
  d.tests.length > 0 &&
  d.tests.every((t) => t.length === 2 && t.every((s) => s.trim()));
export function brief(
  title: string,
  source: string,
  items: Item[],
  d: Decision,
  notes: string,
) {
  const yes = items.filter(
    (i) => i.state === "Confirmed" && i.approved && valid(i, source),
  );
  const decision = items.find((i) => linked(d, i));
  const isDetail = (i: Item) =>
    ["Owner", "Deadline", "owner", "date", "destination"].includes(i.category);
  const pending = items.filter(
    (i) => i.state !== "Excluded" && !yes.includes(i) && i !== decision,
  );
  const section = (label: string, lines: string[]) =>
    label + "\n" + (lines.join("\n") || "None");
  return [
    title.trim() || "Project brief",
    notes.trim(),
    section("APPROVED CHECKLIST", [
      ...yes
        .filter((i) => !["Owner", "Deadline"].includes(i.category))
        .map((i) => "[ ] " + i.text),
      ...(decision && !isDetail(decision) ? ["[ ] " + d.rule] : []),
    ]),
    section("RESPONSIBILITIES AND DATES", [
      ...yes.filter(isDetail).map((i) => "- " + i.text),
      ...(decision && isDetail(decision) ? ["- " + d.rule] : []),
    ]),
    decision
      ? "DECISION\n" +
        decision.question +
        "\nCLIENT REPLY\n" +
        d.answer +
        "\n\n" +
        section(
          "ACCEPTANCE TESTS",
          d.tests
            .filter((t) => t.every((s) => s.trim()))
            .map(([a, r]) => "- When " + a + ", expect " + r),
        )
      : "",
    section(
      "TO BE CONFIRMED",
      pending.map(
        (i) =>
          "- " + i.text + (i.state === "Confirmed" ? " (awaiting review)" : ""),
      ),
    ),
    section(
      "CLIENT QUESTIONS",
      questions(pending).map((i, j) => String(j + 1) + ". " + i.question),
    ),
    section(
      "EXCLUSIONS",
      items
        .filter((i) => i.state === "Excluded" && !i.disputed)
        .map((i) => "- " + i.text),
    ),
    ...(items.some((i) => i.disputed)
      ? [
          section(
            "CONFLICTING SOURCE WORDING (for reference only)",
            items.filter((i) => i.disputed).map((i) => "- “" + i.quote + "”"),
          ),
        ]
      : []),
    section(
      "SOURCE NOTES",
      [...yes, ...(decision ? [decision] : [])]
        .filter((i) => valid(i, source))
        .map((i) => "- " + i.text + " ← “" + i.quote + "”"),
    ),
  ]
    .filter(Boolean)
    .join("\n\n");
}
