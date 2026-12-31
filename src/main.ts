import {
  anchoredTest,
  distinctReadings,
  readyNative,
  warm,
  hasWeights,
  releaseGenerator,
  runGenerator,
  reviewSuggestions,
  clean,
  type Job,
} from "./generate";
import {
  createIcons,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ArrowUp,
  ArrowDown,
  ClipboardPaste,
  ClipboardList,
  Check,
  CheckCheck,
  CheckCircle2,
  CircleHelp,
  LockKeyhole,
  Plus,
  Trash2,
  Copy,
  Download,
  FileText,
  FilePenLine,
  GitBranch,
  Lightbulb,
  Vote,
  Store,
  Camera,
  CalendarDays,
  ChevronRight,
  Quote,
  PenLine,
  X,
  ShieldCheck,
  AlertCircle,
  Info,
  RefreshCw,
  MinusCircle,
  ListChecks,
  BookOpen,
  CornerDownRight,
  Undo2,
  Eye,
  FileCheck2,
  MessagesSquare,
} from "lucide";
import {
  followUps,
  uncovered,
  contextOnly,
  echoesQuestion,
  conciseQuestion,
  scopeChecks,
  clientMessage,
  mixedLanguage,
  relevantTopic,
  examples,
  analyse,
  states,
  questions,
  brief,
  linked,
  valid,
  type State,
  type Decision,
  type Item,
} from "./engine";
import { illustration, logo } from "./art";
import "./style.css";
import { suggestion } from "./guidance";
const icons = {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ArrowUp,
  ArrowDown,
  ClipboardPaste,
  ClipboardList,
  Check,
  CheckCheck,
  CheckCircle2,
  CircleHelp,
  LockKeyhole,
  Plus,
  Trash2,
  Copy,
  Download,
  FileText,
  FilePenLine,
  GitBranch,
  Lightbulb,
  Vote,
  Store,
  Camera,
  CalendarDays,
  ChevronRight,
  Quote,
  PenLine,
  X,
  ShieldCheck,
  AlertCircle,
  Info,
  RefreshCw,
  MinusCircle,
  ListChecks,
  BookOpen,
  CornerDownRight,
  Undo2,
  Eye,
  FileCheck2,
  MessagesSquare,
};
const paint = () =>
  createIcons({
    icons,
    attrs: { "aria-hidden": "true", "stroke-width": 1.75 },
  });
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const e = (v: string) =>
  v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const ic = (name: string) => (name ? `<i data-lucide="${name}"></i>` : "");
function btn(
  action: string,
  label: string,
  icon = "",
  cls = "",
  end = "",
  off = false,
) {
  return `<button type="button" data-action="${action}" class="${cls}" ${off ? "disabled" : ""}>${ic(icon)}${label}${ic(end)}</button>`;
}
const main = $("main"),
  dialog = $<HTMLDialogElement>("dialog");
let timer: number;
function toast(msg: string) {
  $("#notice").textContent = msg;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => ($("#notice").textContent = ""), 3600);
}
const empty = (id = 0): Decision => ({
  id,
  options: ["", ""],
  cells: [
    ["", ""],
    ["", ""],
    ["", ""],
  ],
  answer: "",
  rule: "",
  tests: [["", ""]],
  approved: false,
});
let raw = "",
  source = "",
  page = 0,
  items: Item[] = [],
  d = empty(),
  serial = 0,
  filter = "All",
  title = "Project brief",
  notes = "",
  active = 0,
  started = false;
