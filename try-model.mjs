import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { readFileSync, existsSync, createReadStream, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
mkdirSync("../work", { recursive: true });
const server = createServer((req, res) => {
  const url = req.url || "";
  if (url === "/") {
    res.setHeader("Content-Type", "text/html");
    res.end(readFileSync("dist/index.html"));
    return;
  }
  if (
    !/^\/ai\/(?:generator\/)?[\w.-]+$/.test(url) ||
    !existsSync("docs" + url)
  ) {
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
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const b = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
try {
  const p = await b.newPage({
    viewport: { width: 1280, height: 860 },
    deviceScaleFactor: 1.4,
  });
  p.setDefaultTimeout(4000);
  p.on("worker", (worker) => console.log("Worker started"));
  p.on("pageerror", (x) => console.log("page error", x.message.slice(0, 175)));
  p.on("console", (x) => {
    if (["error", "warning"].includes(x.type()))
      console.log("browser", x.text().slice(0, 210));
  });
  const live = process.argv[3];
  const home = live
    ? "https://pratyaksha-prasad.github.io/BriefReady/?model=" + live
    : "http://127.0.0.1:" + server.address().port + "/";
  const act = (id) =>
    p
      .locator('[data-action="' + id + '"]')
      .first()
      .click();
  let path = process.argv[2];
  if (path) {
    const hash = createHash("sha256");
    for await (const chunk of createReadStream(path)) hash.update(chunk);
    assert.equal(
      hash.digest("hex"),
      "ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a",
    );
    await p.addInitScript(() =>
      Object.defineProperty(window, "LanguageModel", { value: undefined }),
    );
    await p.route("https://huggingface.co/**", async (route) => {
      const range = route.request().headers().range;
      const [a, z] = range.slice(6).split("-").map(Number);
      const data = [];
      for await (const chunk of createReadStream(path, { start: a, end: z }))
        data.push(chunk);
      await route.fulfill({
        status: 206,
        headers: {
          "access-control-allow-origin": "*",
          "content-range": "bytes " + a + "-" + z + "/396705472",
        },
        body: Buffer.concat(data),
      });
    });
  }
  const result = await p.goto(home);
  if (live) {
    assert.ok(
      (await result.text()).replaceAll("\r", "") ===
        readFileSync("dist/index.html", "utf8").replaceAll("\r", ""),
      "Deployed files are still updating",
    );
  }
  p.on("requestfailed", (req) =>
    console.log(
      "failed asset",
      req.url().split("?")[0].slice(-50),
      req.failure(),
    ),
  );

  await act("sample:0");
  await act("analyse");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "../work/genreview.png" });
  await p.setViewportSize({ width: 360, height: 820 });
  console.log(
    "width",
    await p.evaluate(() => document.documentElement.scrollWidth),
  );
  await p.screenshot({ path: "../work/genmobile.png" });
  await p.setViewportSize({ width: 1280, height: 860 });
  if (path) {
    const generate = async (job) => {
      await act("generate:" + job);
      await p.locator("dialog").getByText("Generate on this device").waitFor();
      const start = Date.now();
      await act("accept");
      const pulse = setInterval(
        async () =>
          console.log(
            "progress",
            job,
            Math.round((Date.now() - start) / 1000),
            await p
              .locator("#genStatus")
              .textContent({ timeout: 500 })
              .catch(() => "done"),
          ),
        15000,
      );
      try {
        await p
          .locator("#genStatus")
          .waitFor({ state: "detached", timeout: 320000 });
      } finally {
        clearInterval(pulse);
      }
      const body = await p.locator("dialog").innerText();
      console.log(
        job,
        Math.round((Date.now() - start) / 1000) + "s",
        body.slice(0, 1280),
      );
      if (/Couldn’t|timed out|No usable draft/.test(body))
        throw Error("generation failed");
    };
    await act("page:0");
    await p
      .locator("#raw")
      .fill(
        "Build an app for a pottery studio. Artists put several pieces into the same kiln, but some glazes ruin other pieces if fired together.",
      );
    await act("analyse");
    await act("accept");
    await generate("review");
    await p.screenshot({ path: "../work/gensuggest.png" });
    await p
      .locator("dialog label")
      .filter({ hasText: "Client question" })
      .first()
      .locator("input")
      .check();
    await act("accept");
    await p.locator("article").first().getByText("Compare readings").click();
    await generate("compare");
    await act("accept");
    await p
      .locator('[data-field="answer"]')
      .fill("Block the firing if incompatible glazes are in the same kiln.");
    await generate("test");
    assert.match(await p.locator("dialog").innerText(),/Expected result — Block the firing/);
    await act("accept");
    await act("page:3");
    assert.ok(
      !(await p.locator("pre").innerText()).includes("ACCEPTANCE TESTS"),
    );
    await act("page:2");
    await act("sign");
    await act("page:3");
    assert.ok(
      (await p.locator("pre").innerText()).includes("ACCEPTANCE TESTS"),
    );
    console.log("Approved export verified");
  }
} finally {
  await b.close();
  server.close();
}
