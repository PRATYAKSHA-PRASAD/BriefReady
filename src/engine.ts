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
  generated?: boolean;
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
// Keep actor changes separate from a second verb belonging to the same actor.
// Decline a partial parse if a condition, alternative or unknown actor would be lost.
function actorTasks(q: string) {
  const tasks: { text: string; quote: string; offset: number }[] = [];
  if (
    !/\b(?:can|should|must|to|let|allow)\b/i.test(q) ||
    /\b(?:or|unless|only if|if|except|not|cannot|can't|never|instead|once|after|before|as soon as|may|might|maybe|optionally|without|asap|soon|only|so that)\b/i.test(
      q,
    )
  )
    return [];
  const roleBoundary =
    /(?:,?\s+(?:and|while|whereas|then|&)\s+|,\s*)(?=(?:[\w'-]+\s+){1,9}(?:can|should|must|will be able to|are able to)\s+)/gi;
  const clauses = q.split(roleBoundary);
  let from = 0;
  for (const clause of clauses) {
    const offset = q.indexOf(clause, from);
    from = offset + clause.length;
    const cut = clause.replace(
      /^(?:(?!\b(?:can|must|should)\b).)*?\b(?:where|allowing|allows?|lets?|enables?|for)\s+/i,
      "",
    );
    const parts =
      cut.match(
        /^(.{1,85}?)\s+(?:can|should|must|will be able to|are able to)\s+(.+)$/i,
      ) ?? cut.match(/^(.{1,85}?)\s+to\s+(.+)$/i);
    if (!parts) return [];
    const actor = parts[1]
      .replace(/^(?:all (?:of )?(?:the )?|the )/i, "")
      .replace(
        /\s+(?:getting|coming|attending|who|using|going|that|invited|visiting)\b.*$/i,
        "",
      )
      .trim();
    if (
      !actor ||
      actor.split(/\s+/).length > 4 ||
      /\b(?:make|need|create|build|want|and|design|to|will|can|add|app|platform|website|should|must|let|enable|view|see|upload|edit)\b/i.test(
        actor,
      )
    )
      return [];
    const subject = actor[0].toUpperCase() + actor.slice(1);
    const verbs = parts[2].split(
      /(?:,?\s+(?:and|then|&)\s+|,\s*)(?=(?:(?:can|also|then)\s+)*(?:grade|place|see|view|browse|access|find|post|publish|create|add|join|request|submit|review|approve|reject|accept|decline|reserve|claim|pledge|contribute|donate|pay|buy|purchase|comment|share|send|edit|delete|remove|update|track|manage|search|download|upload|save|select|choose|rate|respond|reply|compare|book|cancel|order|report|flag|mark|assign|collect|receive|sign|vote|filter|export|print|check|return|schedule|monitor)\b)/i,
    );
    // "view and edit records" shares an object. Preserve it for both actions.
    const shared = verbs.at(-1)!.match(/^\w+\s+(.+)$/)?.[1];
    let start = offset;
    for (const [idx, verb] of verbs.entries()) {
      let action = verb
        .replace(/^(?:(?:can|also|then)\s+)+/i, "")
        .replace(/\s+accordingly$/i, "");
      if (/^contribute$/i.test(action) && /\bwish[ -]?list\b/i.test(clause))
        action += " toward wishlist items";
      if (!action || /\b(?:can|must|should|would|could)\b/i.test(action))
        return [];
      const pos = q.indexOf(
        verb,
        idx ? start : offset + clause.length - parts[2].length,
      );
      if (pos < 0) return [];
      start = pos + verb.length;
      const needsObject =
        /^(?:view|see|create|edit|approve|reject|add|download|upload|manage|delete|review|save|print|share|update)$/i.test(
          action,
        );
      if (needsObject && !shared) return [];
      if (needsObject) action += " " + shared;
      const end = needsObject ? offset + clause.length : start;
      tasks.push({
        text: subject + " can " + action,
        quote: q.slice(offset, end),
        offset,
      });
    }
  }
  return tasks.length > 1 ? tasks : [];
}

// Extract an ordered chain of operations. Keep the original words for every
// action, even when a normalized label is clearer in the checklist.
const sizingPattern =
  /\b(?:size (?:charts?|guides?|tables?)|sizing charts?|clothing sizes?|what size|which size|garment sizes?)\b/i;
const measurementPattern =
  /\b(?:(?:body|personal|user|customer|individual|physical) )?measurements?\b/i;
function flowTasks(q: string) {
  const tasks: { text: string; quote: string; offset: number }[] = [];
  if (
    /\b(?:unless|if|only|except|nor|not|cannot|without|maybe|might|optionally|rather than|alternatively|or|once|must not|later)\b/i.test(
      q,
    )
  )
    return tasks;
  const steps = [
    ...q.matchAll(
      /\b(takes?|collects?|captures?|reads?|accepts?|receives?|records?|scans?|imports?|uses?|checks?|compares?|matches?|converts?|analy[sz]es?|calculates?|estimates?|computes?|evaluates?|detects?|identifies|classifies|extracts?|generates?|predicts?|recommends?|suggests?|tells?|displays?|shows?|returns?|outputs?|alerts?|flags?|sends?|reports?|ranks?|picks?|selects?|chooses?|finds?|determines?|gives?)\s+/gi,
    ),
  ];
  if (steps.length < 2 || steps.length > 10) return [];
  const prefix = q.slice(0, steps[0].index).trim();
  if (
    prefix &&
    (!/\b(?:pwa|progressive web app|app|website|tool|system|software|program|calculator|platform|service|dashboard|bot|it|which|that)\b/i.test(
      prefix,
    ) ||
      /\b(?:can|allow|allows|let|lets|must|should)\s+\w+\s*$/i.test(prefix))
  )
    return [];
  const product = prefix.match(
    /\b(pwa|progressive web app|app|website|tool|system|calculator|platform|dashboard|bot)\b/i,
  );
  if (
    product &&
    /\b(?:make|build|create|develop|need|want|design)\b/i.test(prefix)
  ) {
    const name = product[0].toLowerCase();
    tasks.push({
      text:
        "Build " +
        (name === "app" ? "an " : "a ") +
        (name === "pwa" ? "progressive web app (PWA)" : name),
      offset: 0,
      quote: prefix.slice(0, product.index! + product[0].length),
    });
  }
  const sizing = sizingPattern.test(q) && measurementPattern.test(q);
  for (const [j, m] of steps.entries()) {
    const from = m.index!,
      to = steps[j + 1]?.index ?? q.length;
    let quote = q
      .slice(from, to)
      .replace(
        /(?:[\s,]+(?:and|then|also|it|which|that|to)\b){1,4}[\s,]*$/i,
        "",
      )
      .trim()
      .replace(/,$/, "");
    if (sizing && j === 0)
      quote = quote.replace(/\s+and according to\b.*$/i, "");
    const object = quote.slice(m[0].length).trim();
    if (
      !object ||
      /^(?:and|the|a|an|of|to|with|for|from|against|by|in|on|at)$|\b(?:a|an|the|to|for|with|by|of|against|on|their|each|this|an?)$/i.test(
        object,
      ) ||
      (/\b(?:should|can|must)\b/i.test(object) && !/^tells?$/i.test(m[1]))
    )
      return [];
    let verb = m[1].toLowerCase().replace(/ies$/, "y").replace(/s$/, "");
    let text = verb[0].toUpperCase() + verb.slice(1) + " " + object;
    if (sizing) {
      if (
        measurementPattern.test(object) &&
        /^(?:take|collect|capture|accept|receive)$/.test(verb) &&
        !/\b(?:camera|manually|image|photos?|scan|sensor|inch|cm|height|waist|weight)\b/i.test(
          object,
        )
      )
        text = "Collect the shopper’s measurements";
      if (
        verb === "compare" &&
        sizingPattern.test(object) &&
        !measurementPattern.test(object)
      )
        text = "Compare the shopper’s measurements with " + object;
      if (verb === "tell" && /\b(?:what|which) size\b/i.test(object))
        text = "Show the shopper which size to order";
    }
    const link =
      sizing && verb === "compare"
        ? q
            .slice(0, from)
            .toLowerCase()
            .lastIndexOf("according to the measurements")
        : -1;
    tasks.push({
      text,
      quote: link >= 0 ? q.slice(link, from) + quote : quote,
      offset: link >= 0 ? link : from,
    });
  }
  return tasks;
}
export function followUps(items: Item[]) {
  const rows = items.filter(
    (i) => i.state === "Confirmed" && i.category === "Deliverable",
  );
  const words = rows.map((i) => i.quote).join(" ");
  const prompts: { title: string; question: string; score: number }[] = [];
  const ask = (title: string, question: string) =>
    prompts.push({ title, question, score: -1 });
  if (sizingPattern.test(words) && measurementPattern.test(words)) {
    if (!/\b(?:loose|tight|relaxed|snug|fit preference)\b/i.test(words))
      ask(
        "Fit preference",
        "Should the suggested size change if the shopper prefers a close or relaxed fit?",
      );
    if (!/\b(?:confidence|explain|reason why|show why)\b/i.test(words))
      ask(
        "Recommendation details",
        "Should the shopper see just the size or also which measurements led to that choice?",
      );
    if (
      !/\b(?:centimetres|centimeters|inches|metric|imperial|cm)\b/i.test(words)
    )
      ask(
        "Units and conversion",
        "If the shopper enters inches and the chart uses centimetres, how should values be converted and rounded?",
      );
    return prompts;
  }
  const actionable = rows.filter(
    (i) =>
      !/^(?:build|make|create) (?:a |an )?(?:app|tool|website|platform|pwa|progressive web app \(PWA\))$/i.test(
        i.text,
      ),
  );
  if (!actionable.length && items.some((i) => i.category === "scope")) {
    ask(
      "First task",
      "Which person should use this, and what is the first action they need to complete?",
    );
    ask(
      "Example outcome",
      "Can you show a sample input and the exact result you want the user to receive?",
    );
    return prompts;
  }
  if (
    !actionable.length ||
    (!items.some((i) => i.state === "Unclear" || i.state === "Missing") &&
      words.split(/\s+/).length < 10)
  )
    return prompts;
  const trim = shortTopic;
  const first = trim(actionable[0].text),
    last = trim(actionable[actionable.length - 1].text);
  if (actionable.length > 1)
    ask(
      "Step dependency",
      "If “" +
        first +
        "” fails, should “" +
        last +
        "” still be available? What should the user see?",
    );
  else if (
    words.split(/\s+/).length >= 6 ||
    items.some((i) => i.category === "journey")
  )
    ask(
      "Failure and retry",
      "If “" +
        last +
        "” cannot be completed, what should the user be able to correct or retry?",
    );
  if (prompts.length)
    ask(
      "Acceptance example",
      "For “" +
        last +
        "”, can you give one example that should pass and one that should be rejected?",
    );
  return prompts;
}

function social(s: string) {
  return (
    /^(?:(?:hi|hello|hey|dear|good (?:morning|afternoon|evening))(?:\s+[\w'-]+)?(?:,\s*hope (?:you|all).{0,14}(?:well|good|fine))?|(?:many )?thanks?(?: you)?(?:[ ,]+[\w'-]+){0,2}|(?:kind |best )?regards(?:,? [\w'-]+)?|(?:as discussed,?\s*)?(?:we|i)(?:['’]d| would) (?:love|like) to (?:get started|start|begin)|hope (?:you|all).{0,14}(?:well|fine|good))$/i.test(
      s.trim(),
    ) && !/\b(?:build|add|create|make|need|want|include|please)\b/i.test(s)
  );
}
const keepAssets =
  /\b(?:keep|retain|reuse|preserve|leave|use (?:the )?(?:same|current|old))\b.{0,45}\b(?:copy|content|text|images?|photos?|logos?|graphics|videos?|articles?)\b/i;
const workVerb =
  /\b(?:redesign|speed (?:it |things )?up|optimi[sz]e|improve|fix|debug|repair|saves?|stores?|retain|collects?|marks?|sees?|views?|adds?|shortlists?|uploads?|downloads?|approves?|submits?|recruits?|edits?|lists?|manages?|schedules?|assigns?|requests?|checks?|reviews?|tracks?|updates?|receives?|selects?|orders?|picks?|pauses?|books?|contributes?|creates?|records?)\b/i;
const duration =
  /\b(?:(?:timeline|turnaround|delivery|deadline|duration|within|in)\s*(?:is|of|:|=)?\s*(?:about |around )?(?:\d+|one|two|three|four|six|eight)\s*[- ]?(?:business |working )?(?:hours?|days?|weeks?|months?))\b/i;
const budget =
  /\b(?:budget|spending limit|cost ceiling|can spend|can pay|price limit|maximum spend)\b\s*(?:(?:of|is|around|about|roughly|under|up to|max|maximum|approximately|at most|:|=)\s*)*(?:[$€₹£]|INR|USD|EUR|Rs\.?)?\s*[\d,]+(?:\.\d+)?\s*(?:k|lakhs?|crores?|thousand|million|rupees|dollars|INR|USD|EUR)?\b|(?:[$€₹£]|INR |USD )\s*[\d,]+(?:\.\d+)?[kK]?\s+(?:budget|limit|maximum|cap)\b/i;
const ceiling =
  /\b(?:under|below|up to|less than|no more than|at most|capped at)\s+(?:(?:[$£€₹]|USD|INR|EUR|GBP|Rs\.?)\s*[\d,]+(?:\.\d+)?|[\d,]+(?:\.\d+)?\s*(?:k|lakhs?|crores?|thousand|million|rupees|dollars|INR|USD|EUR))\b(?!\s*(?:users?|records?|items?|rows?|requests?|visitors?|downloads?|views?|units?|pixels?|bytes?|subscribers?|orders?)\b)/i;
const monthBoundary =
  /\b(?:by|before|until|due|deadline[: ]+|target[: ]+)?\s*(?:the )?(?:end|start|beginning|middle) of (?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+\d{4})?\b(?=[,\s]*$)/i;
// "Books" as a verb normally has an object. A catalogue of books does not.
const reservation =
  /\b(?:reserv(?:es?|ations?|ing)|bookings?|books?(?=\s+(?:a|an|the|their|our|my|your|his|her|one|two|\d+|(?:time )?slots?|rooms?|seats?|appointments?|tickets?|tables?|flights?|cabs?|rides?|trips?|visits?|sessions?|equipment|classes|venues?|spaces?|in advance)\b)|(?<=(?:can|to|must|should|let me) )book)\b/i;
const financialRent =
  /\b(?:rent(?:al)? (?:due|reminders?|payments?|notices?|alerts?|receipt[s]?|invoices?|arrears|collection|balance|amount|fees?|is due)|(?:remind\w*|notif\w*|pay\w*|collect\w*|due|overdue|monthly)\b.{0,28}\brent\b)/i;
const roleAction =
  /\b(?:confirms?|writes?|raises?|closes?|diagnoses?|appl(?:y|ies)|browses?|votes?|hides?|reviews?|requests?|gets?|submits?|records?|lists?|approves?|updates?|uploads?|shortlists?|checks?|assigns?|reports?|manages?|pays?|receives?|creates?|views?|reads?|selects?|tracks?|collects?|inspects?|counts?|reserves?|adds?|edits?|marks?|sees?|scans?|downloads?|schedules?|contributes?|rejects?|flags?|can|must|should)\b/i;
const roleStart = new RegExp(
  "^(?:(?:the|our|a|an) )?(?:[\\w'-]+ ){1,3}" + roleAction.source,
  "i",
);
export function contextOnly(value: string) {
  return (
    /^(?:(?:the|a|an|our|my|this|current|existing|their|your)\s+){0,3}[\w'-]+(?: [\w'-]+){0,3}\s+(?:is|are|was|were|feels?|seems?|has been|have been)\s+(?:(?:too|very|really|quite|painfully|extremely|currently|often|sometimes|still)\s+)*(?:slow|sluggish|broken|unresponsive|confusing|unreliable|outdated|down|hard to use|not working|difficult to use|crashing)(?:\s+(?:on|during|at|for|when)\s+[^,]+)?$/i.test(
      value,
    ) &&
    !/\b(?:build|make|fix|improve|repair|should|must|please|need|want|and)\b/i.test(
      value,
    )
  );
}
function shortTopic(text: string) {
  const words = text
    .trim()
    .replace(/[.?!]+$/, "")
    .split(/\s+/);
  if (words.length <= 7 && text.length <= 48) return text;
  const phrase = words
    .slice(0, 6)
    .join(" ")
    .slice(0, 45)
    .replace(/\s+(?:the|a|an|to|with|and|of|for|in|that|is|on|by)$/i, "");
  return phrase + "…";
}
export function conciseQuestion(value: string) {
  return value.replace(
    /“([^”]+)”|"([^"]+)"/g,
    (_, a, b) => "“" + shortTopic(a || b) + "”",
  );
}
export function echoesQuestion(source: string, question: string) {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const target = normalize(question);
  return (
    !!target &&
    source.includes("?") &&
    [...source.matchAll(/[^.!?;\n]+\?/g)].some((m) => {
      const words = normalize(m[0]);
      return (
        target === words || (" " + target + " ").includes(" " + words + " ")
      );
    })
  );
}
function clarifyIncoming(q: string) {
  const condition = q.match(/\b(?:if|when)\s+(.+?)\?$/i);
  if (condition)
    return (
      "If " +
      shortTopic(condition[1]) +
      ", what result would you expect and who should handle it?"
    );
  if (/\b(?:price|cost|quote|how much)\b/i.test(q))
    return "Which items should the estimate cover?";
  if (/\b(?:how soon|how long|when|time|deadline)\b/i.test(q))
    return "Is there a fixed milestone we should plan around?";
  const feature = q.match(
    /^(?:could|can|should|would)\s+(?:we|users?|the app|it)\s+(?:also\s+)?(?:include|add|support|have|offer)\s+(.+?)\?$/i,
  );
  if (feature)
    return (
      "Is " + shortTopic(feature[1]) + " required for launch or could it wait?"
    );
  return "Which outcome would you prefer, and what would make it acceptable?";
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
    if (question)
      question = conciseQuestion(
        echoesQuestion(raw, question) ? clarifyIncoming(question) : question,
      );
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
      let q = part[0].replace(/^(?:[\s,•*\-]+|(?:but|and)\s+)+|[\s,]+$/g, "");
      if (!q || social(q) || mixedLanguage(q)) continue;
      let at = m.index! + part.index! + part[0].indexOf(q);
      // Peel off project constraints at either end, preserving original offsets.
      for (let pass = 0; pass < 3 && q; pass++) {
        const boundary = monthBoundary.exec(q);
        if (boundary) {
          const label = boundary[0].trim();
          const start = at + q.lastIndexOf(label);
          add("Confirmed", label, label, start, "Deadline");
          deadlines.push({ value: label, start });
          q = q
            .slice(0, boundary.index)
            .replace(
              /(?:,\s*|\s+)(?:and\s+)?(?:launch|deliver|go live|due)?\s*$/i,
              "",
            )
            .trim();
          continue;
        }
        const cost = budget.exec(q) ?? ceiling.exec(q),
          span = duration.exec(q);
        const hit = cost ?? span;
        if (!hit || /^(?:no|never|maybe|do not)\b/i.test(q)) break;
        const before = q
          .slice(0, hit.index)
          .replace(/(?:[,\s]+(?:and|with|for|a|our|my)){0,3}[,\s]*$/i, "")
          .trim();
        const after = q
          .slice(hit.index + hit[0].length)
          .replace(/^[\s,]*(?:and |for )?/i, "")
          .trim();
        if (
          before &&
          after &&
          !/^(?:our|the|my|project|our project|we have a)$/i.test(before)
        )
          break;
        const text = hit[0].trim();
        add(
          "Confirmed",
          text,
          text,
          at + hit.index,
          cost ? "Budget" : "Timeline",
        );
        const rest = after || before;
        if (after) at += q.lastIndexOf(after);
        q = rest;
      }
      if (!q || contextOnly(q)) continue;
      const event = q.match(
        /\b(?:before|ahead of|in time for|by)\s+(?:(?:the|our|next)\s+)?(?:[\w'-]+\s+){0,3}[\w'-]+$/i,
      );
      if (
        event &&
        ![...event[0].matchAll(dateToken)].length &&
        !/\b(?:by (?:hand|email|phone|default|name|date|price|category|role|users?|route|size|location|staff)|before (?:checkout|payment|login|approval|submitting|saving|booking|each))\b/i.test(
          event[0],
        ) &&
        (/\b(?:need (?:it|this)|due|deadline|launch|go live|deliver|ready|finish|complete|ship)\b/i.test(
          q,
        ) ||
          /\b(?:holiday|festival|wedding|opening|conference|event|fair|expo|christmas|diwali|eid|new year)\b/i.test(
            event[0],
          ))
      ) {
        add(
          "Unclear",
          "Delivery date",
          event[0],
          at + event.index!,
          "date",
          "What calendar date and time should we use for “" + event[0] + "”?",
          0,
        );
        q = q
          .slice(0, event.index)
          .replace(
            /(?:,?\s+(?:and )?(?:launch|deliver|go live|finish|ready))?[\s,]*$/i,
            "",
          );
        if (
          !q ||
          /^(?:we |i )?(?:need (?:it|this)|due|deadline|launch|go live|deliver|ready|finish|complete|ship)$/i.test(
            q,
          )
        )
          continue;
      }
      // A prohibited outcome is a constraint on the product, not an excluded feature.
      if (
        /^(?:never|do not|don't|no|.+? must not)\s+(?:double[ -]?book(?:ing)?|overbook(?:ing)?|double[ -]?count(?:ing)?|allow duplicate (?:bookings|submissions|payments))\b/i.test(
          q,
        ) &&
        !q.endsWith("?")
      ) {
        add("Confirmed", q, q, at, "Deliverable");
        continue;
      }
      const polite = q.match(
        /^(?:please\s+)?(?:can|could|would|will)\s+(?:you|u|your team)\s+(?:please\s+)?(do|make|create|build|design|develop|deliver|provide|add|set up|implement|fix|support|prepare|redesign|produce|write|send|include)\s+(.+?)\?$/i,
      );
      if (
        !polite &&
        /^(?:what|when|where|why|who|how|which|should|can|do|does|is|are)\b.+\?$/i.test(
          q,
        )
      ) {
        add(
          "Unclear",
          "Open question from the request",
          q,
          at,
          "clientQuestion",
          clarifyIncoming(q),
          0,
        );
        continue;
      }
      if (
        /^(?:and )?(?:with no\b|no\b|not\b|without\b|except\b|exclude|avoid|skip|never)|\b(?:do not|don['’]t|must not|not be included|not be added|not required|out of scope|not needed|won['’]t|should not|isn['’]t needed)\b/i.test(
          q,
        )
      ) {
        add("Excluded", q, q, at, "exclusion");
        continue;
      }
      if (
        !polite &&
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
          q.endsWith("?")
            ? clarifyIncoming(q)
            : "Should the first release include “" +
                q.replace(/^(?:maybe|perhaps|optionally|possibly)\s+/i, "") +
                "”?",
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
          keepAssets.test(q) ||
          (polite &&
            /^(?:do|design|make|create|draw|produce)$/i.test(polite[1]) &&
            /^(?:(?:a|an|the|new|our) )*(?:logo|poster|graphic|video|image|copy|illustration)\b/i.test(
              polite[2],
            )) ||
          (/^(?:photos?|images?|pictures?)$/i.test(name) &&
            /\b(?:photograph(?:s|ing)?\s+\w+|(?:take|capture|snap|upload)(?:s|ing)?\s+(?:their |the |a |some )?(?:photos?|images?|pictures?))\b/i.test(
              q,
            )) ||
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
      const repair =
        /\b(?:fix|debug|repair|bug|fails?|error|crashes?|malfunction)\b/i.test(
          q,
        );
      if (
        repair &&
        !/\b(?:steps to reproduce|reproduce by|happens when)\b/i.test(q)
      )
        add(
          "Missing",
          "Reproduction steps",
          "",
          -1,
          "reproduce",
          "Which steps reproduce the problem, and what should happen instead?",
          0,
        );
      const work =
        !!polite ||
        roleStart.test(q) ||
        workVerb.test(q) ||
        keepAssets.test(q) ||
        /\b(?:reserves?|inspects?|photographs?|counts?|matches|allocates?|assigns?|borrows?|rents?|scans?|submits?|records?|returns? (?:a|the|their)|approves?|rejects?|flags?|checks? out)\b/i.test(
          q,
        ) ||
        /\b(pwa|compares?|recommends?|calculates?|measures?|build|make|set up|develop|create|include|need|want|design|implement|display|enable|allow|let|support|show|offer|use|add|have to|must|allow|upload|download|integrate|sync|send|accept|collect|limit|should|can|gets?|choose|vote|book|register|submit|sell|sign up|contact form|pages?|app|website|site|store|portfolio|dashboard|gallery|directory|form|payment|booking|logo|feature|search|login|checkout|portal|tool|menu|landing|blog|cart|newsletter|sign.?up|integration|reports?|notifications?|calculator|catalog(?:ue)?|webshop|map|payments?|chat|tracking|filter|profile|registration|analytics|video|shop|platform|pricing|reviews?|testimonials?|faq|screens?|links?|users?|buttons?|schedule|track|export)\b/i.test(
          q,
        );
      if (
        (responsible || work || date) &&
        !/\b(?:already have|already built|currently have)\b/i.test(q)
      ) {
        const desc = (
          polite
            ? (polite[1].toLowerCase() === "do"
                ? "Create"
                : polite[1][0].toUpperCase() + polite[1].slice(1)) +
              " " +
              polite[2]
            : q
        )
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
          if (
            category === "Deliverable" &&
            !date &&
            /\b(?:flights?|air tickets?|plane tickets?)\b/i.test(desc) &&
            /\b(?:cabs?|taxis?|shuttles?)\b/i.test(desc) &&
            /\bbook(?:ing|s)?\b/i.test(desc) &&
            !/\b(?:or|not|without|except|maybe|optional|no)\b/i.test(desc)
          ) {
            const ride = desc.match(/\b(?:cabs?|taxis?|shuttles?)\b/i)![0];
            const flight = desc.match(
              /\b(?:flight tickets?|flights?|air tickets?|plane tickets?)\b/i,
            )![0];
            const inBulk =
              /\b(?:in bulk|bulk|group|together|altogether)\b/i.test(desc);
            const web = /\bwebsite\b/i.test(desc);
            add(
              "Confirmed",
              (web ? "Build a website to book " : "Book ") +
                flight.toLowerCase() +
                (inBulk ? " for a group" : ""),
              q,
              at,
              "Deliverable",
            );
            add(
              "Confirmed",
              "Include " + ride.toLowerCase() + " in the booking process",
              q,
              at,
              "Deliverable",
            );
            label = "";
          }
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
          const actions =
            category === "Deliverable" && label && !date ? actorTasks(q) : [];
          if (
            !actions.length &&
            category === "Deliverable" &&
            !date &&
            !/\b(?:if|unless|either|not|only|or|except|before|after)\b/i.test(q)
          ) {
            const clauses: string[] = [];
            let offset = 0;
            for (const sep of q.matchAll(
              /,\s*(?:(?:and|while|then)\s+)?|\s+(?:and|while|then)\s+/gi,
            )) {
              const next = sep.index! + sep[0].length;
              if (
                !roleStart.test(q.slice(next)) ||
                /^(?:sync|send|show|add|save|make|create|edit|upload|download|export|include|display|collect|review|manage|update|delete|view|read|write|track|filter|list|record|mark|allow|select|choose|compare|store|count|log|print|generate|process|order|use|keep|submit|assign|change|return|share|schedule|notify|request|open|close|confirm|browse|search|receive|handle|validate|check|support|approve|reject|see|sign|book|pay|accept|match|find|set|verify|pick|flag|remove)\b/i.test(
                  q.slice(next),
                )
              )
                continue;
              clauses.push(q.slice(offset, sep.index));
              offset = next;
            }
            clauses.push(q.slice(offset));
            if (
              clauses.length > 1 &&
              (roleStart.test(clauses[0]) ||
                workVerb.test(clauses[0]) ||
                /\b(?:reserves?|photographs?|scans?|checks? out)\b/i.test(
                  clauses[0],
                ))
            ) {
              let pos = 0;
              for (const clause of clauses) {
                const offset = q.indexOf(clause, pos);
                pos = offset + clause.length;
                actions.push({
                  text: clause[0].toUpperCase() + clause.slice(1),
                  quote: clause,
                  offset,
                });
              }
            }
          }
          if (!actions.length && category === "Deliverable" && label && !date)
            actions.push(...flowTasks(q));
          for (const a of actions)
            add("Confirmed", a.text, a.quote, at + a.offset, category);
          if (!actions.length)
            for (const task of category === "Deliverable"
              ? splitTasks(label)
              : [label])
              if (task) add("Confirmed", task, q, at, category);
        }
      }
      for (const [re, kind, title, ask, priority] of cues) {
        const hit = re.exec(q);
        if (!hit) continue;
        if (
          kind === "date" &&
          ([...raw.matchAll(dateToken)].length > 0 || duration.test(raw))
        )
          continue;
        if (repair && (kind === "payment" || kind === "access")) continue;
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
      if (
        /\b(?:personal (?:data|information|details)|pii|identifying information|private data)\b/i.test(
          x.quote,
        ) &&
        /\b(?:store|save|collect|retain|keep|record|log|capture)s?\b/i.test(
          item.text,
        ) &&
        /\b(?:phone|mobile|telephone|e-?mail|address|full name|first name|last name|date of birth|birthdate|personal (?:data|information)|passport|contact details|location history)\b/i.test(
          item.text,
        )
      ) {
        x.disputed = true;
        conflicts.add("personal data");
      }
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
      item.question = conflicts.has("personal data")
        ? "How should we handle “" +
          item.quote +
          "” given the restriction on personal data? Should the restriction stand or is there an exception?"
        : "The request both includes and excludes " +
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
      ["Deliverable", "optional", "conflict", "clientQuestion"].includes(
        i.category,
      ),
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
  clarifyWorkflow(list, raw, add);
  return list.map((it, index) => ({
    ...it,
    question: conciseQuestion(it.question),
    id: index + 1,
  }));
}
function clarifyWorkflow(
  list: Item[],
  raw: string,
  add: (
    state: State,
    text: string,
    quote: string,
    start: number,
    kind: string,
    ask: string,
    rank: number,
  ) => void,
) {
  // Ask about operational choices only when the client actually mentions the activity.
  // Use source spans from positive work, never from an exclusion or an optional idea.
  const workItems = list.filter(
    (i) => i.state === "Confirmed" && i.category === "Deliverable",
  );
  const evidence = workItems.map((i) => i.quote).join(" ");
  const probe = (
    re: RegExp,
    kind: string,
    label: string,
    ask: string,
    rank: number,
  ) => {
    for (const i of workItems) {
      const hit = re.exec(i.quote);
      if (!hit) continue;
      add(
        "Unclear",
        label + " - “" + hit[0] + "”",
        hit[0],
        i.start + hit.index,
        kind,
        ask,
        rank,
      );
      return;
    }
  };
  const sizing =
    sizingPattern.test(evidence) && measurementPattern.test(evidence);
  const missing = (title: string, kind: string, prompt: string, rank = 1) =>
    add("Missing", title, "", -1, kind, prompt, rank);
  if (sizing) {
    if (
      !/\b(?:self.enter|manually|manual entry|typed|enter their|camera|photos?|scan(?:ning)?|tape measure)\b/i.test(
        evidence,
      )
    )
      probe(
        measurementPattern,
        "measurementInput",
        "Measurement method",
        "Which measurements are needed, and should shoppers enter them manually or use a guided capture method?",
        0,
      );
    if (
      !/\b(?:api|supplier feed|imported from|provided by|uploaded by|maintained by|we (?:will )?(?:supply|provide) the (?:size )?charts?)\b/i.test(
        raw,
      )
    )
      missing(
        "Brand chart source",
        "chartSource",
        "Who supplies each brand’s size chart, and how will we get updates when a brand changes it?",
        0,
      );
    if (
      !/\b(?:between sizes|in between|size up|size down|larger size|smaller size)\b/i.test(
        raw,
      )
    )
      probe(
        sizingPattern,
        "fitRule",
        "Choosing a size",
        "If one measurement points to M and another to L, should the app recommend one size, show both or ask for more details?",
        1,
      );
    if (
      !/\b(?:missing chart|no chart|unavailable chart|out of range|outside the chart|no matching size)\b/i.test(
        raw,
      )
    )
      missing(
        "No suitable size",
        "noSize",
        "What should the shopper see if a chart is unavailable or none of its sizes fit?",
        2,
      );
    if (
      !/\b(?:delete|discard|never store|no storage|not (?:save|store)|session only|save measurements|retain|stored locally)\b/i.test(
        raw,
      )
    )
      missing(
        "Measurement privacy",
        "retention",
        "Should measurements be discarded after each comparison or saved for reuse? If saved, how can a shopper delete them?",
        2,
      );
    if (
      /\b(?:online shopping|shopping online|other websites?|online stores?)\b/i.test(
        evidence,
      ) &&
      !/\b(?:paste|product link|browser extension|catalogue|catalog)\b/i.test(
        raw,
      )
    )
      missing(
        "Shopping workflow",
        "productSelection",
        "How does the app know which product the shopper is viewing — do they choose it in the app or share a product link?",
        1,
      );
  } else {
    const first = workItems.find((i) =>
      /^(?:take|collect|capture|read|scan|accept|receive|record|import|use)\b/i.test(
        i.text,
      ),
    );
    const logic = workItems.find((i) =>
      /^(?:compare|convert|analyse|analyze|calculate|estimate|compute|evaluate|detect|identify|classify|extract|generate|predict|determine|choose)\b/i.test(
        i.text,
      ),
    );
    const output = workItems.find((i) =>
      /^(?:recommend|suggest|tell|display|show|return|output|alert|flag|send|report|rank|pick|select|find|give)\b/i.test(
        i.text,
      ),
    );
    const short = (x: Item) =>
      x.text.length > 78 ? x.text.slice(0, 75) + "…" : x.text;
    if ((first && logic) || (first && output) || (logic && output)) {
      if (
        first &&
        !/\b(?:manually|entered by|via|using|from the|api|file format)\b/i.test(
          first.quote,
        )
      )
        missing(
          "Required inputs",
          "workflowInput",
          "For “" +
            short(first) +
            "”, where does the information come from and which fields are required?",
          0,
        );
      if (logic)
        missing(
          "Decision rule",
          "workflowRule",
          "For “" +
            short(logic) +
            "”, which rules or reference values determine the result? Can you give a worked example?",
          0,
        );
      if (output)
        missing(
          "Uncertain result",
          "workflowOutput",
          "For “" +
            short(output) +
            "”, what should the user see if the inputs are incomplete or two results are equally plausible?",
          1,
        );
    }
  }

  const booking =
    workItems.some((i) => reservation.test(i.quote)) ||
    (/\b(?:purchas(?:e|ing)|buy(?:ing)?)\b/i.test(evidence) &&
      /\b(?:flights?|airfares?|tickets?|cabs?|rides?)\b/i.test(evidence));
  const flights =
    /\b(?:flights?|airfares?|airline tickets?|air tickets?|plane tickets?)\b/i;
  const cabs =
    /\b(?:cabs?|taxi(?:s|es)?|rides?|airport transfers?|shuttles?)\b/i;
  const group =
    /\b(?:in bulk|bulk|group(?:s)?|together|jointly|pool(?:ed|ing)?|altogether|shared|split fares?)\b/i;
  const travel = flights.test(evidence) && booking;
  const shared = group.test(evidence);
  if (
    travel &&
    !/\b(?:redirect|link out|request only|enquiry only|issue tickets directly|direct ticketing)\b/i.test(
      raw,
    )
  )
    probe(
      flights,
      "bookingFlow",
      "Flight booking",
      "Should the site issue flight tickets, redirect to an airline, or collect requests for a group quote?",
      -1,
    );
  if (
    shared &&
    booking &&
    !/\b(?:pre.?formed groups?|invite.only|automatic matching|match by|fixed groups?)\b/i.test(
      raw,
    )
  )
    probe(
      group,
      "group",
      "Group formation",
      travel
        ? "Does one organiser book for a known group, or should the site match travellers by route and date?"
        : "Does one organiser reserve for everyone, or should individuals join and confirm separately?",
      0,
    );
  if (
    cabs.test(evidence) &&
    booking &&
    !/\b(?:private cab|separate cab for each|shared cabs?|individual transfers?)\b/i.test(
      raw,
    )
  )
    probe(
      cabs,
      "transfer",
      "Ride arrangements",
      travel
        ? "Should travellers share a cab based on arrival time and destination, or book separate rides?"
        : "Should people share a ride, and which pickup points and time windows are compatible?",
      1,
    );
  if (
    shared &&
    booking &&
    !/\b(?:pay individually|pays? separately|one person pays|organiser pays|organizer pays|each pays|split equally|no payments?|without payments?)\b/i.test(
      raw,
    )
  )
    add(
      "Missing",
      "Group payment and cancellations",
      "",
      -1,
      "groupPayment",
      "Who pays for the group, and what happens to everyone’s price if one person cancels?",
      3,
    );
  if (
    !/\b(?:baseline|compared (?:with|to)|at least \d+%|maximum (?:price|cost))\b/i.test(
      raw,
    )
  )
    probe(
      /\b(?:minimi[sz]\w*|cheapest|lowest (?:price|cost|fare)|low.cost|affordable|budget.friendly|cost.effective|sav(?:e|ing) (?:on |the )?(?:costs?|money|expenses?)|reduc\w* (?:\w+ ){0,2}(?:costs?|expenses?|fares?))\b/i,
      "savings",
      "Cost target",
      travel && cabs.test(evidence)
        ? "Should we compare the combined flight and cab price per person against booking each separately? Which fees count?"
        : "Which total cost should we compare, and what baseline or budget defines success?",
      2,
    );

  const collision = /\b(?:double[ -]?book(?:ing)?|overbook(?:ing)?)\b/i;
  if (
    collision.test(evidence) &&
    !/\b(?:first come|first request wins|waitlist|waiting list)\b/i.test(
      evidence,
    )
  )
    probe(
      collision,
      "collision",
      "Competing bookings",
      "If two people request the same slot at once, who gets it and what should the other person see?",
      0,
    );
  if (
    /\b(?:reserve|borrow|rent|check out)\b/i.test(evidence) &&
    /\b(?:returns?|comes? back|inspects?|check in)\b/i.test(evidence)
  ) {
    missing(
      "Return to availability",
      "return",
      "When can the next person reserve an item, on return or only after it passes inspection?",
    );
    if (!/\b(?:late|overdue|delayed)\b/i.test(raw))
      missing(
        "Late returns",
        "overdue",
        "If an item is still out when the next reservation starts, what should happen to that reservation?",
        2,
      );
  }
  const counts = evidence.match(
    /\bcounts?\s+((?:[\w-]+ ){0,2}[\w-]+?)(?=\s+(?:across|from|in|on|per|using|with|by)\b|$)/i,
  );
  if (
    counts &&
    /\b(?:photos?|images?|frames?|pictures?|videos?)\b/i.test(evidence)
  ) {
    const object = counts[1];
    probe(
      /\bcounts?\b/i,
      "countMethod",
      "Counting method",
      "Should people mark " +
        object +
        " by hand, should the software detect them, or should people verify an automatic count?",
      1,
    );
    if (/\b(?:overlap\w*|multiple|different angles|several)\b/i.test(evidence))
      missing(
        "Duplicate detections",
        "overlap",
        "If the same object appears in two images, should it count once overall or once per image? How should duplicates be identified?",
        0,
      );
    missing(
      "Count corrections",
      "correction",
      "Who can correct a missed or incorrect count, and should that update previously reported totals?",
      2,
    );
  }
  const offline = /\boff[ -]?line\b/i.test(evidence);
  if (
    offline &&
    /\b(?:sync\w*|reconnect\w*|submit\w*|edit\w*|record\w*|reports?|save\w*|upload\w*)\b/i.test(
      evidence,
    )
  ) {
    if (
      !/\b(?:automatic(?:ally)?|manual(?:ly)?|retry|retries)\b/i.test(evidence)
    )
      missing(
        "Interrupted uploads",
        "retry",
        "When the connection returns, should pending changes sync automatically or wait for confirmation? What happens if the connection drops again?",
        0,
      );
    if (/\b(?:sync\w*|reports?|edits?|updates?)\b/i.test(evidence))
      missing(
        "Conflicting changes",
        "merge",
        "If two people submit changes for the same item while offline, should both be kept, merged or sent for review?",
      );
    if (
      list.some(
        (i) =>
          i.state === "Excluded" &&
          /\b(?:accounts?|logins?|sign[ -]?in)\b/i.test(i.quote),
      )
    )
      missing(
        "Changes without accounts",
        "anonymous",
        "Without an account, how can someone find, correct or withdraw an earlier submission?",
        2,
      );
  }
  if (
    booking &&
    !collision.test(evidence) &&
    !travel &&
    !shared &&
    !/\b(?:instant confirmation|manually approved|request only|redirect|automatically confirmed)\b/i.test(
      raw,
    )
  )
    probe(
      reservation,
      "availability",
      "Reservation confirmation",
      "Is a reservation confirmed immediately or after approval? What happens if two people request the last spot?",
      1,
    );
  probe(
    financialRent.test(evidence)
      ? /\b(?:swap|exchange|trade|barter|lend|borrow|hire)\b/i
      : /\b(?:swap|exchange|trade|barter|lend|borrow|rent|rental|hire)\b/i,
    "exchange",
    "Handover and returns",
    "How do both parties confirm the handover, and what should happen if one person backs out?",
    1,
  );
  probe(
    /\b(?:approve|moderate|verify|review and accept|approval workflow)\b/i,
    "approval",
    "Review authority",
    "Who is allowed to make the decision, and can a rejected request be revised and resubmitted?",
    1,
  );
  if (
    !sizing &&
    /\b(?:matches|match|assigns?|allocates?|ranks?|recommends?)\b/i.test(
      evidence,
    ) &&
    /\b(?:based on|rank by|match by|sorted by|according to)\b/i.test(evidence)
  ) {
    const criteria = evidence.match(
      /\b(?:based on|rank by|match by|sorted by|according to)\s+([^.!?]{2,75}?)(?= (?:Never|Do not|No) |$)/i,
    )?.[1];
    missing(
      "Required criteria",
      "priorities",
      criteria
        ? "Of the criteria “" +
            criteria +
            "”, which are mandatory and which are preferences?"
        : "Which criteria are mandatory and which are preferences?",
      0,
    );
    missing(
      "Ties and no match",
      "ties",
      "If several options qualify, who picks the final match? What should happen if none qualify?",
    );
  }
  if (
    !sizing &&
    !/\b(?:match by|rank by|based on|sorted by|exact match)\b/i.test(raw)
  )
    probe(
      /\b(?:match(?:ing|es)?|recommend(?:s|ing|ations?)?|suggest(?:ions?|s)?|rank(?:ing)?|pair(?:ing)?|assign(?:s|ing)?|allocat(?:e|ion))\b/i,
      "matching",
      "Selection rules",
      "Which criteria determine a suitable result, and what should happen if none qualify?",
      1,
    );
  if (
    !offline &&
    !/\b(?:every \d+|daily|weekly|hourly|once a day|manually updated)\b/i.test(
      raw,
    )
  )
    probe(
      /\b(?:real[ -]?time|live (?:data|tracking|updates?|prices?|feed|scores?)|track(?:ing)?|monitor(?:ing)?|dashboard|sync(?:ing)?)\b/i,
      "data",
      "Data source and freshness",
      "Where will the data come from, how often should it refresh, and what should users see if it is unavailable?",
      2,
    );
  if (!/\b(?:email|sms|push notification|whatsapp|in.app)\b/i.test(raw))
    probe(
      /\b(?:notif(?:y|ications?)|alerts?|remind(?:ers?)?)\b/i,
      "notify",
      "Notification delivery",
      /\b(?:on (?:the )?\d{1,2}(?:st|nd|rd|th)?|every|daily|weekly|monthly|at \d+)\b/i.test(
        evidence,
      )
        ? "Who should receive the reminder, and through which channel?"
        : "Which event triggers a message, who receives it, and through which channel?",
      1,
    );
  probe(
    /\b(?:automate|automatic(?:ally)?|smart|AI.powered|optimis\w*|optimiz\w*)\b/i,
    "automation",
    "Automation limits",
    "What should happen automatically, and which actions require someone’s approval?",
    1,
  );
  const registry =
    /\b(?:wish[ -]?lists?|gift (?:lists?|registr(?:y|ies))|wedding registr(?:y|ies))\b/i;
  const contribution =
    /\b(?:contribut(?:e|ing|ions?)|chip in|pitch in|donat(?:e|ions?)|pledge)\b/i;
  const giftList = registry.test(evidence);
  const hasContribution = contribution.test(evidence);
  const file =
    /\b(?:files?|pdfs?|csv|xlsx?|spreadsheets?|documents?|photos?|images?|jpg|png|videos?|attachments?|resumes?|certificates?|scans?)\b/i;
  const upload = /\b(?:upload(?:s|ing)?|import(?:s|ing)?)\b/i;
  const roles = [
    ...new Set(
      workItems
        .map((i) => i.text.match(/^([\w'-]+(?: [\w'-]+){0,3}) can /i)?.[1])
        .filter((x): x is string => !!x),
    ),
  ];
  if (
    hasContribution &&
    !/\b(?:pledges? only|cash only|reserve (?:a |an )?(?:gift|item) only|contribute (?:money|cash|funds|code|articles|photos|ideas|content|items)|by (?:card|bank transfer)|pay via)\b/i.test(
      evidence,
    )
  ) {
    probe(
      contribution,
      giftList ? "giftMethod" : "contribution",
      "Contribution method",
      giftList
        ? "Should guests reserve a gift, contribute part of its price, or pay for it in full?"
        : "What can people contribute, and what should count as a completed contribution?",
      -1,
    );
  }
  const accessKnown =
    /\b(?:public(?:ly)?|anyone with (?:a |the )?link|invitation.only|private link|invite code|unique link|invited guests only|sign[ -]?in required|logged.in users only|access code)\b/i.test(
      raw,
    );
  if (
    giftList &&
    !accessKnown &&
    /\b(?:guests?|visitors?|view|see|browse|share|friends|family|invitees)\b/i.test(
      evidence,
    )
  )
    add(
      "Missing",
      "Wishlist access",
      "",
      -1,
      "registryAccess",
      "How should guests open the wishlist — through a shared link, a personal invitation or a sign-in?",
      0,
    );
  if (
    giftList &&
    /\b(?:contribut\w*|pledge|chip in|buy|purchase|reserve|claim)\b/i.test(
      evidence,
    ) &&
    !/\b(?:sold out|already (?:reserved|claimed)|duplicate|first come|fully funded|locking|simultaneous)\b/i.test(
      raw,
    )
  )
    add(
      "Missing",
      "Duplicate gift handling",
      "",
      -1,
      "duplicateGift",
      "If two guests choose the same gift at once, should the second choice be blocked or can they share the cost?",
      1,
    );
  if (
    giftList &&
    hasContribution &&
    !/\b(?:anonymous|anonymously|hide (?:names|amounts)|visible to|private contributions)\b/i.test(
      raw,
    )
  )
    add(
      "Missing",
      "Contribution privacy",
      "",
      -1,
      "privacy",
      "Who can see each guest’s name and contribution — the couple, other guests, or both?",
      3,
    );
  const uploadSource = workItems.find((i) => upload.test(i.quote))?.quote;
  if (uploadSource) {
    if (file.test(uploadSource)) {
      if (!/\b\d+\s*(?:kb|mb|gb)\b/i.test(uploadSource))
        probe(
          upload,
          "files",
          "File requirements",
          "Which file types and sizes are allowed, and how should invalid files be handled?",
          2,
        );
    } else if (
      !/\b(?:manually|item by item|paste links|by hand|via a link)\b/i.test(
        uploadSource,
      )
    )
      probe(
        upload,
        giftList ? "registryEntry" : "entryMethod",
        "Entry method",
        giftList
          ? "How should couples add gifts — enter items in the app, paste product links or import an existing list?"
          : "Should users enter details directly, share a link or import a file?",
        2,
      );
  }
  if (!giftList && roles.length >= 2) {
    const [first, second] = roles;
    if (
      !accessKnown &&
      /\b(?:view|see|download|browse|access|read|edit|review|approve|manage|claim)\b/i.test(
        evidence,
      )
    ) {
      add(
        "Missing",
        "Visibility between roles",
        "",
        -1,
        "visibility",
        "Can " +
          second.toLowerCase() +
          " access everything from " +
          first.toLowerCase() +
          ", or only entries shared with them?",
        1,
      );
    }
    if (
      !/\b(?:notify|notification|confirmation|status|automatically|instantly|immediately|after approval)\b/i.test(
        evidence,
      )
    ) {
      const step = workItems
        .find((i) => i.text.startsWith(second + " can "))
        ?.text.slice(second.length + 5);
      if (step)
        add(
          "Missing",
          "Handoff between roles",
          "",
          -1,
          "handoff",
          "When " +
            second.toLowerCase() +
            " " +
            step +
            ", what should " +
            first.toLowerCase() +
            " see or be able to do next?",
          2,
        );
    }
  }

  // Unknown vocabulary cannot establish completeness. Ask for a concrete example
  // when a broad product or workflow is present and no stronger cues fired.
  if (
    !questions(list).some(
      (i) =>
        !["date", "style", "speed", "device", "quantity"].includes(i.category),
    ) &&
    workItems.length
  ) {
    const broad =
      /\b(?:app(?:lication)?|web[ -]?site|site|platform|system|tool|portal|software|service|solution|marketplace|product|bot)\b/i;
    const target =
      workItems.find(
        (i) =>
          broad.test(i.quote) ||
          i.quote.split(/\s+/).length >= 8 ||
          /\b(?:users?|customers?|people|to \w+|for \w+)\b/i.test(i.quote),
      ) || (workItems.length === 1 ? workItems[0] : undefined);
    const specific =
      workItems.length >= 2 ||
      /^(?:build|add|create|make) (?:a |an )?(?:page|map|button|logo|gallery|form|newsletter|blog|menu)$/i.test(
        target?.text ?? "",
      ) ||
      list.some(
        (i) =>
          i.category === "Owner" ||
          i.category === "Deadline" ||
          i.state === "Excluded",
      ) ||
      /\b(?:static|single|only|exactly|read.only|as supplied)\b/i.test(
        evidence,
      );
    if (
      target &&
      (!questions(list).length || target.quote.split(/\s+/).length >= 8) &&
      (!specific ||
        (!/\b(?:static|single|only|exactly|read.only)\b/i.test(evidence) &&
          target.quote.split(/\s+/).length >= 9))
    ) {
      const requested = target.quote.endsWith("?") ? target.text : target.quote;
      const intent = requested
        .split(/\b(?:to help|that lets?|where|for users to|to|for)\s+/i)
        .filter((s) => s.trim())
        .at(-1)
        ?.trim();
      const subject =
        intent && intent.split(/\s+/).length >= 3 ? intent : requested;
      const topic =
        subject.split(/\s+/).slice(0, 14).join(" ") +
        (subject.split(/\s+/).length > 14 ? "…" : "");
      add(
        "Missing",
        "First working example",
        "",
        -1,
        "journey",
        "For “" +
          topic +
          "”, can you give one example of what the user provides and the exact result they should get?",
        4,
      );
      if (broad.test(target.quote) || target.quote.split(/\s+/).length >= 8)
        add(
          "Missing",
          "First release boundaries",
          "",
          -1,
          "boundary",
          "Which parts of “" +
            topic +
            "” must the product handle at launch, and which can people do manually?",
          5,
        );
    }
  }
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
    [
      "Owner",
      "Deadline",
      "Budget",
      "Timeline",
      "askBudget",
      "askDate",
      "askSignoff",
      "askUsers",
      "owner",
      "date",
      "destination",
    ].includes(i.category);
  const pending = items.filter(
    (i) => i.state !== "Excluded" && !yes.includes(i) && i !== decision,
  );
  const section = (label: string, lines: string[]) =>
    lines.length ? label + "\n" + lines.join("\n") : "";
  return [
    title.trim() || "Project brief",
    notes.trim(),
    section(
      "CONTEXT",
      uncovered(source, items)
        .filter((g) => contextOnly(g.quote))
        .map((g) => "- " + g.quote),
    ),
    section(
      "NEEDS REVIEW",
      uncovered(source, items)
        .filter((g) => !contextOnly(g.quote))
        .map((g) => "- " + g.quote),
    ),
    section("APPROVED CHECKLIST", [
      ...yes.filter((i) => !isDetail(i)).map((i) => "[ ] " + i.text),
      ...(decision && !isDetail(decision) ? ["[ ] " + d.rule] : []),
    ]),
    section("PROJECT DETAILS", [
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
      pending.filter((i) => i.state === "Confirmed").map((i) => "- " + i.text),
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

// Compute coverage from current source links, including after an edit or removal.
export function uncovered(text: string, items: Item[]) {
  const spans = items
    .filter((i) => valid(i, text))
    .map((i) => [i.start, i.start + i.quote.length])
    .sort((a, b) => a[0] - b[0]);
  const gaps: { start: number; quote: string }[] = [];
  let cursor = 0;
  function gap(end: number) {
    for (const part of text
      .slice(cursor, end)
      .matchAll(/(?:[^\n.!?;]|\.(?=[\w]))+\??/g)) {
      const quote = part[0].replace(/^[\s,;:•-]+|[\s,;:•-]+$/gu, "");
      if (!quote || social(quote)) continue;
      const start = cursor + part.index! + part[0].indexOf(quote);
      const fragment =
        (cursor > 0 && part.index === 0 && !/^[\s]*[.!?;\n]/.test(part[0])) ||
        (end < text.length && cursor + part.index! + part[0].length === end);
      if (
        fragment &&
        /^(?:(?:we |i )?need (?:it|this)|it should be|get it live|launch|we need|and|or|but|then|while|we want it|deliver|it must be|with|for|a|our|my|the|which|where|that)$/i.test(
          quote,
        )
      )
        continue;
      gaps.push({ quote, start });
    }
  }
  for (const [a, b] of spans) {
    if (a > cursor) gap(a);
    cursor = Math.max(cursor, b);
  }
  gap(text.length);
  return gaps;
}

export function scopeChecks(source: string, items: Item[]) {
  const facts = items.map((i) => i.category);
  const mentioned = (pattern: RegExp) =>
    pattern.test(source) ||
    items.some((i) => i.manual && pattern.test(i.question));
  const prompts: { category: string; text: string; question: string }[] = [];
  const offer = (category: string, text: string, question: string) => {
    if (!facts.includes(category)) prompts.push({ category, text, question });
  };
  if (
    !items.some(
      (i) => i.category === "Deliverable" || i.category === "conflict",
    )
  )
    return prompts;
  if (
    !facts.includes("Budget") &&
    !mentioned(
      /\b(?:budget|funding|spending limit|cost ceiling|can spend|can pay|not to exceed|fixed price|INR|USD|EUR|rupees|dollars|lakhs?)\b|[$€₹£]\s*\d|\b\d+(?:\.\d+)?k\b/i,
    )
  )
    offer(
      "askBudget",
      "Project budget",
      "What budget range should the first release fit within?",
    );
  if (
    !facts.some((k) => ["Deadline", "Timeline", "date"].includes(k)) &&
    !mentioned(
      /\b(?:deadline|timeline|turnaround|no rush|not urgent|no hurry|whenever|delivery date|launch date|due date|target date|go live|asap|next (?:week|month|year)|\d+ (?:weeks?|months?|days?))\b/i,
    )
  )
    offer(
      "askDate",
      "Delivery target",
      "Is there a delivery date or milestone we need to meet?",
    );
  if (
    !mentioned(
      /\b(?:users?|audience|visitors?|members?|admins?|staff|customers?|clients?|shoppers?|guests?|people|ppl|individuals?|musicians?|artists?|trainers?|recruiters?|couples?|applicants?|candidates?|students?|travell?ers?|volunteers?|subscribers?|patients?|employees?|team|parents?|managers?|teachers?|buyers?|sellers?|anyone|everyone|public|personal use|internal use|myself|for me|for (?:our |the )?[\w-]+s)\b|\b[\w'-]+s\s+(?:can|should|must|need|upload|view|add|request|receive|mark|inspect|submit|choose|review|order|use|see|book|reserve|vote|manage)\b/i,
    )
  )
    offer(
      "askUsers",
      "Audience",
      "Who will use the first release, and what does each group need to do?",
    );
  if (
    !mentioned(
      /\b(?:sign[ -]?off|signs? (?:it )?off|approv(?:er|al|es?|ing)|final say|acceptance criteria|decides?|accept(?:s)? (?:the )?(?:build|work|release)|decision maker)\b/i,
    )
  )
    offer(
      "askSignoff",
      "Sign-off",
      "Who will sign off on the work, and how will they decide it is ready?",
    );
  return prompts;
}

export function clientMessage(items: Item[], d: Decision) {
  const pending = questions(items).filter((i) => !linked(d, i));
  const answered = items.some((i) => linked(d, i));
  const lines = pending.slice(0, 5).map((i, n) => n + 1 + ". " + i.question);
  return [
    "Hi, thanks for sharing the project details.",
    answered
      ? "My understanding of your reply is that we agreed on the following.\n" +
        d.rule
      : "",
    lines.length
      ? "Before I finalise the scope, could you clarify " +
        (lines.length === 1 ? "one point?" : "these points?") +
        "\n" +
        lines.join("\n")
      : "Is there anything else I should include before I finalise the scope?",
    "Thank you!",
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function mixedLanguage(text: string) {
  const english =
    /\b(?:for|with|from|my|our|we|the|and|please|build|make|website|app|need|want|user|site|class|can|should|create|design)\b/i;
  return (
    english.test(text) &&
    (/[\u0900-\u097f\u0980-\u09ff\u0a00-\u0d7f\u0600-\u06ff\u4e00-\u9fff]/u.test(
      text,
    ) ||
      (text.match(
        /\b(?:bhai|mujhe|mujhko|mera|meri|mere|hamare|humein|hume|humko|ek|ka|ki|ke|ko|hai|hain|bhi|aur|liye|mein|karo|chahiye|chahie|banana|banao|karna|karni|hoga|wala|wali|hona|nahi|kya)\b/gi,
      )?.length ?? 0) >= 2)
  );
}

export function relevantTopic(title: string, input: string) {
  if (title === "Rental period" && financialRent.test(input)) return false;
  if (
    title === "Rescheduling" &&
    !reservation.test(input) &&
    !/\b(?:schedule|slots?|appointments?)\b/i.test(input)
  )
    return false;
  if (
    title === "Table availability" &&
    !/\b(?:restaurant|tables?|dining|cafe)\b/i.test(input)
  )
    return false;
  if (
    title === "Minimum group size" &&
    !/\b(?:travel|fares?|tickets?|flights?|trips?|journeys?)\b/i.test(input)
  )
    return false;
  const contexts: Record<string, RegExp> = {
    "Clinical access":
      /\b(?:doctor|clinic|hospital|healthcare|medical|patients?|physician|dentist|therapy)\b/i,
    "Event capacity":
      /\b(?:attendees?|events?|audience|tickets?|rsvp|venue|conference|festival|seminar)\b/i,
    "Entry verification":
      /\b(?:passes|pass|admission|tickets?|entry|check[ -]?in|attendees?|gate)\b/i,
  };
  return !Object.hasOwn(contexts, title) || contexts[title].test(input);
}