let callback = () => {};
const viewNames = ["Request", "Review", "Decision ledger", "Final brief"];
const stateIcons = [
  "check-circle-2",
  "circle-help",
  "alert-circle",
  "minus-circle",
];
const open = () => questions(items).filter((it) => !linked(d, it));
const find = (id: number) => items.find((i) => i.id === id)!;
const output = () => brief(title, source, items, d, notes);
function modal(
  t: string,
  body: string,
  label = "Done",
  fn = () => {},
  danger = false,
) {
  callback = fn;
  dialog.innerHTML = `<div class="row"><h2 id="dt">${t}</h2>${btn("close", '<span class="sr">Close</span>', "x", "ghost")}</div>${body}<div class="end">${label === "Done" || label === "Stop" ? "" : btn("close", "Cancel", "", "ghost")}${btn("accept", label, "", danger ? "red" : "primary")}</div>`;
  if (!dialog.open) dialog.showModal();
  paint();
}
function help() {
  modal(
    "How BriefReady works",
    `<ol class="guide"><li><b>Start with one message.</b> Remove private details or try a sample. English phrase rules suggest findings locally. On the hosted site, Generate drafts uses an on-device language model with your consent. Find more questions uses an optional local model to look for additional decisions.</li><li><b>Check the source.</b> Select a quote to see its context. Mark missed text and add a finding. Only approve work the source supports.</li><li><b>Resolve a decision.</b> Copy questions to your client. Compare two readings of one open item, then record the reply, rule and acceptance test.</li><li><b>Export the brief.</b> Approved work enters the checklist. Unresolved items stay separate. Editing a reply resets its approval.</li></ol><p>Drafts live in this tab only. Download before leaving. A text export is for reference and cannot restore a session.</p>`,
  );
}
function draw(p = page, top = false) {
  page = p;
  $("header").innerHTML =
    `<div class="shell row"><div class="brand">${logo}BriefReady</div><div class="actions">${btn("help", "How it works", "circle-help", "ghost help")}${btn("reset", "New review", "plus", "outline")}</div></div>`;
  main.innerHTML = `<div class="shell"><nav aria-label="Review steps">${viewNames.map((t, i) => `<button data-action="page:${i}" ${page === i ? 'aria-current="step"' : ""} ${!started && i ? "disabled" : ""}><span>${i + 1}</span>${t}</button>`).join("<div></div>")}</nav>${[request, review, ledger, finalView][p]()}</div>`;
  paint();
  if (top) {
    window.scrollTo(0, 0);
    $("h1").tabIndex = -1;
    $("h1").focus({ preventScroll: true });
  }
}
function request() {
  return `<section class="intro"><div><h1>Review a client request</h1><p>Turn a rough message into a clear brief, deliverables and client questions.</p></div>${illustration}</section>
 <div class="landing"><section class="paper editor"><div class="row"><label for="raw">Client request</label>${btn("paste", "Paste", "clipboard-paste", "small outline")}</div>
 <textarea id="raw" aria-describedby="count" placeholder="Paste a client email, chat or project description here…" maxlength="10000" spellcheck="false">${e(raw)}</textarea>
 <div class="row count"><span id="count">${raw.length.toLocaleString("en-US")} / 10,000 characters</span>${btn("clear", "Clear", "x", "ghost small", "", !raw)}</div>
 <div class="row bottom">${btn("manual", "Manual review", "file-pen-line", "ghost", "", !raw.trim())}${btn("analyse", started && raw === source ? "Back to review" : "Review request", "", "primary", "arrow-right", !raw.trim())}</div></section>
 <aside class="samples"><h2>Try an example</h2><p>Load a sample request to explore the workflow.</p>${examples.map(([t, sub], i) => btn("sample:" + i, `<span class="tile t${i}">${ic(["vote", "store", "camera", "calendar-days"][i])}</span><span><b>${t}</b><small>${sub}</small></span>`, "", "sample", "chevron-right")).join("")}</aside></div>
 <div class="privacy">${ic("lock-keyhole")}<span>Your request stays in this tab. ${location.protocol === "file:" ? "Use the hosted app for optional AI drafts." : "Choose Review request to start, then Generate drafts for optional on-device AI."}</span></div>`;
}
function heading(t: string, sub: string, actions = "") {
  return `<div class="row heading"><div><h1>${t}</h1><p>${sub}</p></div><div class="actions">${actions}</div></div>`;
}
function badge(st: State) {
  return `<span class="badge ${st}">${ic(stateIcons[states.indexOf(st)])}${st}</span>`;
}
function original() {
  const it = find(active);
  if (!it || !valid(it, source)) return e(source);
  return (
    e(source.slice(0, it.start)) +
    "<mark>" +
    e(it.quote) +
    "</mark>" +
    e(source.slice(it.start + it.quote.length))
  );
}
function card(i: Item) {
  const ok = i.approved || linked(d, i);
  return `<article id="card${i.id}" class="finding ${i.id === active ? "selected" : ""}"><div class="row"><div class="kind">${badge(i.state)}${i.state === "Confirmed" ? `<small>${i.category === "Owner" ? "Responsibility" : i.category === "Deadline" ? "Date" : e(i.category)}</small>` : ""}</div><div class="actions">${ok ? '<small class="ok">Approved</small>' : ""}${btn("edit:" + i.id, "Edit", "pen-line", "ghost small")}</div></div>
 ${i.disputed ? "<small>Conflicting wording. Withheld from exclusions.</small>" : ""}<h3>${e(i.text)}</h3>${i.generated ? "<small>AI draft · Check the wording</small>" : ""}${i.category === "checkPrompt" ? "<small>Selected from request-based prompts</small>" : ""}${i.category === "semantic" ? "<small>Selected from local AI suggestions</small>" : ""}${i.quote ? btn("quote:" + i.id, e(i.quote), "quote", "quote") : "<small>No source phrase</small>"}
 ${i.question ? `<p>${e(i.question)}</p>` : ""}
 ${i.state === "Excluded" ? "" : `<div class="end">${i.state === "Confirmed" ? btn("approve:" + i.id, ok ? "Undo approval" : "Approve", ok ? "undo-2" : "check", ok ? "ghost small" : "outline small") : btn("resolve:" + i.id, d.id === i.id ? "Open decision" : "Compare readings", "git-branch", "outline small")}</div>`}</article>`;
}
function review() {
  const qs = open();
  const checks = scopeChecks(source, items);
  const scoping = checks.length
    ? `<section class="paper pad"><h2>Other details to check</h2><p>Add a question only if you still need the answer.</p>${checks.map((c, n) => `<div class="quick"><span>${e(c.question)}</span>${btn("scope:" + n, "Add", "plus", "small outline")}</div>`).join("")}</section>`
    : "";
  const passages = uncovered(source, items).map((g, index) => ({
    ...g,
    index,
  }));
  const context = passages.filter((g) => contextOnly(g.quote));
  const missing = passages.filter((g) => !contextOnly(g.quote));
  const approved = items.filter((i) => i.approved || linked(d, i)).length;
  const progress = `<div class="progress" aria-label="Findings summary">${states.map((st) => `<button data-action="show:${st}" aria-pressed="${filter === st}" class="badge ${st}">${ic(stateIcons[states.indexOf(st)])}${items.filter((i) => i.state === st).length} ${st}</button>`).join("")}${qs.length ? btn("jumpQuestions", qs.length + " client question" + (qs.length === 1 ? "" : "s"), "arrow-down", "outline small") : ""}<span>${approved} approved for export</span></div>`;
  const unmarked =
    (context.length
      ? `<section class="unmarked"><h3>Context</h3>${context.map((g) => btn("gap:" + g.index, e(g.quote), "plus", "quote")).join("")}</section>`
      : "") +
    (missing.length
      ? `<details class="unmarked" open><summary>Needs review - ${missing.length} unmarked passage${missing.length === 1 ? "" : "s"} to check</summary><p>These words have no linked finding. Choose a passage to add one if needed.</p>${missing

          .map((g) => btn("gap:" + g.index, e(g.quote), "plus", "quote"))
          .join("")}</details>`
      : "");
  return (
    heading(
      "Review findings",
      "Check each phrase against the source before approving.",
      btn("page:3", "Preview brief", "file-text", "outline") +
        btn("page:2", "Decision ledger", "", "primary", "arrow-right"),
    ) +
    (mixedLanguage(source)
      ? '<div class="hint" role="alert">Mixed language detected. English rules may miss or misread details. Check each quote, edit findings or switch to manual review.</div>'
      : "") +
    progress +
    (location.protocol === "file:"
      ? ""
      : `<div class="localAI"><div><strong>On-device AI review</strong><small>Generate questions and extract tasks from the full request, or look for related examples.</small></div><div class="actions wrap">${btn("generate:review", "Generate drafts", "lightbulb", "primary small")}${btn("ai", "Find more questions", "", "outline small")}</div></div>`) +
    `<div class="workspace reviewing"><div class="side"><section class="paper pad sourcebox"><div class="row"><h2>Original request</h2>${btn("page:0", "Edit", "pen-line", "small ghost")}</div>
 <div id="source" tabindex="0">${original()}</div>${unmarked}<small>Select text to link it to a new finding.</small>${btn("add", "Add finding", "plus", "outline full")}</section>
 <section class="paper pad askbox"><div class="row"><h2>Client questions</h2>${btn("copyQ", "Copy", "copy", "small ghost", "", !qs.length)}</div><ol class="questions">${qs.map((i, j) => `<li>${e(i.question)}<div class="actions">${btn("resolve:" + i.id, "Record reply", "", "small ghost")}${j ? btn("up:" + i.id, "Move up", "arrow-up", "small ghost") : ""}</div></li>`).join("") || "<p>No open questions detected. Check the main steps and edge cases. Use Add finding to record anything missing.</p>"}</ol></section>${scoping}</div>
 <section class="results"><div class="row"><h2>Findings (${items.length})</h2><select id="filter" aria-label="Filter findings">${["All", ...states].map((f) => `<option ${filter === f ? "selected" : ""} value="${f}">${f === "All" ? "All findings" : f + " (" + items.filter((i) => i.state === f).length + ")"}</option>`).join("")}</select></div>
 ${
   items
     .filter((i) => filter === "All" || filter === i.state)
     .map(card)
     .join("") ||
   '<p class="paper pad">No findings here. Highlight a phrase in the original request and choose Add finding.</p>'
 }</section></div>`
  );
}
function field(
  label: string,
  key: string,
  val: string,
  placeholder = "",
  multi = false,
) {
  const attrs = `data-field="${key}" placeholder="${placeholder}"`;
  return `<label>${label}${multi ? `<textarea ${attrs}>${e(val)}</textarea>` : `<input ${attrs} value="${e(val)}">`}</label>`;
}
function score() {
  return d.cells.filter(
    ([a, b]) =>
      a.trim() && b.trim() && a.trim().toLowerCase() !== b.trim().toLowerCase(),
  ).length;
}
function ledger() {
  const choices = questions(items);
  const head = heading(
    "Decision ledger",
    "Compare one open question, then record what the client confirmed.",
    btn("page:1", "Review", "arrow-left", "outline") +
      btn("page:3", "Final brief", "", "primary", "arrow-right"),
  );
  if (!choices.length)
    return (
      head +
      `<div class="paper pad"><h2>No open decision</h2><p>Mark an item Unclear or Missing to compare possible answers.</p>${btn("page:1", "Review findings", "arrow-left", "outline")}</div>`
    );
  if (!find(d.id)) d = empty(choices[0].id);
  const item = find(d.id);
  const hint = suggestion(item);
  const fill = hint
    ? btn("compare", "Try two examples", "lightbulb", "outline small")
    : "";

  return (
    head +
    `<section class="paper pad"><div class="row wrap"><label for="decision">Client question</label><span class="badge Unclear">One active decision</span></div>
 <select id="decision">${choices.map((i) => `<option value="${i.id}" ${i.id === d.id ? "selected" : ""}>${e(i.question)}</option>`).join("")}</select><p>${item.quote ? "Source: “" + e(item.quote) + "”" : "Missing decision - no source phrase"}</p></section>
 <div class="two"><section class="paper pad"><div class="row wrap"><h2>Compare readings</h2><span id="score">${score()} / 3 differ</span></div><p>Explore two possibilities before asking the client. These notes never enter the export.</p><div class="actions wrap">${fill}${location.protocol === "file:" ? "" : btn("generate:compare", "Draft two readings", "lightbulb", "outline small")}</div>
 <div class="pair">${d.options.map((v, j) => field("Reading " + (j ? "B" : "A"), "options:" + j, v, "Possible answer")).join("")}</div>
 ${d.cells.map((row, i) => `<h3>${["User action", "Stored data", "Outside dependency"][i]}</h3><div class="pair">${row.map((v, j) => field("Reading " + (j ? "B" : "A"), "cells:" + i + ":" + j, v, "Describe impact")).join("")}</div>`).join("")}
 <p>Each row with two different entries adds one point. Use your judgement to reorder the questions.</p>${btn("first", "Move question to top", "arrow-up", "outline")}</section>
 <section class="paper pad form"><h2>Record the decision</h2>
 ${field("Client reply", "answer", d.answer, "Paste the exact answer", true)}
 ${location.protocol === "file:" ? "" : btn("generate:test", "Draft test from reply", "lightbulb", "outline small")}
 ${field("Agreed requirement", "rule", d.rule, "What must the build do?", true)}
 <h2>Acceptance tests</h2>${hint ? `<div class="hint">${ic("lightbulb")}<span>${e(hint.check)}</span></div>` : ""}${d.tests.map(([a, b], j) => `<div class="test"><div class="row"><b>Test ${j + 1}</b>${j ? btn("rmtest:" + j, "Remove", "x", "ghost small") : ""}</div>${field("When", "tests:" + j + ":0", a, "Action or condition")}${field("Expected result", "tests:" + j + ":1", b, "Observable outcome")}</div>`).join("")}
 ${btn("test", "Add test", "plus", "ghost")}<div class="approval">${decisionStatus()}</div></section></div>`
  );
}
function decisionStatus() {
  return d.approved
    ? btn("unapprove", "Approved - reopen", "check-check", "outline full") +
        btn("page:3", "View in final brief", "arrow-right", "primary full")
    : btn("sign", "Approve decision and tests", "check", "primary full");
}
function finalView() {
  const stated = items.filter((i) => i.state === "Confirmed");
  const checks = stated
    .map(
      (i) =>
        `<div class="quick"><label><input type="checkbox" data-approval="${i.id}" ${i.approved ? "checked" : ""}><span>${e(i.text)}<small>${e(i.quote)}</small></span></label>${btn("edit:" + i.id, "Edit", "pen-line", "ghost small")}</div>`,
    )
    .join("");
  const count = stated.filter((i) => i.approved).length;
  const reviewList = `<section class="paper pad"><div class="row wrap"><h2>Review for export</h2><small id="approvedCount">${count} / ${stated.length} approved</small></div><p>Tick each source-backed item you approve. Unchecked items stay open.</p>${checks || "<p>No confirmed items yet.</p>"}${d.approved ? `<div class="hint">${ic("check-circle-2")}<span>Approved decision: ${e(d.rule)}</span></div>` : ""}${btn("page:1", "Edit findings", "file-pen-line", "outline full")}${btn("page:2", "Edit decision", "git-branch", "ghost full")}</section>`;

  return (
    heading(
      "Final brief",
      "Check the approved work and open questions before sharing.",
      btn("copy", "Copy brief", "copy", "outline") +
        btn("download", "Download .txt", "download", "primary"),
    ) +
    `<div class="workspace"><div class="side"><section class="paper pad form"><h2>Brief details</h2>${field("Project name", "title", title)}${field("Overview / notes", "notes", notes, "Add context for your client", true)}</section>${reviewList}<p>Save a copy before closing this tab. Drafts are held in memory.</p></div><section class="paper pad"><div class="row"><h2>Internal brief</h2>${btn("print", "Print / PDF", "file-text", "outline small")}</div><details class="unmarked"><summary>Client message · up to 5 priority questions</summary><div id="message">${e(clientMessage(items, d))}</div>${btn("copyMessage", "Copy client message", "copy", "outline small")}</details><pre id="preview">${e(output())}</pre></section></div>`
  );
}

