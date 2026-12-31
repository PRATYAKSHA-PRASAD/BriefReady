import { test, expect, type Page } from "@playwright/test";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
const server = createServer((req, res) => {
  const url = req.url || "";
  if (url === "/") {
    res.setHeader("Content-Type", "text/html");
    res.end(readFileSync("dist/index.html"));
    return;
  }
  if (!/^\/ai\/[\w.-]+$/.test(url) || !existsSync("docs" + url)) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    "Content-Type",
    url.endsWith("js")
      ? "text/javascript"
      : url.endsWith(".wasm")
        ? "application/wasm"
        : "application/octet-stream",
  );
  res.end(readFileSync("docs" + url));
});
let url: string;
test.beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address && typeof address !== "string")
    url = "http://127.0.0.1:" + address.port + "/";
});
test.afterAll(() => {
  server.close();
});
const act = (p: Page, k: string) =>
  p.locator('[data-action="' + k + '"]').first();
async function start(p: Page, s: string) {
  await p.goto(url);
  await p.locator("#raw").fill(s);
  await act(p, "analyse").click();
  await act(p, "ai").click();
}
test("on-device model runs only on consent, shares no request, and adds only a selected question", async ({
  page: p,
}) => {
  const urls: string[] = [];
  p.context().on("request", (req) => urls.push(req.method() + " " + req.url()));
  await start(
    p,
    "We need an app where farmers give away unsold vegetables to shelters.",
  );
  expect(urls).toEqual(["GET " + url]);
  await act(p, "accept").click();
  await expect(p.locator("dialog")).toContainText("Unclaimed donations", {
    timeout: 15000,
  });
  expect(
    urls.every(
      (u) =>
        u === "GET " + url ||
        (u.startsWith("GET " + url + "ai/") && /\/[\w.-]+$/.test(u)),
    ),
  ).toBe(true);
  expect(urls.some((u) => u.endsWith(".onnx"))).toBe(true);
  await expect(act(p, "accept")).toBeDisabled();
  await p.locator("[data-match]").first().check();
  await act(p, "accept").click();
  await expect(p.locator(".questions")).toContainText("unclaimed donations");
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).toContainText("unclaimed donations");
  await expect(p.locator("#preview")).not.toContainText(
    "[ ] Unclaimed donations",
  );
});
test("closing AI and a failed download preserve existing work", async ({
  page: p,
}) => {
  await start(p, "Build a housing app.");
  await act(p, "close").click();
  await act(p, "approve:1").click();
  await p.context().setOffline(true);
  await act(p, "ai").click();
  await act(p, "accept").click();
  await expect(p.locator("dialog")).toContainText("unavailable", {
    timeout: 8000,
  });
  await act(p, "accept").click();
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).toContainText("[ ] Build a housing app");
});
test("abstain when no topic fits", async ({ page: p }) => {
  await start(p, "Build a single FAQ page by 12 May. I will send the copy.");
  await act(p, "accept").click();
  await expect(p.locator("dialog")).toContainText("No additional matches", {
    timeout: 15000,
  });
});

test("unfamiliar operations get editable prompts with separate attribution", async ({
  page: p,
}) => {
  await start(
    p,
    "Build a tool that scans handwritten recipes and converts them to metric units.",
  );
  await act(p, "accept").click();
  const row = p
    .locator("dialog label")
    .filter({ hasText: "Acceptance example" });
  await expect(row).toContainText("Convert them to metric units", {
    timeout: 15000,
  });
  await expect(row).toContainText("From the request");
  await row.locator("input").check();
  await act(p, "accept").click();
  await expect(p.locator(".questions")).toContainText(
    "one example that should pass",
  );
});
test("size comparison gets model and request suggestions", async ({
  page: p,
}) => {
  await start(
    p,
    "Make a PWA that takes body measurements, compares them to a brand's size chart and tells a customer what size to order online.",
  );
  await act(p, "accept").click();
  await expect(p.locator("dialog")).toContainText(
    "Brand and product coverage",
    { timeout: 15000 },
  );
  await expect(p.locator("dialog")).toContainText("Fit preference");
});

