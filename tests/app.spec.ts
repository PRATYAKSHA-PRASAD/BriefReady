import { test, expect, type Page } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
const home = pathToFileURL("dist/index.html").href;
const act = (p: Page, v: string) =>
  p.locator('[data-action="' + v + '"]').first();
const field = (p: Page, v: string) => p.locator('[data-field="' + v + '"]');
async function start(p: Page) {
  await act(p, "sample:0").click();
  await act(p, "analyse").click();
}
test.beforeEach(async ({ page: p }) => {
  await p.goto(home);
});
test("empty, custom request, filter, approval and download", async ({
  page: p,
}) => {
  await expect(act(p, "analyse")).toBeDisabled();
  await p
    .locator("#raw")
    .fill("We need a restaurant page. Add a menu. No checkout. Launch soon.");
  await act(p, "analyse").click();
  await p.locator("#filter").selectOption("Confirmed");
  await expect(p.locator("article")).toHaveCount(2);
  await act(p, "quote:1").click();
  await expect(p.locator("mark")).toHaveText("We need a restaurant page");
  await act(p, "approve:1").click();
  await act(p, "page:3").click();
  await field(p, "title").fill("Bistro");
  await expect(p.locator("pre")).toContainText("[ ] We need a restaurant page");
  const evt = p.waitForEvent("download");
  await act(p, "download").click();
  const dl = await evt;
  expect(readFileSync(await dl.path(), "utf8")).toBe(
    await p.locator("pre").textContent(),
  );
});
test("approve answer then edit invalidates", async ({ page: p }) => {
  await start(p);
  await act(p, "resolve:4").click();
  await field(p, "cells:0:0").fill("click");
  await field(p, "cells:0:1").fill("code");
  await expect(p.locator("#score")).toHaveText("1 / 3 differ");
  await field(p, "answer").fill("One per code");
  await field(p, "rule").fill("Check used codes");
  await field(p, "tests:0:0").fill("using code again");
  await field(p, "tests:0:1").fill("no new vote");
  await act(p, "sign").click();
  await act(p, "page:3").click();
  await expect(p.locator("pre")).toContainText("no new vote");
  await act(p, "page:2").click();
  await field(p, "answer").fill("Per viewer");
  await act(p, "page:3").click();
  await expect(p.locator("pre")).not.toContainText("no new vote");
  await expect(p.locator("pre")).not.toContainText("Check used codes");
});
test("manual repeated phrase, edit and delete", async ({ page: p }) => {
  await p.locator("#raw").fill("Schedule a call. Schedule a call.");
  await act(p, "manual").click();
  await act(p, "add").click();
  await p.locator("#state").selectOption("Confirmed");
  await field(p, "desc").fill("Call");
  await field(p, "phrase").fill("Schedule a call");
  await p.locator("#position").selectOption({ index: 1 });
  await act(p, "accept").click();
  await expect(p.locator("mark")).toHaveText("Schedule a call");
  await act(p, "approve:1").click();
  await act(p, "edit:1").click();
  await field(p, "desc").fill("Make a call");
  await act(p, "accept").click();
  await expect(act(p, "approve:1")).toHaveText("Approve");
  await act(p, "edit:1").click();
  await act(p, "remove:1").click();
  await act(p, "accept").click();
  await expect(p.locator("article")).toHaveCount(0);
});
test("malicious input is inert and no network", async ({ page: p }) => {
  const urls: string[] = [];
  p.on("request", (r) => urls.push(r.url()));
  await p
    .locator("#raw")
    .fill(
      'Build a page <img src="https://example.invalid/pic" onerror="alert(2)">.',
    );
  await act(p, "analyse").click();
  await expect(p.locator("img")).toHaveCount(0);
  await expect(p.locator("#source")).toContainText("<img");
  await act(p, "page:3").click();
  expect(urls).toEqual([]);
});
test("reset cancel and confirm, keyboard start", async ({ page: p }) => {
  await p.locator("#raw").fill("Add a map");
  await act(p, "analyse").press("Enter");
  await act(p, "reset").click();
  await act(p, "close").click();
  await expect(p.locator("#source")).toBeVisible();
  await act(p, "reset").click();
  await act(p, "accept").click();
  await expect(p.locator("#raw")).toHaveValue("");
});
test("copy questions and preview", async ({ page: p, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await start(p);
  await act(p, "copyQ").click();
  await expect
    .poll(() => p.evaluate(() => navigator.clipboard.readText()))
    .toContain("Two friends");
  await act(p, "page:3").click();
  await act(p, "copy").click();
  await expect
    .poll(() => p.evaluate(() => navigator.clipboard.readText()))
    .toContain("TO BE CONFIRMED");
});
test("switching a decision needs confirmation", async ({ page: p }) => {
  await start(p);
  await act(p, "page:2").click();
  await field(p, "answer").fill("Friday");
  await p.locator("#decision").selectOption({ index: 1 });
  await act(p, "close").click();
  await expect(field(p, "answer")).toHaveValue("Friday");
});
for (const width of [360, 390, 768, 1280])
  test("no overflow " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 820 });
    for (let i = 0; i < 4; i++) {
      if (i === 1) await start(p);
      else if (i > 1) await act(p, "page:" + i).click();
      await p.evaluate(() => document.fonts.ready);
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  });