type Match = { title: string; question: string; score: number };
let model: Worker | undefined;
function stopModel() {
  model?.terminate();
  model = undefined;
}
function aiReview() {
  if (location.protocol === "file:") {
    modal(
      "AI suggestions need the hosted app",
      '<p>The offline copy runs the standard review. To use the optional local AI model, open <a href="https://pratyaksha-prasad.github.io/BriefReady/" target="_blank" rel="noopener">BriefReady online</a> and paste the request there. Your draft will stay in this tab.</p>',
    );
    return;
  }
  const candidates = items.filter(
    (i) =>
      i.state === "Confirmed" &&
      i.category === "Deliverable" &&
      valid(i, source),
  );
  const input =
    Array.from(new Set(candidates.map((i) => i.quote)))
      .filter(
        (s, _, all) => !all.some((other) => other !== s && other.includes(s)),
      )
      .join(". ") || source;
  modal(
    "Find more questions",
    `<p>MiniLM looks for related examples. BriefReady also creates follow-up questions from the actions in your request. It can miss details or suggest irrelevant topics.</p><p>Runs on this device. ${model ? "The model is ready." : "First use downloads about 35 MB from this site."} No API key is needed. Your request stays in this tab.</p>`,
    "Run local AI",
    () => {
      modal(
        "Checking for missing decisions",
        '<p role="status" id="aiStatus">Loading the local model…</p>',
        "Stop",
        stopModel,
      );
      let pending = true;
      const cleanup = () => {
        pending = false;
        clearTimeout(timeout);
        dialog.removeEventListener("close", cancel);
      };
      function cancel() {
        if (pending && !dialog.open) {
          cleanup();
          stopModel();
        }
      }
      const fail = () => {
        if (!pending) return;
        cleanup();
        stopModel();
        if (dialog.open)
          modal(
            "AI suggestions unavailable",
            "<p>The model could not load or run. Try again with a stable connection and a recent browser. Your review and approvals are unchanged.</p>",
          );
      };
      const timeout = window.setTimeout(fail, 180000);
      dialog.addEventListener("close", cancel);
      try {
        model ??= new Worker(new URL("./ai/worker.js", document.baseURI), {
          type: "module",
        });
        model.onerror = fail;
        model.onmessage = ({ data }) => {
          if (!pending || !dialog.open) return;
          if (data.failed) return fail();
          if (data.status) {
            $("#aiStatus").textContent = data.status;
            return;
          }
          cleanup();
          if (model) {
            model.onmessage = null;
            model.onerror = null;
          }
          const matches: Match[] = [
            ...data.results.filter((r: Match) => relevantTopic(r.title, input)),
            ...followUps(items),
          ]
            .map((r) => ({ ...r, question: conciseQuestion(r.question) }))
            .filter(
              (r: Match) =>
                !echoesQuestion(source, r.question) &&
                !items.some(
                  (i) => i.question === r.question || i.text === r.title,
                ),
            );
          matches.splice(4);
          if (!matches.length) {
            modal(
              "No additional matches",
              "<p>The model found no new close matches in the question library. Check who can take each action, what can fail and how success will be measured.</p>",
            );
            return;
          }
          modal(
            "Suggested client questions",
            `<p>Select only relevant questions. They will appear under Missing for you to edit. Nothing is approved automatically.</p>${matches.map((m, n) => `<div class="quick"><label><input type="checkbox" data-match="${n}"><span>${e(m.title)}<small>${m.score < 0 ? "From the request" : "AI library match"}</small><small>${e(m.question)}</small></span></label></div>`).join("")}`,
            "Add selected",
            () => {
              const chosen = matches.filter(
                (_, n) => $<HTMLInputElement>(`[data-match="${n}"]`).checked,
              );
              if (!chosen.length) return;
              for (const m of chosen)
                items.push({
                  id: ++serial,
                  state: "Missing",
                  text: m.title,
                  question: m.question,
                  quote: "",
                  start: -1,
                  category: m.score < 0 ? "checkPrompt" : "semantic",
                  rank: Math.max(3, ...items.map((i) => i.rank)) + 1,
                  approved: false,
                });
              filter = "Missing";
              active = serial;
              draw();
              $("#card" + serial)?.scrollIntoView({ block: "center" });
              toast("Added to Missing. Edit each question before sharing.");
            },
          );
          const submit = $<HTMLButtonElement>('dialog [data-action="accept"]');
          submit.disabled = true;
          dialog.querySelectorAll("input").forEach(
            (box) =>
              (box.onchange = () => {
                submit.disabled = !dialog.querySelector("input:checked");
              }),
          );
        };
        model.postMessage(input);
      } catch {
        fail();
      }
    },
  );
}