async function simulateModel(p: Page, fail = false) {
  await p.addInitScript(
    ({ fail }) => {
      Object.defineProperty(window, "LanguageModel", {
        configurable: true,
        value: {
          availability: async () => "available",
          create: async () => ({
            destroy() {},
            prompt: async (input: string) => {
              if (fail) throw new Error("unavailable");
              if (input.includes("actual client reply"))
                return JSON.stringify({
                  rule: "Keep the earliest claim",
                  when: "A second person claims the same item",
                  expected: "The second claim is declined",
                });
              if (input.includes("two distinct possible answers"))
                return JSON.stringify({
                  first: {
                    reading: "Single claim",
                    action: "Claim",
                    data: "Owner",
                    dependency: "Lock",
                  },
                  second: {
                    reading: "Queue",
                    action: "Join",
                    data: "Queue",
                    dependency: "Availability",
                  },
                });
              return JSON.stringify({
                questions: [
                  {
                    topic: "Concurrent claims",
                    question: "Can two people claim the same item?",
                  },
                ],
                requirements: [
                  { quote: "list unwanted furniture", task: "List furniture" },
                  { quote: "process payments", task: "Take payments" },
                ],
              });
            },
          }),
        },
      });
    },
    { fail },
  );
}
test("simulated browser model keeps all generated steps subject to human approval", async ({
  page: p,
}) => {
  await simulateModel(p);
  await p.goto(url);
  await p
    .locator("#raw")
    .fill("Build a site for residents to list unwanted furniture.");
  await act(p, "analyse").click();
  await act(p, "generate:review").click();
  await expect(p.locator("dialog")).toContainText("built-in language model");
  await act(p, "accept").click();
  await expect(p.locator("[data-generated]")).toHaveCount(2);
  await expect(p.locator("dialog")).not.toContainText("Take payments");
  for (const box of await p.locator("[data-generated]").all())
    await box.check();
  await act(p, "accept").click();
  await p
    .locator("article")
    .filter({ hasText: "Concurrent claims" })
    .getByText("Compare readings")
    .click();
  await act(p, "generate:compare").click();
  await act(p, "accept").click();
  await expect(p.locator("dialog")).toContainText("Single claim");
  await act(p, "accept").click();
  await expect(p.locator('[data-field="answer"]')).toHaveValue("");
  await p.locator('[data-field="answer"]').fill("First claim wins");
  await act(p, "generate:test").click();
  await act(p, "accept").click();
  await expect(p.locator("dialog")).toContainText("First claim wins");
  await expect(p.locator("dialog")).not.toContainText(
    "Keep the earliest claim",
  );
  await act(p, "accept").click();
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).not.toContainText("First claim wins");
  await act(p, "page:2").click();
  await act(p, "sign").click();
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).toContainText("First claim wins");
  await act(p, "page:2").click();
  await p.locator('[data-field="answer"]').fill("Queue them instead");
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).not.toContainText("First claim wins");
});
test("browser generation failure preserves the review", async ({ page: p }) => {
  await simulateModel(p, true);
  await p.goto(url);
  await act(p, "sample:0").click();
  await act(p, "analyse").click();
  await act(p, "approve:1").click();
  await act(p, "generate:review").click();
  await act(p, "accept").click();
  await expect(p.locator("dialog")).toContainText("work is unchanged");
  await act(p, "close").click();
  await expect(act(p, "approve:1")).toContainText("Undo approval");
});
test("no model download before opt-in, failed download preserves existing work", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    Object.defineProperty(window, "LanguageModel", { value: undefined });
  });
  let downloads = 0;
  await p.route("https://huggingface.co/**", async (r) => {
    downloads++;
    await r.abort();
  });
  await p.goto(url);
  await act(p, "sample:0").click();
  await act(p, "analyse").click();
  await act(p, "generate:review").click();
  await expect(p.locator("dialog")).toContainText("397 MB");
  expect(downloads).toBe(0);
  await act(p, "accept").click();
  await expect(p.locator("dialog")).toContainText("review remains available");
  expect(downloads).toBe(1);
});