test("original edit preserves review on cancel and clears stale items on replacement", async ({
  page: p,
}) => {
  await start(p);
  await act(p, "approve:1").click();
  await act(p, "page:0").click();
  await p.locator("#raw").fill("Create a profile.");
  await act(p, "analyse").click();
  await act(p, "close").click();
  await act(p, "analyse").click();
  await act(p, "accept").click();
  await act(p, "page:3").click();
  await expect(p.locator("pre")).not.toContainText("festival");
});
test("manual reorder and source validation", async ({ page: p }) => {
  await start(p);
  await act(p, "up:4").click();
  await expect(p.locator(".questions li").first()).toContainText("Two friends");
  await act(p, "edit:1").click();
  await field(p, "phrase").fill("an invented feature");
  await act(p, "accept").click();
  await expect(p.locator("#err")).toContainText("exact phrase");
});
test("pasted text cannot escape source, question or title", async ({
  page: p,
}) => {
  await start(p);
  await act(p, "page:3").click();
  await field(p, "title").fill("<img src=x>");
  await act(p, "page:1").click();
  await act(p, "page:3").click();
  await expect(p.locator("img")).toHaveCount(0);
});
test("choose a sample from keyboard and use the help dialog", async ({
  page: p,
}) => {
  await act(p, "help").press("Enter");
  await expect(p.locator("dialog")).toBeVisible();
  await p.keyboard.press("Escape");
  await act(p, "sample:1").press("Enter");
  await expect(p.locator("#raw")).toHaveValue(/online store/);
});
test("illustrative comparison cannot answer for the client", async ({
  page: p,
}) => {
  await start(p);
  await act(p, "resolve:4").click();
  await act(p, "compare").click();
  await expect(p.locator("#score")).toHaveText("3 / 3 differ");
  await expect(field(p, "answer")).toHaveValue("");
  await act(p, "page:3").click();
  await expect(p.locator("pre")).not.toContainText("Per ticket");
});
test("approve and edit directly from export", async ({ page: p }) => {
  await start(p);
  await act(p, "page:3").click();
  await p.locator("[data-approval]").first().check();
  await expect(p.locator("pre")).toContainText("[ ] Build a festival page");
  await act(p, "edit:1").click();
  await field(p, "desc").fill("Festival page");
  await act(p, "accept").click();
  await expect(p.locator("[data-approval]").first()).not.toBeChecked();
  await expect(p.locator("pre")).toContainText(
    "TO BE CONFIRMED\n- Festival page",
  );
  await p.emulateMedia({ media: "print" });
  await expect(p.locator("#preview")).toBeVisible();
  await expect(p.locator(".side")).toBeHidden();
});
test("unmarked passage can be reviewed without retyping", async ({
  page: p,
}) => {
  await p.locator("#raw").fill("Build a store. The sky is blue.");
  await act(p, "analyse").click();
  await act(p, "show:Confirmed").click();
  await expect(p.locator("#filter")).toHaveValue("Confirmed");
  await expect(p.locator(".unmarked summary")).toContainText("Needs review");
  await act(p, "gap:0").click();
  await expect(field(p, "phrase")).toHaveValue(/The sky is blue/);
});
test("find and review booking questions on a phone", async ({ page: p }) => {
  await p.setViewportSize({ width: 360, height: 740 });
  await p
    .locator("#raw")
    .fill(
      "Build a website to book flights in bulk and cabs for families, minimising costs.",
    );
  await act(p, "analyse").click();
  await act(p, "jumpQuestions").click();
  await expect(p.locator(".askbox h2")).toBeInViewport();
  await expect(p.locator(".questions li")).toHaveCount(5);
  await p.locator(".questions li").first().getByText("Record reply").click();
  await act(p, "compare").click();
  await expect(field(p, "options:0")).toHaveValue("Collect requests");
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).toContainText("group quote");
});