let generationEngine: "native" | "qwen" | undefined;
let genCheck = 0;
function requestDraft(job: Job) {
  if (
    job !== "review" &&
    (!find(d.id) || (job === "test" && !d.answer.trim()))
  ) {
    toast("Enter the client’s reply first.");
    return;
  }
  const content: Record<string, string> =
    job === "review"
      ? { request: source }
      : {
          question: find(d.id).question,
          context: find(d.id).quote || source.slice(0, 600),
        };
  if (job === "test") {
    delete content.context;
    content.reply = d.answer;
  }
  const generation = ++genCheck;
  modal("On-device drafting", "<p>Checking available local models…</p>");
  Promise.all([readyNative(), hasWeights()]).then(([native, cached]) => {
    if (
      generation !== genCheck ||
      !dialog.open ||
      $("#dt").textContent !== "On-device drafting"
    )
      return;
    const useNative = native && generationEngine !== "qwen";
    if (!useNative && JSON.stringify(content).length > 4400) {
      modal(
        "Request too long for the local model",
        "<p>Keep this review or use a shorter request of up to 4,000 characters for generation. Nothing was sent or changed.</p>",
      );
      return;
    }
    const info = useNative
      ? "This browser has a built-in language model ready."
      : warm()
        ? "Qwen is loaded in this tab."
        : cached
          ? "Qwen is cached on this device."
          : "First use downloads Qwen3 0.6B (397 MB) from Hugging Face and a 10 MB runtime from this site. Allow several minutes and keep this tab open. The browser can cache model files.";
    const detail =
      job === "review"
        ? "Review new questions and exact excerpts before adding them. A draft can take a few minutes."
        : job === "compare"
          ? "Review two hypothetical readings before replacing the current comparison."
          : "The model suggests a test condition. Your reply supplies the rule and expected result.";
    modal(
      "Generate on this device",
      `<p>${info}</p><p>${detail} Your text stays in the browser. The model can misunderstand a request.</p>`,
      useNative || warm() || cached ? "Generate" : "Download and generate",
      () => {
        const controller = new AbortController();
        const stop = () => {
          controller.abort();
          if (!useNative) void releaseGenerator();
        };
        modal(
          "Working on this device",
          '<p id="genStatus" role="status">Preparing the model…</p><progress aria-label="Draft progress" max="100"></progress><p>Your review stays available. Generating a draft may take several minutes. You can stop at any time.</p>',
          "Stop",
          stop,
        );
        const progress = $("#genStatus");
        const cancel = () => {
          if (!dialog.open && progress.isConnected) stop();
        };
        dialog.addEventListener("close", cancel);
        const timer = window.setTimeout(() => {
          if (dialog.open && progress.isConnected) {
            stop();
            modal(
              "Generation timed out",
              "<p>Your review is unchanged. You can retry or continue with the existing findings.</p>",
            );
          }
        }, 900000);
        runGenerator(job, content, useNative, controller.signal, (msg) => {
          progress.textContent = msg;
          const bar = progress.nextElementSibling;
          const percent = msg.match(/(\d+)%/);
          if (percent) bar?.setAttribute("value", percent[1]);
          else bar?.removeAttribute("value");
        })
          .then((result) => {
            if (
              !dialog.open ||
              !progress.isConnected ||
              controller.signal.aborted
            )
              return;
            generationEngine = useNative ? "native" : "qwen";
            reviewDraft(job, result, useNative ? "Browser AI" : "Qwen3 0.6B");
          })
          .catch(() => {
            if (
              !dialog.open ||
              !progress.isConnected ||
              controller.signal.aborted
            )
              return;
            if (useNative) generationEngine = "qwen";
            modal(
              "Couldn’t generate a draft",
              useNative
                ? "<p>The built-in model could not complete the request. Retry to try Qwen locally. Your work is unchanged.</p>"
                : "<p>Check your connection, browser storage and available memory. The local model may also have returned an unreadable draft. Your review remains available. Try a shorter request or use Find more questions.</p>",
              "Retry",
              () => requestDraft(job),
            );
          })
          .finally(() => {
            clearTimeout(timer);
            dialog.removeEventListener("close", cancel);
          });
      },
    );
  });
}
function reviewDraft(job: Job, result: any, engine: string) {
  const none = () =>
    modal(
      "No usable draft",
      "<p>The local model returned no new suggestions that passed the checks. Your work is unchanged. You can edit the review or use Find more questions.</p>",
    );
  if (job === "review") {
    const rows = reviewSuggestions(result, source, items);
    if (!rows.length) return none();
    modal(
      "Review AI suggestions",
      `<p>${engine} · Check each suggestion for duplicates and unsupported assumptions. Tasks still require separate approval.</p>${rows.map((row, j) => `<div class="quick"><label><input type="checkbox" data-generated="${j}"><span>${row.quote ? "Task from request" : "Client question"}<small>${e(row.question || row.text)}</small></span></label></div>`).join("")}`,
      "Add selected",
      () => {
        const chosen = rows.filter(
          (_, i) => $<HTMLInputElement>(`[data-generated="${i}"]`).checked,
        );
        if (!chosen.length) return;
        for (const it of chosen) it.id = ++serial;
        items.unshift(...chosen);
        filter = "All";
        active = chosen[0].id;
        draw();
        $("#card" + active)?.scrollIntoView({ block: "center" });
        toast("Added for review. No approvals changed.");
      },
    );
    const submit = $<HTMLButtonElement>('dialog [data-action="accept"]');
    submit.disabled = true;
    dialog.querySelectorAll("input").forEach(
      (box) =>
        (box.onchange = () => {
          submit.disabled = !dialog.querySelector("input:checked");
        }),
    );
  } else if (job === "compare") {
    const cols = [result?.first, result?.second];
    const row = (key: string) => cols.map((c) => clean(c?.[key], 180));
    const names = row("reading"),
      cells = ["action", "data", "dependency"].map(row);
    if (![...names, ...cells.flat()].every(Boolean)) return none();
    if (!distinctReadings(names, cells)) {
      modal(
        "The options were too similar",
        "<p>The model did not identify different build choices. Your comparison is unchanged. Enter two readings manually or try a more specific client question.</p>",
      );
      return;
    }
    modal(
      "Two possible readings",
      `<p>${engine} · These examples are hypothetical. Applying them resets decision approval.</p>${names.map((name, i) => `<h3>${e(name)}</h3><p>Action — ${e(cells[0][i])}<br>Stored data — ${e(cells[1][i])}<br>Dependency — ${e(cells[2][i])}</p>`).join("")}`,
      "Replace comparison",
      () => {
        d.options = names;
        d.cells = cells;
        d.approved = false;
        draw();
      },
    );
  } else {
    const draft = anchoredTest(d.answer, result?.when);
    if (!draft) return none();
    const { rule, when, expected } = draft;
    modal(
      "Check against the reply",
      `<p>Rule from the client reply — ${e(rule)}</p><p>${engine} suggested this condition. Check it against the client’s wording.</p><p>When ${e(when)}<br>Expected result — ${e(expected)}</p><p>This replaces the current rule and all test rows and resets approval.</p>`,
      "Use this draft",
      () => {
        d.rule = rule;
        d.tests = [[when, expected]];
        d.approved = false;
        draw();
        $('[data-field="rule"]').focus();
      },
    );
  }
}

