// Opt-in check. Downloads the full 397 MB model in a clean browser. Only synthetic input.
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
const site = "https://pratyaksha-prasad.github.io/BriefReady/";
const expected = readFileSync("docs/index.html", "utf8").replaceAll("\r", "");
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 860 } });
  p.setDefaultTimeout(12000);
  const act = (k) =>
    p
      .locator('[data-action="' + k + '"]')
      .first()
      .click();
  let loaded = false;
  for (let i = 0; i < 30; i++) {
    const res = await p.goto(site + "?verify=" + Date.now(), {
      waitUntil: "domcontentloaded",
    });
    if (res.ok() && (await res.text()).replaceAll("\r", "") === expected) {
      loaded = true;
      break;
    }
    await p.waitForTimeout(4500);
  }
  assert.ok(loaded, "GitHub Pages build differs from docs/index.html");
  console.log(
    "Public HTML verified",
    p.url(),
    createHash("sha256").update(expected).digest("hex"),
    "Chrome",
    b.version(),
  );
  const repo = await p.request.get(
    "https://github.com/PRATYAKSHA-PRASAD/BriefReady",
  );
  assert.equal(repo.status(), 200);
  await p
    .locator("#raw")
    .fill(
      "Sellers list used books. Rent reminders on the 5th. Can you do a logo? The dashboard is slow. Under 40k, by end of March.",
    );
  await act("analyse");
  const body = await p.locator("main").innerText();
  assert.match(body, /Create a logo/);
  assert.match(body, /Context/);
  assert.match(body, /Budget/);
  assert.match(body, /Deadline/);
  assert.doesNotMatch(
    await p.locator(".questions").innerText(),
    /reservation|handover|can you do a logo/i,
  );
  console.log("Public repository and new review rules verified");
  if (process.argv.includes("--quick")) {
    console.log("Quick check only");
  } else {
    await act("page:0");
    await p
      .locator("#raw")
      .fill(
        "I need a tool where volunteers photograph beach litter and the system counts plastic bottles across overlapping photos.",
      );
    await act("analyse");
    await act("accept");
    await act("generate:review");
    await p
      .locator("dialog")
      .getByText(/First use downloads/)
      .waitFor();
    console.log("Fresh browser, no model cache. Starting full Qwen download.");
    const started = Date.now();
    await act("accept");
    const timer = setInterval(
      async () =>
        console.log(
          "Status",
          await p
            .locator("#genStatus")
            .textContent({ timeout: 500 })
            .catch(() => "finished"),
        ),
      15000,
    );
    try {
      await p
        .locator("#genStatus")
        .waitFor({ state: "detached", timeout: 905000 });
    } finally {
      clearInterval(timer);
    }
    const message = await p.locator("dialog").innerText();
    console.log(
      "Elapsed seconds",
      Math.round((Date.now() - started) / 1000),
      message.slice(0, 1000),
    );
    assert.match(message, /Qwen3/);
    assert.match(message, /Client question/);
    const check = await p.evaluate(async () => {
      const cache = await caches.open("briefready-weights-v1");
      const target = (await cache.keys()).find((k) => k.url.endsWith(".gguf"));
      if (!target) return null;
      const data = await (await cache.match(target)).arrayBuffer();
      return {
        bytes: data.byteLength,
        sha256: Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
          (x) => x.toString(16).padStart(2, "0"),
        ).join(""),
      };
    });
    console.log("Model verification", check);
    assert.deepEqual(check, {
      bytes: 396705472,
      sha256:
        "ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a",
    });
    console.log("PASS");
  }
} finally {
  await b.close();
}