test("a gift registry stays open to interpretation until the reviewer decides", async ({
  page: p,
}) => {
  await p
    .locator("#raw")
    .fill(
      "Make an app for couples to upload a wishlist and guests can view the wishlist and contribute accordingly.",
    );
  await act(p, "analyse").click();
  await expect(p.locator(".questions li").first()).toContainText(
    "reserve a gift",
  );
  await expect(p.locator(".questions")).not.toContainText("file types");
  await act(p, "approve:2").click();
  await p.locator(".questions li").first().getByText("Record reply").click();
  await act(p, "compare").click();
  await expect(field(p, "options:0")).toHaveValue("Reserve a gift");
  await expect(field(p, "answer")).toHaveValue("");
  await act(p, "page:3").click();
  await expect(p.locator("pre")).toContainText(
    "[ ] Guests can view the wishlist",
  );
  await expect(p.locator("pre")).not.toContainText("[ ] Guests can contribute");
  await expect(p.locator("pre")).not.toContainText("Payment processing");
});

test("optional scope prompts and client copy stay separate from the internal brief", async ({
  page: p,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await p
    .locator("#raw")
    .fill("Build a portal. Blue triangles. Budget is $800.");
  await act(p, "analyse").click();
  await expect(p.locator(".unmarked")).toContainText("Blue triangles");
  await expect(p.locator("[data-action^='scope:']")).toHaveCount(3);
  await act(p, "scope:0").click();
  await expect(p.locator(".questions")).toContainText("delivery date");
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).toContainText("NEEDS REVIEW");
  await expect(p.locator("#preview")).toContainText("Blue triangles");
  await p.getByText("Client message", { exact: false }).first().click();
  await act(p, "copyMessage").click();
  const text = await p.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("delivery date");
  expect(text).not.toMatch(
    /Blue triangles|PROJECT DETAILS|NEEDS REVIEW|Budget is/,
  );
  await p.emulateMedia({ media: "print" });
  await expect(p.locator("#message")).toBeHidden();
});
test("a mixed request gets a visible warning and retains the source", async ({
  page: p,
}) => {
  const text =
    "Bhai ek website chahiye for my coaching class with fees and test results";
  await p.locator("#raw").fill(text);
  await act(p, "analyse").click();
  await expect(p.getByText(/Mixed language detected/)).toBeVisible();
  await expect(p.locator("#source")).toContainText(text);
});
test("privacy conflict cannot become an approved checklist item by default", async ({
  page: p,
}) => {
  await p
    .locator("#raw")
    .fill(
      "Do not store personal information. Save each visitor's email address.",
    );
  await act(p, "analyse").click();
  await expect(p.locator(".questions")).toContainText(
    "restriction on personal data",
  );
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).not.toContainText("[ ] Save");
  await expect(p.locator("#preview")).toContainText(
    "Do not store personal information",
  );
});
test("context and client questions remain separate from requested work", async ({
  page: p,
}) => {
  await p
    .locator("#raw")
    .fill(
      "The dashboard is slow. Can you do a logo? What happens if the upload fails?",
    );
  await act(p, "analyse").click();
  await expect(
    p.getByRole("heading", { name: "Context", exact: true }),
  ).toBeVisible();
  await expect(p.locator("article").first()).toContainText("Create a logo");
  await expect(p.locator(".questions")).not.toContainText("Can you do a logo?");
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).toContainText(
    "CONTEXT\n- The dashboard is slow",
  );
  await expect(p.locator("#message")).not.toContainText(
    "What happens if the upload fails?",
  );
  await expect(p.locator("#message")).toContainText("If the upload fails");
});
test("approve each role separately without approving the other two", async ({
  page: p,
}) => {
  await p
    .locator("#raw")
    .fill(
      "Receptionists confirm appointments, dentists write notes and patients get an SMS",
    );
  await act(p, "analyse").click();
  await act(p, "approve:2").click();
  await act(p, "page:3").click();
  await expect(p.locator("#preview")).toContainText("[ ] Dentists write notes");
  await expect(p.locator("#preview")).not.toContainText("[ ] Receptionists");
  await expect(p.locator("#preview")).not.toContainText("[ ] Patients");
});