function reset() {
  stopModel();
  void releaseGenerator();
  source = raw = notes = "";
  title = "Project brief";
  items = [];
  started = false;
  active = 0;
  filter = "All";
  d = empty();
  draw(0, true);
}
function load(manual: boolean) {
  if (!raw.trim()) return;
  if (started && source === raw && !manual) return draw(1, true);
  const run = () => {
    if (started) {
      title = "Project brief";
      notes = "";
    }
    source = raw;
    items = manual ? [] : analyse(raw);
    serial = items.length;
    active = 0;
    filter = "All";
    d = empty();
    started = true;
    draw(1, true);
  };
  if (started)
    modal(
      "Replace this review?",
      "<p>The new review will clear the existing findings, approvals and ledger. Download the current brief first if you need a copy.</p>",
      "Replace review",
      run,
      true,
    );
  else run();
}
function choose(id: number) {
  const run = () => {
    if (d.id !== id) d = empty(id);
    draw(2, true);
  };
  if (
    id !== d.id &&
    (d.answer ||
      d.rule ||
      d.options.some(Boolean) ||
      d.cells.flat().some(Boolean) ||
      d.tests.flat().some(Boolean))
  ) {
    if (page === 2) $<HTMLSelectElement>("#decision").value = String(d.id);
    modal(
      "Replace active decision?",
      "<p>Only one decision can be stored in this version. Switching will discard its comparison, answer and tests and reopen the previous question.</p>",
      "Switch decision",
      run,
      true,
    );
  } else run();
}
function edit(id: number, gap?: { start: number; quote: string }) {
  const old = find(id),
    sel = window.getSelection();
  let selected = "",
    offset = -1;
  if (
    !old &&
    sel &&
    sel.rangeCount &&
    $("#source").contains(sel.getRangeAt(0).commonAncestorContainer)
  ) {
    const r = sel.getRangeAt(0),
      before = r.cloneRange();
    before.selectNodeContents($("#source"));
    before.setEnd(r.startContainer, r.startOffset);
    selected = r.toString();
    offset = before.toString().length;
  }
  if (gap) {
    selected = gap.quote;
    offset = gap.start;
  }
  const st = old?.state || (selected ? "Confirmed" : "Missing");
  modal(
    old ? "Edit finding" : "Add finding",
    `<div class="form"><label>Classification<select id="state">${states.map((k) => `<option ${k === st ? "selected" : ""}>${k}</option>`).join("")}</select></label>
 <label id="kindWrap">Export section<select id="kind">${["Deliverable", "Owner", "Deadline", "Budget", "Timeline"].map((k) => `<option value="${k}" ${old?.category === k ? "selected" : ""}>${k === "Owner" ? "Responsibility" : k}</option>`).join("")}</select></label>
 ${field("Description", "desc", old?.text ?? selected, "Describe this item", true)}
 ${field("Exact source phrase", "phrase", old?.quote ?? selected, "Copy the exact words from the request", true)}
 <label id="occ" hidden>Occurrence<select id="position"></select></label>
 <div id="questionWrap">${field("Client question", "ask", old?.question || "", "What needs clarification?")}</div>
 <small>Edits reset approval. Changing a linked finding clears its decision and tests.</small><div role="alert" id="err"></div></div>
 ${old ? btn("remove:" + id, "Remove finding", "trash-2", "ghost danger") : ""}`,
    "Save finding",
    () => {
      const state = $<HTMLSelectElement>("#state").value as State,
        text = val("desc").trim(),
        quote = state === "Missing" ? "" : val("phrase"),
        start = quote
          ? Number($<HTMLSelectElement>("#position").value || "-1")
          : -1;
      const question = ["Unclear", "Missing"].includes(state)
        ? val("ask").trim()
        : "";
      const error =
        question && echoesQuestion(source, question)
          ? "Ask a follow-up instead of repeating the client’s question."
          : !text
            ? "Enter a description."
            : state !== "Missing" && (!quote.trim() || start < 0)
              ? "Use an exact phrase from the original request."
              : (state === "Unclear" || state === "Missing") && !question
                ? "Enter a question for the client."
                : "";
      if (error) {
        $("#err").textContent = error;
        return;
      }
      const it: Item = {
        id: id || ++serial,
        text,
        state,
        question: conciseQuestion(question),
        quote,
        start,
        rank: old?.rank ?? 3,
        approved: false,
        category:
          state === "Confirmed"
            ? $<HTMLSelectElement>("#kind").value
            : old?.category || "manual",
        manual: true,
      };
      if (old) items[items.indexOf(old)] = it;
      else items.push(it);
      if (d.id === id) d = empty();
      filter = "All";
      active = it.id;
      dialog.close();
      draw();
      $("#card" + it.id)?.scrollIntoView({ block: "nearest" });
    },
  );
  function val(k: string) {
    return $<HTMLInputElement>('[data-field="' + k + '"]').value;
  }
  function refresh() {
    const q = val("phrase"),
      k = $<HTMLSelectElement>("#state").value;
    $('[data-field="phrase"]').parentElement!.hidden = k === "Missing";
    $("#kindWrap").hidden = k !== "Confirmed";
    $("#questionWrap").hidden = !["Unclear", "Missing"].includes(k);
    const matches: number[] = [];
    if (q.trim())
      for (let at = source.indexOf(q); at >= 0; at = source.indexOf(q, at + 1))
        matches.push(at);
    $("#position").innerHTML = matches
      .map(
        (v, j) =>
          `<option value="${v}" ${v === (old?.start ?? offset) ? "selected" : ""}>${j + 1} · …${e(source.slice(Math.max(0, v - 14), v + Math.min(q.length, 32) + 10))}…</option>`,
      )
      .join("");
    $("#occ").hidden = matches.length < 2 || k === "Missing";
  }
  $("#state").onchange = refresh;
  $('[data-field="phrase"]').oninput = refresh;
  refresh();
}
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied to clipboard");
  } catch {
    modal(
      "Copy manually",
      `<textarea readonly id="fallback">${e(text)}</textarea>`,
    );
    $<HTMLTextAreaElement>("#fallback").select();
  }
}
function updateRaw() {
  const b = $<HTMLTextAreaElement>("#raw");
  raw = b.value;
  $("#count").textContent =
    raw.length.toLocaleString("en-US") + " / 10,000 characters";
  for (const name of ["clear", "analyse", "manual"])
    $<HTMLButtonElement>('[data-action="' + name + '"]').disabled = !raw.trim();
  $('[data-action="analyse"]').firstChild!.nodeValue =
    started && raw === source ? "Back to review" : "Review request";
}
function setInput(v: string) {
  if (v.length > 10000)
    return toast("Please shorten this request to 10,000 characters.");
  $<HTMLTextAreaElement>("#raw").value = v;
  updateRaw();
  $("#raw").focus();
}
function invalidate() {
  if (d.approved) {
    d.approved = false;
    $(".approval").innerHTML = decisionStatus();
    paint();
    toast("Decision reopened. Review and approve again.");
  }
}
document.addEventListener("input", (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.id === "raw") {
    updateRaw();
    return;
  }
  if (!el.dataset.field || dialog.open) return;
  const [key, i, j] = el.dataset.field.split(":"),
    v = el.value;
  if (page === 3) {
    if (key === "title") title = v;
    else notes = v;
    $("#preview").textContent = output();
    return;
  }
  if (page !== 2) return;
  if (key === "options") d.options[+i] = v;
  else if (key === "answer" || key === "rule") d[key] = v;
  else if (key === "cells" || key === "tests") d[key][+i][+j] = v;
  invalidate();
  $("#score").textContent = score() + " / 3 differ";
});
document.addEventListener("change", (ev) => {
  const t = ev.target as HTMLSelectElement;
  if (t.dataset.approval) {
    const i = find(Number(t.dataset.approval));
    i.approved = valid(i, source) && (t as unknown as HTMLInputElement).checked;
    const all = items.filter((item) => item.state === "Confirmed");
    $("#approvedCount").textContent =
      all.filter((item) => item.approved).length +
      " / " +
      all.length +
      " approved";
    $("#preview").textContent = output();
  }
  if (t.id === "filter") {
    filter = t.value;
    draw();
  }
  if (t.id === "decision") choose(+t.value);
});
document.addEventListener("click", async (ev) => {
  const button = (ev.target as Element).closest<HTMLButtonElement>(
    "[data-action]",
  );
  if (!button || button.disabled) return;
  const [key, arg] = button.dataset.action!.split(":"),
    id = Number(arg) || 0,
    it = find(id);
  switch (key) {
    case "generate":
      requestDraft(arg as Job);
      break;
    case "ai":
      aiReview();
      break;
    case "print":
      window.print();
      break;
    case "jumpQuestions": {
      const target = $(".askbox h2");
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "center" });
      break;
    }
    case "gap":
      edit(0, uncovered(source, items)[id]);
      break;
    case "show":
      filter = filter === arg ? "All" : arg;
      draw();
      if (innerWidth <= 800) $(".results").scrollIntoView();
      break;
    case "compare": {
      const hint = suggestion(find(d.id));
      if (!hint) break;
      const apply = () => {
        d.options = hint.names;
        d.cells = hint.rows;
        d.approved = false;
        draw();
        toast("Illustrative comparison only. Check each assumption.");
      };
      if (d.options.some(Boolean) || d.cells.flat().some(Boolean) || d.approved)
        modal(
          "Replace comparison?",
          "<p>Example readings will replace the comparison and reset approval. The reply and tests stay in place.</p>",
          "Replace comparison",
          apply,
        );
      else apply();
      break;
    }
    case "help":
      help();
      break;
    case "reset":
      if (raw || started)
        modal(
          "Start a new review?",
          "<p>The current request, answers and edits will be cleared from this tab.</p>",
          "Start over",
          reset,
          true,
        );
      else $("#raw").focus();
      break;
    case "accept": {
      const fn = callback;
      if ($("#state") && dialog.open) {
        fn();
        break;
      }
      dialog.close();
      fn();
      break;
    }
    case "close":
      dialog.close();
      break;
    case "sample": {
      const run = () => setInput(examples[id][2]);
      if (raw.trim() && !examples.some((a) => a[2] === raw))
        modal(
          "Replace editor text?",
          "<p>The sample will replace the text in the input.</p>",
          "Load sample",
          run,
        );
      else run();
      break;
    }
    case "paste":
      try {
        const txt = await navigator.clipboard.readText();
        if (!txt.trim()) return toast("Clipboard is empty");
        if (raw.trim())
          modal(
            "Replace editor text?",
            "<p>Replace this text with your clipboard contents?</p>",
            "Paste",
            () => setInput(txt),
          );
        else setInput(txt);
      } catch {
        $("#raw").focus();
        toast("Use Ctrl+V or your device’s Paste command in the editor.");
      }
      break;
    case "clear":
      setInput("");
      break;
    case "manual":
    case "analyse":
      load(key === "manual");
      break;
    case "page":
      if (page === 0 && id && source !== raw)
        modal(
          "Return to the existing review?",
          "<p>Review the edited request with the main button instead to replace your current findings. Returning now discards the input changes.</p>",
          "Discard input changes",
          () => {
            raw = source;
            draw(id, true);
          },
        );
      else draw(id, true);
      break;
    case "edit":
    case "add":
      edit(id);
      break;
    case "remove":
      dialog.close();
      modal(
        "Remove finding?",
        "<p>This removes the finding and any linked decision from the brief.</p>",
        "Remove",
        () => {
          items = items.filter((i) => i.id !== id);
          if (d.id === id) d = empty();
          draw();
        },
        true,
      );
      break;
    case "approve":
      if (valid(it, source)) {
        it.approved = !it.approved;
        draw();
        $("#card" + id + " button[data-action^=approve]").focus({
          preventScroll: true,
        });
        toast(
          it.approved ? "Approved for export" : "Removed from approved work",
        );
      }
      break;
    case "quote":
      active = id;
      draw();
      $("#source mark")?.scrollIntoView({ block: "nearest" });
      break;
    case "resolve":
      choose(id);
      break;
    case "scope": {
      const check = scopeChecks(source, items)[id];
      if (check) {
        items.push({
          ...check,
          id: ++serial,
          state: "Missing",
          quote: "",
          start: -1,
          rank: 6,
          approved: false,
          manual: true,
        });
        draw();
        toast("Added to client questions");
      }
      break;
    }
    case "copyQ":
      await copy(
        open()
          .map((i, j) => String(j + 1) + ". " + i.question)
          .join("\n"),
      );
      break;
    case "first":
    case "up": {
      const all = open(),
        who = key === "first" ? find(d.id) : it;
      const pos = all.indexOf(who);
      if (pos < 0) {
        toast("Reopen the decision to rank this question.");
        break;
      }
      all.splice(pos, 1);
      all.splice(key === "first" ? 0 : Math.max(0, pos - 1), 0, who);
      all.forEach((i, j) => (i.rank = j));
      draw();
      toast("Question order updated");
      break;
    }
    case "test":
      invalidate();
      d.tests.push(["", ""]);
      draw();
      $('[data-field="tests:' + (d.tests.length - 1) + ':0"]').focus();
      break;
    case "rmtest":
      invalidate();
      d.tests.splice(id, 1);
      draw();
      break;
    case "sign":
      if (
        !d.answer.trim() ||
        !d.rule.trim() ||
        !d.tests.every((row) => row.every((s) => s.trim()))
      )
        return toast(
          "Complete the client reply, requirement and both fields in each test.",
        );
      d.approved = true;
      draw();
      toast("Decision approved for export");
      break;
    case "unapprove":
      invalidate();
      break;
    case "copyMessage":
      await copy(clientMessage(items, d));
      break;
    case "copy":
      await copy(output());
      break;
    case "download": {
      const u = URL.createObjectURL(
        new Blob([output()], { type: "text/plain;charset=utf-8" }),
      );
      const a = document.createElement("a");
      a.href = u;
      a.download = "BriefReady.txt";
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(u), 3000);
      break;
    }
  }
});
document.addEventListener("paste", (ev) => {
  if (
    ev.target === $("#raw") &&
    raw.length +
      (ev.clipboardData?.getData("text/plain") || "").length -
      ($<HTMLTextAreaElement>("#raw").selectionEnd -
        $<HTMLTextAreaElement>("#raw").selectionStart) >
      10000
  ) {
    ev.preventDefault();
    toast("This paste exceeds 10,000 characters. Split the request first.");
  }
});
window.addEventListener("beforeunload", (evt) => {
  if (started || raw.trim()) {
    evt.preventDefault();
    evt.returnValue = true;
  }
});
draw();
